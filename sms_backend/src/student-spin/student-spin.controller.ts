import { Controller, Get, Query } from '@nestjs/common'

import { CurrentUser } from '../auth/decorators/current-user.decorator'
import {
  ASSESSMENT_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator'
import { UserEntity } from '../users/entities/user.entity'

import { FindSpinStudentsDto } from './dto/find-spin-students.dto'
import { SpinPickDto } from './dto/spin-pick.dto'
import { StudentSpinService } from './student-spin.service'

/**
 * Teacher classroom helper: pick a student from a class to ask a question.
 * Admin and head teacher may use it too; students and non-teaching staff may
 * not see or call it.
 */
@Controller('student-spin')
@Roles(...ASSESSMENT_MANAGER_ROLES)
export class StudentSpinController {
  constructor(private readonly studentSpinService: StudentSpinService) {}

  @Get('classes')
  listClasses(@CurrentUser() _user: UserEntity) {
    return this.studentSpinService.listClasses()
  }

  @Get('students')
  listStudents(
    @Query() query: FindSpinStudentsDto,
    @CurrentUser() _user: UserEntity,
  ) {
    return this.studentSpinService.listStudents(query)
  }

  @Get('pick')
  pick(@Query() query: SpinPickDto, @CurrentUser() _user: UserEntity) {
    return this.studentSpinService.pick(query)
  }
}
