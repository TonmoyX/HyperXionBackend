import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, MaxLength, Matches } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@hyperxion.local' })
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty()
  @IsString()
  @Length(1, 200)
  password: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @Length(1, 200)
  currentPassword: string;

  @ApiProperty()
  @IsString()
  @Length(12, 200)
  newPassword: string;
}

export class MfaCodeDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'code must be a 6-digit number' })
  code: string;
}
