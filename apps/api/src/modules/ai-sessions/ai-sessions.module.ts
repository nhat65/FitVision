import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiSessionLease } from '@/entities/ai-session-lease.entity';
import { FaceVerificationToken } from '@/entities/face-verification-token.entity';
import { BillingModule } from '@/modules/billing/billing.module';
import { FaceModule } from '@/modules/face/face.module';
import { AiSessionsController } from './ai-sessions.controller';
import { AiSessionsService } from './ai-sessions.service';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([AiSessionLease, FaceVerificationToken]),
    BillingModule,
    FaceModule,
  ],
  controllers: [AiSessionsController],
  providers: [AiSessionsService],
  exports: [AiSessionsService],
})
export class AiSessionsModule {}
