import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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

  @Delete(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
