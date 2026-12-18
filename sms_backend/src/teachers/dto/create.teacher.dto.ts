import { Type } from 'class-transformer'
import {
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator'

import { TEACHER_POSITIONS } from '../teacher-positions'

export class CreateTeacherDto {
  @IsString()
  first_name!: string

  @IsString()
  last_name!: string

  @IsString()
  gender!: string

  @IsEmail()
  email!: string

  @IsString()
  phone!: string

  /** Defaults to `teacher`; leadership positions have no subjects. */
  @IsOptional()
  @IsIn(TEACHER_POSITIONS)
  position?: (typeof TEACHER_POSITIONS)[number]

  /** Primary subject, kept for existing filters and exports. */
  @IsOptional()
  @IsString()
  main_subject?: string | null

  /** Every subject this teacher can teach. Ignored for leadership positions. */
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  subject_ids?: number[]

  // Only raster data URLs are accepted; SVG could execute scripts in <img>.
  @IsOptional()
  @IsString()
  @Matches(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, {
    message: 'photo_url must be a JPEG, PNG or WebP image data URL',
  })
  @MaxLength(1_500_000, { message: 'photo_url is too large' })
  photo_url?: string | null
}
