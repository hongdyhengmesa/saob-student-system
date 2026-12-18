import { SetMetadata } from '@nestjs/common'

import { RoleId } from '../../users/entities/user.entity'

export const ROLES_KEY = 'roles'

/** Roles allowed to manage users, school settings and announcements. */
export const ADMIN_ROLES = [RoleId.ADMIN]

/** Roles allowed to write academic data (students, teachers, classes, etc.). */
export const ACADEMIC_MANAGER_ROLES = [RoleId.ADMIN, RoleId.HEAD_TEACHER]

/** Roles allowed to author, publish, assign and grade e-learning assessments. */
export const ASSESSMENT_MANAGER_ROLES = [
  RoleId.ADMIN,
  RoleId.HEAD_TEACHER,
  RoleId.TEACHER,
]

/** Accounts linked to a student record for e-learning routes. */
export const STUDENT_ROLES = [RoleId.STUDENT]

/**
 * Restrict a route to the given numeric role ids.
 * See `RoleId`: 1 = admin, 2 = teacher, 3 = staff, 4 = head teacher, 5 = student.
 */
export const Roles = (...roles: number[]) => SetMetadata(ROLES_KEY, roles)
