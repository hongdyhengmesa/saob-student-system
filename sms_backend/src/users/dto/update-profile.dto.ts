import { IsOptional, IsString, MaxLength } from 'class-validator'

/** Fields a signed-in user may change on their own profile. */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  full_name?: string
}
