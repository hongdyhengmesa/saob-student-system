import {
  IsEmail,
  IsOptional,
  IsString,
} from 'class-validator'

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  school_name?: string

  @IsOptional()
  @IsString()
  principal?: string

  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  phone?: string

  @IsOptional()
  @IsString()
  address?: string

  @IsOptional()
  @IsString()
  academic_year?: string

  @IsOptional()
  @IsString()
  semester?: string

  @IsOptional()
  @IsString()
  grading_scale?: string

  @IsOptional()
  @IsString()
  school_motto?: string

  @IsOptional()
  @IsString()
  timezone?: string

  @IsOptional()
  @IsString()
  late_after?: string

  @IsOptional()
  @IsString()
  attendance_open?: string

  @IsOptional()
  @IsString()
  attendance_close?: string

  @IsOptional()
  @IsString()
  semester_start?: string

  @IsOptional()
  @IsString()
  semester_end?: string
}
