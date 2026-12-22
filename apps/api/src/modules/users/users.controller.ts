import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import { Roles } from '@/common/decorators/role.decorator';
import { AccountRole } from '@/common/enums';
import { UploadImageInterceptor } from '@/common/interceptors/upload-file.interceptor';
import { FileSizeValidationPipe } from '@/common/pipes/file-validation.pipe';
import { UploadFolder } from '@/constants/upload.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { ProfileDto } from './dto/profile.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { LockAccountDto } from './dto/lock-account.dto';
import { AdminResetPasswordDto } from './dto/admin-reset-password.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get('me')
  async getMe(@Req() request: Request) {
    return this.usersService.getMe(request['user'].id);
  }

  @Get(':id/activity')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async getActivity(@Param('id') id: string) {
    return this.usersService.getActivity(id);
  }

  @Get(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async getById(@Param('id') id: string) {
    return this.usersService.getById(id);
  }

  @Post('me/profile')
  @UseInterceptors(UploadImageInterceptor('image', UploadFolder.USER))
  async createProfile(
    @Body() data: ProfileDto,
    @UploadedFile(FileSizeValidationPipe) file: Express.Multer.File,
    @Req() request: Request,
  ) {
    return this.usersService.createProfile(
      data,
      request['user'].id,
      file,
    );
  }

  @Put('me')
  @UseInterceptors(UploadImageInterceptor('image', UploadFolder.USER))
  async updateMe(
    @Body() data: ProfileDto,
    @UploadedFile(FileSizeValidationPipe) file: Express.Multer.File,
    @Req() request: Request,
  ) {
    return this.usersService.updateMe(data, request['user'].id, file);
  }

  @Put(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  @UseInterceptors(UploadImageInterceptor('image', UploadFolder.USER))
  async updateById(
    @Param('id') id: string,
    @Body() data: ProfileDto,
    @UploadedFile(FileSizeValidationPipe) file: Express.Multer.File,
    @Req() request: Request,
  ) {
    return this.usersService.updateById(
      id,
      data,
      request['user'].id,
      file,
    );
  }

  @Post('me/change-password')
  async changePassword(
    @Body() data: ChangePasswordDto,
    @Req() request: Request,
  ) {
    return this.usersService.changePassword(request['user'].id, data);
  }

  @Patch(':id/role')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async updateRole(
    @Param('id') id: string,
    @Body() data: UpdateRoleDto,
    @Req() request: Request,
  ) {
    return this.usersService.updateRole(id, data, request['user'].id);
  }

  @Patch(':id/lock')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async setLocked(
    @Param('id') id: string,
    @Body() data: LockAccountDto,
    @Req() request: Request,
  ) {
    return this.usersService.setLocked(id, data, request['user'].id);
  }

  @Post(':id/reset-password')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async adminResetPassword(
    @Param('id') id: string,
    @Body() data: AdminResetPasswordDto,
  ) {
    return this.usersService.adminResetPassword(id, data);
  }

  @Delete(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
