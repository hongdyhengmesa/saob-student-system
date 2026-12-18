import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'

/** Only these UI preferences can be persisted by a client. */
export class UpdatePreferencesDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(['en', 'km'])
  locale?: string | null

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsBoolean()
  sidebar_collapsed?: boolean | null

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  selected_course_id?: number | null

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  read_notification_keys?: string[]

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(254)
  remembered_email?: string | null
}
