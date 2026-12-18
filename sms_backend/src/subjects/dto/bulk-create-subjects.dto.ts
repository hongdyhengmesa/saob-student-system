import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

/** One grade variant created under the same subject name. */
export class BulkSubjectVariantDto {
  @IsString()
  code!: string;

  @IsString()
  grade_level!: string;
}

/**
 * Creates the same subject for several grades in one request, e.g.
 * English for 7A, 8A and 9A. The subject name is the family key used by the
 * admin panel to group the variants.
 */
export class BulkCreateSubjectsDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  name_kh?: string;

  @IsString()
  category!: string;

  @IsOptional()
  @IsString()
  teacher?: string;

  @IsOptional()
  @IsNumber()
  enrolled?: number;

  @IsOptional()
  @IsNumber()
  avg?: number;

  @IsOptional()
  @IsString()
  emoji?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  credit_hours?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkSubjectVariantDto)
  variants!: BulkSubjectVariantDto[];
}
