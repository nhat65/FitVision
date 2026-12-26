import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Danh sách chương trình được admin chọn hiển thị ở khối
 * "Chọn lộ trình phù hợp" trên trang chủ (tối đa 3, theo sort_order).
 */
@Entity('homepage_featured_programs')
export class HomepageFeaturedProgram {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ name: 'program_id', type: 'uuid' })
  programId: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt?: Date;
}
