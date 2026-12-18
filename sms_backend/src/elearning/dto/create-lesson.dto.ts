import { Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator'

export const LESSON_TYPES = ['video', 'pdf', 'link', 'text'] as const

export class CreateLessonDto {
  @IsString()
  @IsNotEmpty()
  title!: string

  @IsOptional()
  @IsString()
  summary?: string

  @IsIn(LESSON_TYPES)
  type!: string

  // External http(s) URLs and locally uploaded media paths are accepted;
  // no file bytes and no executable schemes are stored.
  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/|\/media\/lessons\/[0-9a-f-]{36}\.(mp4|webm|ogg|mov)$)/i, {
    message: 'content_url must be an http(s) URL or an uploaded video path',
  })
  content_url?: string | null

  @IsOptional()
  @IsString()
  body?: string | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  duration_minutes?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sort_order?: number

  @IsOptional()
  @IsBoolean()
  is_published?: boolean
}
