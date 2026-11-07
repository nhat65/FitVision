import { IsBoolean, IsNumber, Min } from 'class-validator';

export class UpdatePricingDto {
  @IsBoolean()
  isPremium: boolean;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(0)
  aiMonitoringFee: number;
}
