import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator'

export const COURSE_STATUSES = ['draft', 'published'] as const

export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  title!: string

  @IsOptional()
  @IsString()
  description?: string

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  subject_id!: number

  @ValidateIf(
    (dto: CreateCourseDto) => dto.class_id !== null && dto.class_id !== undefined,
  )
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  class_id?: number | null

  @ValidateIf(
    (dto: CreateCourseDto) =>
      dto.teacher_id !== null && dto.teacher_id !== undefined,
  )
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  teacher_id?: number | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2)
  semester?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  year?: number

  @IsOptional()
  @IsIn(COURSE_STATUSES)
  status?: string

  @IsOptional()
  @IsISO8601()
  start_date?: string

  @IsOptional()
  @IsISO8601()
  end_date?: string
}
