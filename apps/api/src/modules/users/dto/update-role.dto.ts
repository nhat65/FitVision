import { IsEnum } from 'class-validator';
import { AccountRole } from '@/common/enums';

export class UpdateRoleDto {
  @IsEnum(AccountRole)
  role: AccountRole;
}
