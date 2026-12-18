import {
  IsString,
  IsEmail,
  IsNumber,
  IsOptional,
  IsIn,
  Matches,
  MaxLength,
} from 'class-validator'

import { Type } from 'class-transformer'

export class CreateStudentDto {

  @IsString()
  student_code!: string

  @IsString()
  first_name!: string

  @IsString()
  last_name!: string

  @IsIn(['Male', 'Female'])
  gender!: string

  @IsEmail()
  email!: string

  @IsString()
  phone!: string

  @IsString()
  address!: string

  // Photos arrive as compressed data URLs so no separate upload endpoint or
  // file server is needed. Only raster image types are accepted — SVG would
  // execute scripts when rendered in an <img> tag.
  @IsOptional()
  @IsString()
  @Matches(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, {
    message: 'photo_url must be a JPEG, PNG or WebP image data URL',
  })
  @MaxLength(1_500_000, { message: 'photo_url is too large' })
  photo_url?: string | null

  @Type(() => Number)
  @IsNumber()
  class_id!: number

  // A newly enrolled student has no GPA until grades are recorded.
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gpa?: number | null

  @IsString()
  status!: string

}