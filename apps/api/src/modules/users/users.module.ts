import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserProfile,
      Account,
      Enrollment,
      EnrollmentSession,
      WorkoutPlan,
      RefreshToken,
    ]),
    JwtModule.register({}),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
