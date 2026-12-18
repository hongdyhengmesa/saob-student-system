import { Type } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator'

export const ASSESSMENT_KINDS = ['quiz', 'exam', 'assignment'] as const

export class CreateAssessmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  course_id!: number

  @IsIn(ASSESSMENT_KINDS)
  kind!: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null

  /** Single-day date for an exam/quiz (YYYY-MM-DD). */
  @IsOptional()
  @IsDateString()
  exam_date?: string | null

  @IsOptional()
  @IsDateString()
  starts_at?: string | null

  @IsOptional()
  @IsDateString()
  ends_at?: string | null

  /** Days the item stays open after assignment (to a course or a student). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  open_days?: number | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  duration_minutes?: number | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passing_score?: number | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  max_attempts?: number | null

  @IsOptional()
  @IsBoolean()
  is_published?: boolean

  @IsOptional()
  @IsBoolean()
  randomize_questions?: boolean

  @IsOptional()
  @IsBoolean()
  show_score?: boolean

  @IsOptional()
  @IsString()
  @MaxLength(500)
  attachment_url?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(255)
  attachment_name?: string | null
}
