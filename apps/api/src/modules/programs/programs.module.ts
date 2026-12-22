import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { Exercise } from '@/entities/exercise.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { ProgramsController } from './programs.controller';
import { ProgramsService } from './programs.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkoutPlan,
      PlanExercise,
      Exercise,
      Enrollment,
      EnrollmentSession,
      Account,
    ]),
    JwtModule.register({}),
  ],
  controllers: [ProgramsController],
  providers: [ProgramsService],
  exports: [ProgramsService],
})
export class ProgramsModule {}
