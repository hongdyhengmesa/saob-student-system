import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator'

import { Type } from 'class-transformer'

import { RoleId } from '../entities/user.entity'

export class CreateUserDto {
  @IsString()
  username!: string

  @IsEmail()
  email!: string

  @IsString()
  @MinLength(8, {
    message: 'Password must be at least 8 characters long',
  })
  password!: string

  @IsOptional()
  @IsString()
  full_name?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([
    RoleId.ADMIN,
    RoleId.TEACHER,
    RoleId.STAFF,
    RoleId.HEAD_TEACHER,
    RoleId.STUDENT,
  ])
  role_id?: number

  @IsOptional()
  @IsString()
  status?: string

  // Null clears the link; a real id must still be a positive integer.
  @ValidateIf(
    (dto: CreateUserDto) => dto.student_id !== null && dto.student_id !== undefined,
  )
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  student_id?: number | null

  // Picking a teacher in the user form links the account to that profile.
  @ValidateIf(
    (dto: CreateUserDto) => dto.teacher_id !== null && dto.teacher_id !== undefined,
  )
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  teacher_id?: number | null
}
