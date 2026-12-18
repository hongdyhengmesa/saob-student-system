import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { SchoolSetting } from './entities/school-setting.entity'
import { UpdateSettingsDto } from './dto/update-settings.dto'

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(SchoolSetting)
    private readonly settingsRepository: Repository<SchoolSetting>,
  ) {}

  async findOne(id: number) {
    const settings = await this.settingsRepository.findOne({ where: { id } })

    if (settings) {
      return settings
    }

    if (id !== 1) {
      throw new NotFoundException('Settings not found')
    }

    // First visit: create the singleton settings row with sensible defaults.
    return this.settingsRepository.save(
      this.settingsRepository.create({
        id: 1,
        school_name: 'EduCore School',
        grading_scale: 'A-F',
        timezone: 'Asia/Phnom_Penh',
        late_after: '09:00',
        attendance_open: '06:00',
        attendance_close: '18:00',
      }),
    )
  }

  /**
   * Public, read-only subset used by the landing page and the QR check-in
   * page. No staff-only data is exposed here.
   */
  async findPublicInfo() {
    const settings = await this.findOne(1)

    return {
      school_name: settings.school_name,
      school_motto: settings.school_motto,
      principal: settings.principal,
      email: settings.email,
      phone: settings.phone,
      address: settings.address,
      academic_year: settings.academic_year,
      semester: settings.semester,
      timezone: settings.timezone || 'Asia/Phnom_Penh',
      late_after: settings.late_after || '09:00',
      attendance_open: settings.attendance_open || '06:00',
      attendance_close: settings.attendance_close || '18:00',
    }
  }

  async update(id: number, dto: UpdateSettingsDto) {
    const settings = await this.findOne(id)

    Object.assign(settings, {
      ...dto,
      semester_start: dto.semester_start || null,
      semester_end: dto.semester_end || null,
    })

    return this.settingsRepository.save(settings)
  }
}
