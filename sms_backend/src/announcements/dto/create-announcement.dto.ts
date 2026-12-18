import {
  IsBoolean,
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

// Empty form inputs arrive as '' and should clear a nullable date field.
const emptyToNull = ({ value }: { value: unknown }) =>
  value === '' ? null : value;

export const ANNOUNCEMENT_TYPES = [
  'info',
  'vacation',
  'rest_day',
  'event',
] as const;

export const ANNOUNCEMENT_AUDIENCES = ['all', 'teachers', 'students'] as const;

export class CreateAnnouncementDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsIn(ANNOUNCEMENT_TYPES)
  type?: string;

  @IsOptional()
  @IsIn(ANNOUNCEMENT_AUDIENCES)
  audience?: string;

  @IsOptional()
  @IsBoolean()
  is_published?: boolean;

  @IsOptional()
  @IsBoolean()
  is_pinned?: boolean;

  // ISO 8601 date-time. Empty string / null clears the schedule.
  @IsOptional()
  @Transform(emptyToNull)
  @IsISO8601()
  starts_at?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsISO8601()
  ends_at?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  link_label?: string;

  // Only http(s) links may be stored. An unchecked `javascript:` URL becomes
  // executable when the public landing page binds it to an <a href>.
  // An empty form input means "no link"; normalise it before IsUrl runs.
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_valid_protocol: true,
  })
  @MaxLength(500)
  link_url?: string;
}
