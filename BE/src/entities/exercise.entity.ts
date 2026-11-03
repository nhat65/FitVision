import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FitnessLevel } from '@/common/enums';

@Entity('exercises')
export class Exercise {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Column({ name: 'muscle_group', type: 'varchar', nullable: true })
  muscleGroup: string | null;

  @Column({
    type: 'enum',
    enum: FitnessLevel,
    enumName: 'exercises_difficulty_enum',
    nullable: true,
  })
  difficulty: FitnessLevel | null;

  @Column({ name: 'instructions', type: 'varchar', nullable: true })
  instructions: string | null;

  @Column({ name: 'video_url', type: 'varchar', nullable: true })
  videoUrl: string | null;

  @Column({ name: 'video_public_id', type: 'varchar', nullable: true })
  videoPublicId: string | null;

  @Column('float', { name: 'video_duration', nullable: true })
  videoDuration: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'varchar', nullable: true })
  updatedBy: string | null;
}
