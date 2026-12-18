import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, FindOptionsWhere, Repository } from 'typeorm';

import { Schedule } from './entities/schedule.entity';
import { ClassEntity } from '../classes/entities/class.entity';
import { Subject } from '../subjects/entities/subject.entity';
import { Teacher } from '../teachers/entities/teacher.entity';
import { SchoolSetting } from '../settings/entities/school-setting.entity';

import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { FindScheduleQueryDto } from './dto/find-schedule-query.dto';

import {
  SCHOOL_TIMEZONE,
  SchoolSlot,
  currentSlot,
  dayById,
  nextSlot,
  periodById,
  schoolClock,
  subjectMatchesClass,
} from './schedule.constants';

const RELATIONS: FindOptionsRelations<Schedule> = {
  class: true,
  subject: true,
  teacher: true,
};

type ScheduleView = ReturnType<ScheduleService['present']>;

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(Schedule)
    private readonly scheduleRepository: Repository<Schedule>,
    @InjectRepository(ClassEntity)
    private readonly classRepository: Repository<ClassEntity>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
    @InjectRepository(Teacher)
    private readonly teacherRepository: Repository<Teacher>,
    @InjectRepository(SchoolSetting)
    private readonly settingRepository: Repository<SchoolSetting>,
  ) {}

  private present(entry: Schedule) {
    const period = periodById(entry.periodId);
    const day = dayById(entry.weekday);
    const teacher = entry.teacher;

    return {
      id: entry.id,
      classId: entry.classId,
      subjectId: entry.subjectId,
      teacherId: entry.teacherId,
      weekday: entry.weekday,
      periodId: entry.periodId,
      className: entry.class?.name || null,
      classGrade: entry.class?.grade_level || null,
      subjectName: entry.subject?.name || null,
      subjectCode: entry.subject?.code || null,
      teacherName: teacher
        ? `${teacher.first_name} ${teacher.last_name}`.trim()
        : null,
      dayLabel: day?.label || null,
      dayShort: day?.short || null,
      periodLabel: period?.label || null,
      session: period?.session || null,
      start: period?.start || null,
      end: period?.end || null,
      createdAt: entry.created_at,
    };
  }

  /** Subjects use "7A" while classes use "Grade 7A" plus a grade level. */
  private async validateEntry(
    data: Pick<CreateScheduleDto, 'classId' | 'subjectId' | 'teacherId'>,
  ): Promise<{ classroom: ClassEntity; subject: Subject }> {
    const classroom = await this.classRepository.findOne({
      where: { id: data.classId },
    });
    if (!classroom) {
      throw new NotFoundException(`Class ${data.classId} was not found`);
    }

    const subject = await this.subjectRepository.findOne({
      where: { id: data.subjectId },
    });
    if (!subject) {
      throw new NotFoundException(`Subject ${data.subjectId} was not found`);
    }

    if (!subjectMatchesClass(subject, classroom)) {
      throw new BadRequestException(
        `Subject "${subject.name}" does not belong to class "${classroom.name}"`,
      );
    }

    if (data.teacherId !== null && data.teacherId !== undefined) {
      const teacher = await this.teacherRepository.findOne({
        where: { id: data.teacherId },
      });
      if (!teacher) {
        throw new NotFoundException(`Teacher ${data.teacherId} was not found`);
      }
    }

    return { classroom, subject };
  }

  private async assertSlotFree(
    weekday: number,
    periodId: number,
    classId: number,
    excludeId?: number,
  ): Promise<void> {
    const where: FindOptionsWhere<Schedule> = {
      weekday,
      periodId,
      classId,
    };

    const existing = await this.scheduleRepository.findOne({ where });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(
        'This class already has a subject in that school day and period',
      );
    }
  }

  async create(dto: CreateScheduleDto): Promise<ScheduleView> {
    await this.validateEntry(dto);
    await this.assertSlotFree(dto.weekday, dto.periodId, dto.classId);

    const entry = this.scheduleRepository.create({
      classId: dto.classId,
      subjectId: dto.subjectId,
      teacherId: dto.teacherId ?? null,
      weekday: dto.weekday,
      periodId: dto.periodId,
    });

    const saved = await this.scheduleRepository.save(entry);
    return this.present(
      await this.scheduleRepository.findOneOrFail({
        where: { id: saved.id },
        relations: RELATIONS,
      }),
    );
  }

  async findAll(query: FindScheduleQueryDto = {}): Promise<ScheduleView[]> {
    const where: FindOptionsWhere<Schedule> = {};

    if (query.classId !== undefined) where.classId = query.classId;
    if (query.subjectId !== undefined) where.subjectId = query.subjectId;
    if (query.teacherId !== undefined) where.teacherId = query.teacherId;
    if (query.weekday !== undefined) where.weekday = query.weekday;

    const entries = await this.scheduleRepository.find({
      where,
      relations: RELATIONS,
      order: { weekday: 'ASC', periodId: 'ASC', id: 'ASC' },
    });

    return entries.map((entry) => this.present(entry));
  }

  async findOne(id: number): Promise<ScheduleView> {
    const entry = await this.scheduleRepository.findOne({
      where: { id },
      relations: RELATIONS,
    });
    if (!entry) {
      throw new NotFoundException(`Schedule entry ${id} was not found`);
    }
    return this.present(entry);
  }

  async update(id: number, dto: UpdateScheduleDto): Promise<ScheduleView> {
    const entry = await this.scheduleRepository.findOne({ where: { id } });
    if (!entry) {
      throw new NotFoundException(`Schedule entry ${id} was not found`);
    }

    const next = {
      classId: dto.classId ?? entry.classId,
      subjectId: dto.subjectId ?? entry.subjectId,
      teacherId: dto.teacherId === undefined ? entry.teacherId : dto.teacherId,
      weekday: dto.weekday ?? entry.weekday,
      periodId: dto.periodId ?? entry.periodId,
    };

    await this.validateEntry(next);
    await this.assertSlotFree(next.weekday, next.periodId, next.classId, id);

    Object.assign(entry, next);
    const saved = await this.scheduleRepository.save(entry);

    return this.present(
      await this.scheduleRepository.findOneOrFail({
        where: { id: saved.id },
        relations: RELATIONS,
      }),
    );
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const result = await this.scheduleRepository.delete({ id });
    if (!result.affected) {
      throw new NotFoundException(`Schedule entry ${id} was not found`);
    }
    return { deleted: true, id };
  }

  private async schoolTimezone(): Promise<string> {
    const setting = await this.settingRepository.findOne({ where: { id: 1 } });
    return setting?.timezone || SCHOOL_TIMEZONE;
  }

  private slotView(slot: SchoolSlot, entries: ScheduleView[]) {
    const period = periodById(slot.periodId);
    const day = dayById(slot.weekday);

    return {
      weekday: slot.weekday,
      periodId: slot.periodId,
      dayLabel: day?.label || null,
      periodLabel: period?.label || null,
      session: period?.session || null,
      start: period?.start || null,
      end: period?.end || null,
      entries,
    };
  }

  /**
   * What is on right now and what is next, for the Attendance page.
   * Sunday and the 11:00-14:00 break are handled by the slot helpers.
   */
  async getNow(): Promise<{
    timezone: string;
    date: string;
    time: string;
    current: ReturnType<ScheduleService['slotView']> | null;
    next: ReturnType<ScheduleService['slotView']> | null;
  }> {
    const timezone = await this.schoolTimezone();
    const clock = schoolClock(new Date(), timezone);
    const entries = await this.findAll();

    const at = (slot: SchoolSlot | null) =>
      slot
        ? this.slotView(
            slot,
            entries.filter(
              (entry) =>
                entry.weekday === slot.weekday &&
                entry.periodId === slot.periodId,
            ),
          )
        : null;

    return {
      timezone,
      date: clock.date,
      time: clock.time,
      current: at(currentSlot(new Date(), timezone)),
      next: at(nextSlot(new Date(), timezone)),
    };
  }
}
