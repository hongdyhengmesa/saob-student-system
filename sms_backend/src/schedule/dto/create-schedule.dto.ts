import {
  IsInt,
  IsOptional,
  IsPositive,
  Max,
  Min,
  ValidateIf,
} from 'class-validator'
import { Type } from 'class-transformer'

/** A weekly timetable entry: one class, one school day, one 1-hour period. */
export class CreateScheduleDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  classId!: number

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  subjectId!: number

  // Optional: a slot may be assigned to a teacher later.
  @ValidateIf((dto: CreateScheduleDto) => dto.teacherId !== null && dto.teacherId !== undefined)
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  teacherId?: number | null

  // 1 = Monday ... 6 = Saturday
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  weekday!: number

  // 1 = 07:00-08:00 ... 7 = 16:00-17:00
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(7)
  periodId!: number
}
