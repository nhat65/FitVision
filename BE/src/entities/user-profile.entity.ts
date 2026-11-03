import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { FitnessGoal, FitnessLevel } from '@/common/enums';

@Entity('user_profiles')
export class UserProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'full_name' })
  fullName?: string;

  @Column()
  weight?: number;

  @Column()
  height?: number;

  @Column({ name: 'avatar_url', type: 'varchar', nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'date_of_birth', type: 'date' })
  dateOfBirth: Date;

  @Column({
    name: 'fitness_level',
    type: 'enum',
    enum: FitnessLevel,
    enumName: 'user_profiles_fitness_level_enum',
    nullable: true,
  })
  fitnessLevel: FitnessLevel | null;

  @Column({
    name: 'fitness_goal',
    type: 'enum',
    enum: FitnessGoal,
    enumName: 'user_profiles_fitness_goal_enum',
    nullable: true,
  })
  fitnessGoal: FitnessGoal | null;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy: string | null;

  @OneToOne(() => Account, (account) => account.profile)
  @JoinColumn({ name: 'account_id', referencedColumnName: 'id' })
  account: Account;
}
