import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { PaymentType } from '@/common/enums';

export class CreateOrderDto {
  @IsOptional()
  @IsEnum(PaymentType)
  paymentType?: PaymentType;

  /** Mã gói AI trong bảng ai_plans (monthly, quarterly...). */
  @IsOptional()
  @IsString()
  planCode?: string;

  /** Chương trình mua lẻ hoặc mua kèm AI. */
  @IsOptional()
  @IsString()
  courseId?: string;

  /**
   * Chỉ dùng cho các loại thanh toán không có nguồn giá trong DB
   * (subscription/other). Gói AI và chương trình luôn do server tự tính.
   */
  @IsOptional()
  @IsNumber()
  amount?: number;

  @IsOptional()
  @IsString()
  currency?: string;
}
