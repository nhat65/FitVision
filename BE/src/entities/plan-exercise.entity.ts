import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WorkoutPlan } from './workout-plan.entity';
import { Exercise } from './exercise.entity';
import { DayOfWeek } from '@/common/enums';

@Entity('plan_exercises')
export class PlanExercise {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId?: string;

  @Column({ name: 'exercise_id', type: 'uuid' })
  exerciseId: string;

  @Column({
    name: 'day_of_week',
    type: 'enum',
    enum: DayOfWeek,
    enumName: 'plan_exercises_day_of_week_enum',
  })
  dayOfWeek: DayOfWeek;

  @Column({ name: 'sort_order' })
  order: number;

  @Column({ type: 'int', nullable: true })
  sets: number | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  reps: string | null;

  @Column({ name: 'rest_time', type: 'int', nullable: true })
  restTime: number | null;

  @ManyToOne(() => WorkoutPlan, (plan) => plan.planExercises)
  @JoinColumn({ name: 'plan_id' })
  plan?: WorkoutPlan;

  @ManyToOne(() => Exercise)
  @JoinColumn({ name: 'exercise_id' })
  exercise?: Exercise;

  @CreateDateColumn({ name: 'created_at' })
  createdAt?: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt?: Date;

  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy?: string | null;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy?: string | null;
}
