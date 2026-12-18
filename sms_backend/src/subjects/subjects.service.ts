import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Subject } from './entities/subject.entity';
import { In, Repository } from 'typeorm';
import { CreateSubjectDto } from './dto/create.subject.dto';
import { UpdateSubjectDto } from './dto/update.subject.dto';
import { BulkCreateSubjectsDto } from './dto/bulk-create-subjects.dto';
import { AssignTeacherDto } from './dto/assign-teacher.dto';

@Injectable()
export class SubjectsService {

    constructor(
        @InjectRepository(Subject)
        private readonly subjectRepository: Repository<Subject>,
    ){}

    async create(createSubjecDto: CreateSubjectDto){
        const subject = this.subjectRepository.create({
            ...createSubjecDto,
            name: createSubjecDto.name.trim(),
            name_kh: createSubjecDto.name_kh?.trim() || null,
            code: createSubjecDto.code.trim(),
            category: createSubjecDto.category.trim(),
            grade_level: createSubjecDto.grade_level.trim(),
            teacher: createSubjecDto.teacher?.trim() || undefined,
            description: createSubjecDto.description?.trim() || null,
            credit_hours: createSubjecDto.credit_hours ?? null,
        })
        return await this.subjectRepository.save(subject)
    }

    /**
     * Creates the same subject for several grades at once. The admin panel
     * treats subjects with the same name as one family, so English 7A, 8A and
     * 9A can be created (and later teacher-assigned) together.
     */
    async bulkCreate(dto: BulkCreateSubjectsDto) {
        const name = dto.name.trim()
        const category = dto.category.trim()

        if (!name) {
            throw new BadRequestException('Subject name is required')
        }

        if (!category) {
            throw new BadRequestException('Subject category is required')
        }

        const variants = dto.variants.map((variant) => ({
            code: variant.code.trim(),
            grade_level: variant.grade_level.trim(),
        }))

        if (variants.some((variant) => !variant.code || !variant.grade_level)) {
            throw new BadRequestException(
                'Every grade variant needs a code and a grade level',
            )
        }

        const codes = variants.map((variant) => variant.code)
        if (new Set(codes).size !== codes.length) {
            throw new BadRequestException('Subject codes must be unique')
        }

        const grades = variants.map((variant) => variant.grade_level)
        if (new Set(grades).size !== grades.length) {
            throw new BadRequestException('Grade levels must be unique')
        }

        const existingCodes = await this.subjectRepository.find({
            where: { code: In(codes) },
            select: { code: true },
        })
        if (existingCodes.length > 0) {
            throw new ConflictException(
                `Subject code already exists: ${existingCodes
                    .map((subject) => subject.code)
                    .join(', ')}`,
            )
        }

        const existingSubjects = await this.subjectRepository.find({
            where: { name },
            select: { grade_level: true },
        })
        const duplicateGrades = existingSubjects
            .map((subject) => String(subject.grade_level).trim())
            .filter((grade) => grades.includes(grade))
        if (duplicateGrades.length > 0) {
            throw new ConflictException(
                `${name} already exists for grade(s): ${duplicateGrades.join(', ')}`,
            )
        }

        const subjects = variants.map((variant) =>
            this.subjectRepository.create({
                name,
                name_kh: dto.name_kh?.trim() || null,
                code: variant.code,
                category,
                grade_level: variant.grade_level,
                teacher: dto.teacher?.trim() || undefined,
                enrolled: dto.enrolled ?? 0,
                avg: dto.avg ?? 0,
                emoji: dto.emoji?.trim() || '📘',
                description: dto.description?.trim() || null,
                credit_hours: dto.credit_hours ?? null,
            }),
        )

        return await this.subjectRepository.save(subjects)
    }

    /** Applies one teacher to every selected grade variant of a subject. */
    async assignTeacher(dto: AssignTeacherDto) {
        const ids = Array.from(new Set(dto.subject_ids))

        const subjects = await this.subjectRepository.find({
            where: { id: In(ids) },
        })

        if (subjects.length !== ids.length) {
            throw new NotFoundException('Some selected subjects were not found')
        }

        const teacher = dto.teacher.trim()

        subjects.forEach((subject) => {
            subject.teacher = teacher
        })

        return await this.subjectRepository.save(subjects)
    }

    async findAll(){
        return await this.subjectRepository.find({
            order: {
                id: 'DESC'
            },
        })
    }

    async findOne(id: number){
        const subject = await this.subjectRepository.findOne({
            where: {id},
        })
        if(!subject){
            throw new NotFoundException('Subject not found!!!')
        }
        return subject
    }

    async update(
        id: number,
        updateSubjectDto: UpdateSubjectDto,
    ){
        const subject = await this.findOne(id)
        const payload: Partial<Subject> = { ...updateSubjectDto }
        if (typeof updateSubjectDto.name === 'string') payload.name = updateSubjectDto.name.trim()
        if (typeof updateSubjectDto.name_kh === 'string') payload.name_kh = updateSubjectDto.name_kh.trim() || null
        if (typeof updateSubjectDto.code === 'string') payload.code = updateSubjectDto.code.trim()
        if (typeof updateSubjectDto.category === 'string') payload.category = updateSubjectDto.category.trim()
        if (typeof updateSubjectDto.grade_level === 'string') payload.grade_level = updateSubjectDto.grade_level.trim()
        if (typeof updateSubjectDto.teacher === 'string') payload.teacher = updateSubjectDto.teacher.trim()
        if (typeof updateSubjectDto.emoji === 'string') payload.emoji = updateSubjectDto.emoji.trim() || '📘'
        if (typeof updateSubjectDto.description === 'string') payload.description = updateSubjectDto.description.trim() || null
        if (updateSubjectDto.credit_hours !== undefined) payload.credit_hours = updateSubjectDto.credit_hours ?? null
        Object.assign(subject, payload)
        return await this.subjectRepository.save(subject)
    }

    async remove(id: number){
        const subject = await this.findOne(id)
        return await this.subjectRepository.remove(subject)
    }

}
