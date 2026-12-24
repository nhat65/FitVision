import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import {
  DeleteFaceDto,
  EnrollFaceDto,
  VerifyFaceDto,
} from './dto/face.dto';
import { FaceRequestMeta, FaceService } from './face.service';

function getMeta(request: Request): FaceRequestMeta {
  return {
    ipAddress: request.ip || request.socket?.remoteAddress || null,
    userAgent: request.headers['user-agent'] ?? null,
  };
}

@Controller('face')
@UseGuards(JwtAuthGuard)
export class FaceController {
  constructor(private readonly faceService: FaceService) {}

  @Get('status')
  async getStatus(@Req() request: Request) {
    return this.faceService.getStatus(request['user'].id);
  }

  @Post('challenge')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async createChallenge(@Req() request: Request) {
    return this.faceService.createChallenge(request['user'].id);
  }

  @Post('enroll')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async enroll(@Body() dto: EnrollFaceDto, @Req() request: Request) {
    return this.faceService.enroll(
      request['user'].id,
      dto,
      getMeta(request),
    );
  }

  @Post('verify')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  async verify(@Body() dto: VerifyFaceDto, @Req() request: Request) {
    return this.faceService.verify(
      request['user'].id,
      dto,
      getMeta(request),
    );
  }

  @Delete('credential')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async deleteCredential(@Body() dto: DeleteFaceDto, @Req() request: Request) {
    return this.faceService.deleteCredential(
      request['user'].id,
      dto.currentPassword,
      getMeta(request),
    );
  }
}
