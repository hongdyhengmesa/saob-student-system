import { IsBoolean, IsIn, IsOptional } from 'class-validator'

export const QA_RESOLVE_STATUSES = ['resolved', 'dismissed'] as const

export class ResolveReportDto {
  @IsIn(QA_RESOLVE_STATUSES)
  status!: string

  /**
   * Optional moderation action taken while reviewing the report. When set,
   * the reported question or answer is hidden or restored in the same call.
   */
  @IsOptional()
  @IsBoolean()
  hidden?: boolean
}
