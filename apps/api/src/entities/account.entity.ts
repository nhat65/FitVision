import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AccountRole } from '@/common/enums';
import { RefreshToken } from './refresh-token.entity';
import { UserProfile } from './user-profile.entity';
import { Enrollment } from './enrollment.entity';
import { Subscription } from './subscription.entity';
import { Payment } from './payment.entity';
import { WorkoutPlan } from './workout-plan.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'email', type: 'varchar', length: 100 })
  email: string;

  @Column({ name: 'password', type: 'varchar', length: 100 })
  password: string;

  @Column({
    name: 'role',
    type: 'enum',
    enum: AccountRole,
    enumName: 'accounts_role_enum',
  })
  role: AccountRole;

  @Column({ name: 'locked_at', type: 'timestamp', nullable: true })
  lockedAt: Date | null;

  @Column({ name: 'locked_reason', type: 'varchar', length: 255, nullable: true })
  lockedReason: string | null;

  /** Thời điểm email được xác thực; null nghĩa là chưa xác thực. */
  @Column({ name: 'email_verified_at', type: 'timestamp', nullable: true })
  emailVerifiedAt: Date | null;

  /** Mã xác thực 6 chữ số đang chờ dùng (đã hash). */
  @Column({
    name: 'email_verification_code',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  emailVerificationCode: string | null;

  @Column({
    name: 'email_verification_expires_at',
    type: 'timestamp',
    nullable: true,
  })
  emailVerificationExpiresAt: Date | null;

  @Column({
    name: 'email_verification_sent_at',
    type: 'timestamp',
    nullable: true,
  })
  emailVerificationSentAt: Date | null;

  @Column({
    name: 'email_verification_attempts',
    type: 'int',
    default: 0,
  })
  emailVerificationAttempts: number;

  /** Hash token đặt lại mật khẩu đang chờ dùng. */
  @Column({
    name: 'reset_password_token',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  resetPasswordToken: string | null;

  @Column({
    name: 'reset_password_expires_at',
    type: 'timestamp',
    nullable: true,
  })
  resetPasswordExpiresAt: Date | null;

  @Column({
    name: 'reset_password_sent_at',
    type: 'timestamp',
    nullable: true,
  })
  resetPasswordSentAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => UserProfile, (profile) => profile.account)
  profile: UserProfile;

  @OneToMany(() => RefreshToken, (refreshToken) => refreshToken.account)
  refreshTokens: RefreshToken[];

  @OneToMany(() => Enrollment, (enrollment) => enrollment.account)
  enrollments: Enrollment[];

  @OneToMany(() => Subscription, (subscription) => subscription.account)
  subscriptions: Subscription[];

  @OneToMany(() => Payment, (payment) => payment.account)
  payments: Payment[];

  @OneToMany(() => WorkoutPlan, (plan) => plan.creator)
  createdPlans: WorkoutPlan[];
}
