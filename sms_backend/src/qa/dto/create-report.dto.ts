import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator'

import {
  QA_REPORT_REASONS,
  QA_REPORT_TARGETS,
} from '../entities/qa-report.entity'

export class CreateReportDto {
  @IsIn(QA_REPORT_TARGETS)
  target_type!: string

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  target_id!: number

  @IsIn(QA_REPORT_REASONS)
  reason!: string

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string
}
