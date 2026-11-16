import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { PlanExercise } from './plan-exercise.entity';
import { Enrollment } from './enrollment.entity';
import { FitnessLevel } from '@/common/enums';

export type SessionsPerWeek = 3 | 4 | 5 | 6;

@Entity('workout_plans')
export class WorkoutPlan {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  description?: string | null;

  @Column('text', { array: true, nullable: true })
  goals?: string[] | null;

  @Column({ name: 'total_days', type: 'int', nullable: true })
  totalDays?: number | null;

  @Column({ name: 'duration_weeks' })
  durationWeeks: number;

  @Column({ name: 'duration_per_session', type: 'varchar', nullable: true })
  durationPerSession?: string | null;

  @Column({ name: 'calories_per_session', type: 'int', nullable: true })
  caloriesPerSession?: number | null;

  @Column({ name: 'is_premium', type: 'boolean', nullable: true })
  isPremium?: boolean | null;

  @Column({ name: 'price', type: 'decimal', scale: 2, nullable: true })
  price?: number | null;

  @Column({
    name: 'ai_monitoring_fee',
    type: 'decimal',
    scale: 2,
    nullable: true,
  })
  aiMonitoringFee?: number | null;

  @Column({ name: 'image_url', type: 'varchar', nullable: true })
  imageUrl?: string | null;

  @Column({ name: 'image_public_id', type: 'varchar', nullable: true })
  imagePublicId?: string | null;

  @Column({
    type: 'enum',
    enum: FitnessLevel,
    enumName: 'workout_plans_difficulty_enum',
  })
  difficulty: FitnessLevel;

  @Column({
    name: 'sessions_per_week',
    type: 'int',
    nullable: true,
  })
  sessionsPerWeek: SessionsPerWeek | null;

  @Column({ name: 'created_by', type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => Account, (account) => account.createdPlans)
  @JoinColumn({ name: 'created_by' })
  creator: Account;

  @OneToMany(() => PlanExercise, (planExercise) => planExercise.plan)
  planExercises: PlanExercise[];

  @OneToMany(() => Enrollment, (enrollment) => enrollment.plan)
  enrollments: Enrollment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy: string | null;
}
