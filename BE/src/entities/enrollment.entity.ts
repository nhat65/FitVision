import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { WorkoutPlan } from './workout-plan.entity';
import { EnrollmentSession } from './enrollment-session.entity';
import { EnrollmentStatus } from '@/common/enums';

/**
 * Một lượt đăng ký chương trình của user.
 * Thay thế cho 2 bảng cũ `User_Enrollment` + `User_Progress`.
 */
@Entity('enrollments')
@Unique('UQ_enrollments_account_plan', ['accountId', 'planId'])
export class Enrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    enumName: 'enrollments_status_enum',
    default: EnrollmentStatus.ACTIVE,
  })
  status: EnrollmentStatus;

  @Column({
    name: 'start_date',
    type: 'date',
    transformer: {
      to: (value: string) => value,
      from: (value: string | Date) => {
        if (typeof value === 'string') {
          return value.slice(0, 10);
        }
        const date = new Date(value);
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${date.getFullYear()}-${month}-${day}`;
      },
    },
  })
  startDate: string;

  @Column({ name: 'current_week', default: 1 })
  currentWeek: number;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy: string | null;

  @ManyToOne(() => Account, (account) => account.enrollments)
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @ManyToOne(() => WorkoutPlan, (plan) => plan.enrollments)
  @JoinColumn({ name: 'plan_id' })
  plan: WorkoutPlan;

  @OneToMany(() => EnrollmentSession, (session) => session.enrollment)
  sessions: EnrollmentSession[];
}
