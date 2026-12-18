import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Public QR check-in payload.
 *
 * Students scan a class QR code, which takes them to the check-in page where
 * they submit their student code. Staff can also scan a student QR code from
 * the attendance page, which sends the same payload.
 *
 * The check-in time is always taken from the server so it cannot be spoofed by
 * the client. `date` is optional and defaults to today.
 */
export class CheckInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  studentCode!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  classId?: number;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must use the YYYY-MM-DD format',
  })
  date?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  subjectId?: number;
}
