import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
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
}
