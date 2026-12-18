import {
  IsBoolean,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator'

export class UpdateMaintenanceDto {
  @IsBoolean()
  enabled!: boolean

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string

  // ISO date/time, or null to clear the "expected finish" value.
  @IsOptional()
  @IsISO8601()
  until?: string | null
}
