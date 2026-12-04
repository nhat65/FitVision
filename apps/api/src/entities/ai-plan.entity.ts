import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Gói giám sát AI bán lẻ (không gắn với chương trình cụ thể).
 * Giá được quản trị trong /admin/pricing, dùng chung cho paywall và PayPal.
 */
@Entity('ai_plans')
export class AiPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Mã ổn định để FE đối chiếu: monthly, quarterly... */
  @Column({ type: 'varchar', length: 40, unique: true })
  code: string;

  @Column({ name: 'name_vi', type: 'varchar', length: 120 })
  nameVi: string;

  @Column({ name: 'name_en', type: 'varchar', length: 120 })
  nameEn: string;

  /** Giá quy đổi mỗi tháng, dùng để so sánh giữa các gói. */
  @Column({ name: 'price_per_month', type: 'decimal', precision: 10, scale: 2 })
  pricePerMonth: string;

  /** Số tiền thực thu tại PayPal cho cả gói. */
  @Column({ name: 'total_price', type: 'decimal', precision: 10, scale: 2 })
  totalPrice: string;

  /** Số tháng AI được kích hoạt sau khi thanh toán. */
  @Column({ name: 'duration_months', type: 'int' })
  durationMonths: number;

  @Column({ name: 'badge_vi', type: 'varchar', length: 80, nullable: true })
  badgeVi: string | null;

  @Column({ name: 'badge_en', type: 'varchar', length: 80, nullable: true })
  badgeEn: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
