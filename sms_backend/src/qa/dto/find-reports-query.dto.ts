import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator'

import { QA_REPORT_STATUSES } from '../entities/qa-report.entity'

export class FindReportsQueryDto {
  @IsOptional()
  @IsIn(QA_REPORT_STATUSES)
  status?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number
}
