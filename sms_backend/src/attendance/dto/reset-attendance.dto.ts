import { Type } from 'class-transformer'
import { IsInt, IsOptional, Matches, Min } from 'class-validator'

export class ResetAttendanceDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must use the YYYY-MM-DD format',
  })
  date?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  subjectId?: number
}
