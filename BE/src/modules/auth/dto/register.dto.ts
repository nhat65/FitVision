import {
  IsEmail,
  IsNotEmpty,
  MinLength,
  Matches,
  IsEnum,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { AccountRole } from '@/common/enums';

export class RegisterDto {
  @IsNotEmpty({ message: 'Username must not be empty' })
  @IsEmail({}, { message: 'Invalid email address' })
  email: string;

  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @Matches(
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/,
    {
      message:
        'Password must contain uppercase, lowercase, number, and special character',
    },
  )
  password: string;

  @IsNotEmpty({ message: 'Confirm password must not be empty' })
  confirmPassword: string;

  @IsEnum(AccountRole, { message: 'Role not valid' })
  @IsOptional()
  role?: AccountRole;
}