import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ProvisionUserDto {
  @IsString()
  @IsNotEmpty()
  auth0Sub!: string;

  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
