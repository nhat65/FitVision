import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Thử thách liveness ngắn hạn, dùng một lần, chỉ lưu hash token. */
@Entity('face_challenges')
export class FaceChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_face_challenges_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'token_hash', type: 'varchar', length: 64 })
  tokenHash: string;

  @Column({ name: 'actions', type: 'varchar', length: 64 })
  actions: string;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
