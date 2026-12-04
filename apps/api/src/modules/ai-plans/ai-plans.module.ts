import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiPlan } from '@/entities/ai-plan.entity';
import { AdminAiPlansController } from './admin-ai-plans.controller';
import { AiPlansController } from './ai-plans.controller';
import { AiPlansService } from './ai-plans.service';

@Module({
  imports: [TypeOrmModule.forFeature([AiPlan]), JwtModule.register({})],
  controllers: [AiPlansController, AdminAiPlansController],
  providers: [AiPlansService],
  exports: [AiPlansService],
})
export class AiPlansModule {}
