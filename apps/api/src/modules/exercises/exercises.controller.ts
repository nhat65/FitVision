import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccountRole } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import { UploadVideoInterceptor } from '@/common/interceptors/upload-video.interceptor';
import { FileSizeValidationPipe } from '@/common/pipes/file-validation.pipe';
import { UploadFolder } from '@/constants/upload.constants';
import { ExerciseDto } from './dto/exercise.dto';
import { ExercisesService } from './exercises.service';

@Controller('exercises')
@UseGuards(JwtAuthGuard)
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Get()
  async findAll() {
    return this.exercisesService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.exercisesService.findOne(id);
  }

  @Post()
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  @UseInterceptors(UploadVideoInterceptor('video', UploadFolder.VIDEOS))
  async create(
    @Body() data: ExerciseDto,
    @UploadedFile(FileSizeValidationPipe) file: Express.Multer.File,
    @Req() request: Request,
  ) {
    return this.exercisesService.create(data, request['user'].id, file);
  }

  @Put(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  @UseInterceptors(UploadVideoInterceptor('video', UploadFolder.VIDEOS))
  async update(
    @Param('id') id: string,
    @Body() data: ExerciseDto,
    @UploadedFile(FileSizeValidationPipe) file: Express.Multer.File,
    @Req() request: Request,
  ) {
    return this.exercisesService.update(id, data, request['user'].id, file);
  }

  @Delete(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  async remove(@Param('id') id: string) {
    return this.exercisesService.remove(id);
  }
}
