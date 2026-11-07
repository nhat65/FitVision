import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { Payment } from '@/entities/payment.entity';
import { Subscription } from '@/entities/subscription.entity';
import { EnrollmentsModule } from '@/modules/enrollments/enrollments.module';
import { MailsModule } from '@/modules/mail/mails.module';
import { BillingController } from './billing.controller';
import { BillingCronService } from './billing-cron.service';
import { BillingService } from './billing.service';

@Module({
  imports: [
    HttpModule,
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([Payment, Subscription]),
    JwtModule.register({}),
    MailsModule,
    EnrollmentsModule,
  ],
  controllers: [BillingController],
  providers: [BillingService, BillingCronService],
  exports: [BillingService],
})
export class BillingModule {}
