import { Type } from 'class-transformer'
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator'

export class UpdateProgressDto {
  @IsBoolean()
  completed!: boolean

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  seconds_watched?: number
}
