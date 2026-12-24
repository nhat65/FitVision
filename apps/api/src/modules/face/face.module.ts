import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '@/entities/account.entity';
import { AiSessionLease } from '@/entities/ai-session-lease.entity';
import { FaceChallenge } from '@/entities/face-challenge.entity';
import { FaceCredential } from '@/entities/face-credential.entity';
import { FaceVerificationLog } from '@/entities/face-verification-log.entity';
import { FaceVerificationToken } from '@/entities/face-verification-token.entity';
import { FaceController } from './face.controller';
import { FaceService } from './face.service';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      Account,
      AiSessionLease,
      FaceChallenge,
      FaceCredential,
      FaceVerificationLog,
      FaceVerificationToken,
    ]),
  ],
  controllers: [FaceController],
  providers: [FaceService],
  exports: [FaceService],
})
export class FaceModule {}
