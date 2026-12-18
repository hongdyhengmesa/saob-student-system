import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator'

export class ModerateContentDto {
  @IsBoolean()
  hidden!: boolean

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string
}
