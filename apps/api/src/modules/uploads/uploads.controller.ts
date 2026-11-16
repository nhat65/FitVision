import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ImageSignatureDto } from './dto/image-signature.dto';
import { VideoSignatureDto } from './dto/video-signature.dto';
import { UploadsService } from './uploads.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('video-signature')
  getVideoUploadSignature(@Body() body: VideoSignatureDto) {
    return this.uploadsService.getVideoUploadSignature(body.folder);
  }

  @Post('image-signature')
  getImageUploadSignature(@Body() body: ImageSignatureDto) {
    return this.uploadsService.getImageUploadSignature(body.folder);
  }
}
