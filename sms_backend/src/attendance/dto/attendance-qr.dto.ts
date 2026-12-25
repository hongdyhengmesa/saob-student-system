import { IsInt, IsNotEmpty, IsString, Matches, MaxLength, Min } from 'class-validator'

export class LessonDto {
  @IsInt()
  @Min(1)
  classId!: number

  @IsInt()
  @Min(1)
  subjectId!: number
}

export class AttendanceQrDto extends LessonDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{32}$/)
  token!: string
}

export class StudentCheckInDto extends AttendanceQrDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  studentCode!: string
}
