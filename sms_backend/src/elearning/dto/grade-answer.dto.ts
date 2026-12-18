import { Type } from 'class-transformer'
import { IsInt, Max, Min } from 'class-validator'

export class GradeAnswerDto {
  /**
   * Points for one answer. Choice questions accept a negative value so a
   * teacher can deduct points from a wrong selection; long answers stay
   * non-negative. The service enforces the per-question range.
   */
  @Type(() => Number)
  @IsInt()
  @Min(-100)
  @Max(100)
  points!: number
}
