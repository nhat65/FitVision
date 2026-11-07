import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Enrollment } from './enrollment.entity';

/**
 * Một buổi tập đã hoàn thành trong một enrollment.
 * Thay thế cho bảng cũ `User_Progress_Days`.
 */
@Entity('enrollment_sessions')
@Unique('UQ_enrollment_sessions_enrollment_day', ['enrollmentId', 'dayNumber'])
export class EnrollmentSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'enrollment_id', type: 'uuid' })
  enrollmentId: string;

  @Column({ name: 'day_number' })
  dayNumber: number;

  @Column({ name: 'week_number' })
  weekNumber: number;

  @Column({
    name: 'total_calories',
    type: 'int',
    nullable: true,
    default: 0,
  })
  totalCalories: number;

  @Column({
    name: 'total_time_seconds',
    type: 'int',
    nullable: true,
    default: 0,
    comment: 'Total workout time in seconds',
  })
  totalTimeSeconds: number;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy: string | null;

  @ManyToOne(() => Enrollment, (enrollment) => enrollment.sessions)
  @JoinColumn({ name: 'enrollment_id' })
  enrollment: Enrollment;
}
