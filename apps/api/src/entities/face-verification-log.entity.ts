import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Nhật ký xác thực khuôn mặt — không chứa descriptor hay ảnh. */
@Entity('face_verification_logs')
export class FaceVerificationLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_face_verification_logs_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'action', type: 'varchar', length: 20 })
  action: string;

  @Column({ name: 'success', type: 'boolean', default: false })
  success: boolean;

  @Column({ name: 'reason', type: 'varchar', length: 64, nullable: true })
  reason: string | null;

  @Column({
    name: 'match_distance',
    type: 'double precision',
    nullable: true,
  })
  matchDistance: number | null;

  @Column({ name: 'device_id', type: 'varchar', length: 100, nullable: true })
  deviceId: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  ipAddress: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
