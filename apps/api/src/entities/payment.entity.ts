import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { Subscription } from './subscription.entity';
import { PaymentMethod, PaymentStatus, PaymentType } from '@/common/enums';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'account_id' })
  accountId: string;

  @ManyToOne(() => Account, (account) => account.payments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({
    name: 'payment_type',
    type: 'enum',
    enum: PaymentType,
    enumName: 'payments_payment_type_enum',
    default: PaymentType.OTHER,
  })
  paymentType: PaymentType;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    enumName: 'payments_payment_method_enum',
    default: PaymentMethod.PAYPAL,
  })
  paymentMethod: PaymentMethod;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    enumName: 'payments_status_enum',
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 50 })
  currency: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'paypal_order_id',
    nullable: true,
  })
  paypalOrderId: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'paypal_capture_id',
    nullable: true,
  })
  paypalCaptureId: string | null;

  @Column({ type: 'uuid', name: 'related_id', nullable: true })
  relatedId: string | null;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Subscription, (subscription) => subscription.payment)
  subscriptions: Subscription[];
}
