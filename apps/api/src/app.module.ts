import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from '@/configs/database.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdminModule } from '@/modules/admin/admin.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { BillingModule } from '@/modules/billing/billing.module';
import { EnrollmentsModule } from '@/modules/enrollments/enrollments.module';
import { ExercisesModule } from '@/modules/exercises/exercises.module';
import { MailsModule } from '@/modules/mail/mails.module';
import { ProgramsModule } from '@/modules/programs/programs.module';
import { ProgressModule } from '@/modules/progress/progress.module';
import { UploadsModule } from '@/modules/uploads/uploads.module';
import { UsersModule } from '@/modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(databaseConfig),
    JwtModule.register({}),
    AuthModule,
    UsersModule,
    ExercisesModule,
    ProgramsModule,
    EnrollmentsModule,
    ProgressModule,
    BillingModule,
    UploadsModule,
    AdminModule,
    MailsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
