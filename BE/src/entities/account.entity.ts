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
