import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { HomepageExpert } from '@/entities/homepage-expert.entity';
import { HomepageFeaturedProgram } from '@/entities/homepage-featured-program.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { HomepageController } from './homepage.controller';
import { HomepageService } from './homepage.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HomepageExpert,
      HomepageFeaturedProgram,
      WorkoutPlan,
    ]),
    JwtModule.register({}),
  ],
  controllers: [HomepageController],
  providers: [HomepageService],
})
export class HomepageModule {}
