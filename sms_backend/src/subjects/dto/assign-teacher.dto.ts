import { ArrayMinSize, IsArray, IsInt, IsString } from 'class-validator';

/** Assigns one teacher to several grade variants of the same subject. */
export class AssignTeacherDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  subject_ids!: number[];

  // An empty string clears the assignment for the selected grades.
  @IsString()
  teacher!: string;
}
