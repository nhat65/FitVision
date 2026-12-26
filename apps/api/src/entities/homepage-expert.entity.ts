import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Chuyên gia hiển thị ở khối "Được rà soát bởi chuyên gia" trên trang chủ. */
@Entity('homepage_experts')
export class HomepageExpert {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ name: 'name_vi', type: 'varchar', length: 120 })
  nameVi: string;

  @Column({ name: 'name_en', type: 'varchar', length: 120, nullable: true })
  nameEn?: string | null;

  @Column({ name: 'role_vi', type: 'varchar', length: 160 })
  roleVi: string;

  @Column({ name: 'role_en', type: 'varchar', length: 160, nullable: true })
  roleEn?: string | null;

  @Column({ name: 'credential_vi', type: 'varchar', length: 255, nullable: true })
  credentialVi?: string | null;

  @Column({ name: 'credential_en', type: 'varchar', length: 255, nullable: true })
  credentialEn?: string | null;

  @Column({ name: 'bio_vi', type: 'text', nullable: true })
  bioVi?: string | null;

  @Column({ name: 'bio_en', type: 'text', nullable: true })
  bioEn?: string | null;

  @Column({ name: 'photo_url', type: 'varchar', length: 500, nullable: true })
  photoUrl?: string | null;

  @Column({
    name: 'photo_public_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  photoPublicId?: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt?: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt?: Date;
}
