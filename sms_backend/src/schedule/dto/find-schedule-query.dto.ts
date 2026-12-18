import { IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class FindScheduleQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  classId?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  subjectId?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  teacherId?: number

  // 1 = Monday ... 6 = Saturday
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  weekday?: number
}
