import { Transform, Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator'

// "auto" is resolved server-side from the configured late threshold.
export const ATTENDANCE_STATUSES = ['present', 'late', 'absent', 'auto'] as const

// Accept 24h values from the time picker and legacy 12h values written by
// older clients, so those records can still be edited.
export const CHECK_IN_TIME_PATTERN =
  /^(?:(?:[01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?|(?:1[0-2]|[1-9]):[0-5]\d(:[0-5]\d)?\s*[ap]m)$/i

export class MarkAttendanceDto {
  @IsIn(ATTENDANCE_STATUSES)
  status!: string

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @MaxLength(11)
  @Matches(CHECK_IN_TIME_PATTERN, {
    message: 'checkInTime must use HH:MM or HH:MM:SS',
  })
  checkInTime?: string

  @IsOptional()
  @IsString()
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
