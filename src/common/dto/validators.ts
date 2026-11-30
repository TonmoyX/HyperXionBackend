import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { SLUG_PATTERN } from '../utils/slug';

export const OptionalSlug = () =>
  applyDecorators(
    ApiPropertyOptional({ example: 'mars', description: 'Lowercase letters, digits and hyphens. Generated from the name when omitted.' }),
    IsOptional(),
    IsString(),
    MaxLength(120),
    Matches(SLUG_PATTERN, { message: 'slug may contain only lowercase letters, digits and single hyphens' }),
  );

/** Query-string boolean: only "true"/"false" are accepted (Boolean("false") would be true). */
export const QueryBoolean = () =>
  applyDecorators(
    ApiPropertyOptional({ type: Boolean }),
    IsOptional(),
    Transform(({ value }) => (value === 'true' || value === true ? true : value === 'false' || value === false ? false : value)),
    IsBoolean(),
  );

export const OptionalText = (max = 500) => applyDecorators(ApiPropertyOptional(), IsOptional(), IsString(), MaxLength(max));
