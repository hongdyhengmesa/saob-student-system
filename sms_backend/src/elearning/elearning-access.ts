import { ForbiddenException } from '@nestjs/common'

import {
  ACADEMIC_MANAGER_ROLES,
  ASSESSMENT_MANAGER_ROLES,
} from '../auth/decorators/roles.decorator'
import { RoleId, UserEntity } from '../users/entities/user.entity'

/** Shared authorization checks for the e-learning sub-resources. */
export function assertElearningManager(user: UserEntity): void {
  if (!ACADEMIC_MANAGER_ROLES.includes(user.role_id)) {
    throw new ForbiddenException('Only academic managers can manage courses')
  }
}

/** Teachers also author questions, quizzes/exams, assignments and grading. */
export function assertAssessmentManager(user: UserEntity): void {
  if (!ASSESSMENT_MANAGER_ROLES.includes(user.role_id)) {
    throw new ForbiddenException('Only teachers and admins can manage assessments')
  }
}

export function resolveElearningStudentId(user: UserEntity): number {
  if (user.role_id !== RoleId.STUDENT) {
    throw new ForbiddenException('Only students can access learning routes')
  }

  if (!user.student_id) {
    throw new ForbiddenException(
      'No student record is linked to this account',
    )
  }

  return user.student_id
}
