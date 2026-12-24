import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Mẫu khuôn mặt đã đăng ký của một tài khoản.
 * Chỉ lưu vector descriptor đã mã hoá AES-256-GCM, không lưu ảnh/video.
 */
@Entity('face_credentials')
export class FaceCredential {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_face_credentials_user_id', { unique: true })
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'descriptor_encrypted', type: 'text' })
  descriptorEncrypted: string;

  @Column({ name: 'model_version', type: 'varchar', length: 64 })
  modelVersion: string;

  @Column({ name: 'consent_version', type: 'varchar', length: 32 })
  consentVersion: string;

  @Column({ name: 'consent_at', type: 'timestamp' })
  consentAt: Date;

  @Column({ name: 'failed_attempts', type: 'int', default: 0 })
  failedAttempts: number;

  @Column({ name: 'locked_until', type: 'timestamp', nullable: true })
  lockedUntil: Date | null;

  @Column({ name: 'last_verified_at', type: 'timestamp', nullable: true })
  lastVerifiedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
