import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { Exercise } from '@/entities/exercise.entity';
import { HomepageExpert } from '@/entities/homepage-expert.entity';
import { HomepageFeaturedProgram } from '@/entities/homepage-featured-program.entity';
import { Payment } from '@/entities/payment.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserProfile,
      WorkoutPlan,
      Exercise,
      Enrollment,
      EnrollmentSession,
      PlanExercise,
      Subscription,
      Payment,
      Account,
      HomepageExpert,
      HomepageFeaturedProgram,
    ]),
    JwtModule.register({}),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
