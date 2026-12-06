import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { Account } from '@/entities/account.entity';
import { Payment } from '@/entities/payment.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { AiPlansModule } from '@/modules/ai-plans/ai-plans.module';
import { EnrollmentsModule } from '@/modules/enrollments/enrollments.module';
import { MailsModule } from '@/modules/mail/mails.module';
import { BillingController } from './billing.controller';
import { BillingCronService } from './billing-cron.service';
import { BillingService } from './billing.service';

@Module({
  imports: [
    HttpModule,
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      Payment,
      Subscription,
      WorkoutPlan,
      Account,
      UserProfile,
    ]),
    JwtModule.register({}),
    MailsModule,
    EnrollmentsModule,
    AiPlansModule,
  ],
  controllers: [BillingController],
  providers: [BillingService, BillingCronService],
  exports: [BillingService],
})
export class BillingModule {}
