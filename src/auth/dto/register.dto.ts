import { IsString, IsEmail, IsOptional, IsBoolean, IsObject } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsOptional()
  username?: string | null;

  @IsString()
  password: string;

  @IsBoolean()
  @IsOptional()
  has_admin_role?: boolean;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

