import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { AiSessionsService, LeaseRequestMeta } from './ai-sessions.service';
import { EndLeaseDto, StartLeaseDto } from './dto/ai-session.dto';

function getMeta(request: Request): LeaseRequestMeta {
  return {
    ipAddress: request.ip || request.socket?.remoteAddress || null,
    userAgent: request.headers['user-agent'] ?? null,
  };
}

@Controller('ai-sessions')
@UseGuards(JwtAuthGuard)
export class AiSessionsController {
  constructor(private readonly aiSessionsService: AiSessionsService) {}

  @Post('start')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async start(@Body() dto: StartLeaseDto, @Req() request: Request) {
    return this.aiSessionsService.start(
      request['user'].id,
      dto,
      getMeta(request),
    );
  }

  @Post(':leaseId/heartbeat')
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  async heartbeat(
    @Param('leaseId', new ParseUUIDPipe()) leaseId: string,
    @Body() dto: EndLeaseDto,
    @Req() request: Request,
  ) {
    return this.aiSessionsService.heartbeat(
      request['user'].id,
      leaseId,
      dto.deviceId,
    );
  }

  @Post(':leaseId/end')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async end(
    @Param('leaseId', new ParseUUIDPipe()) leaseId: string,
    @Body() dto: EndLeaseDto,
    @Req() request: Request,
  ) {
    return this.aiSessionsService.end(
      request['user'].id,
      leaseId,
      dto.deviceId,
    );
  }
}
