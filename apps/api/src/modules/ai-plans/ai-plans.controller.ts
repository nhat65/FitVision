import { Controller, Get } from '@nestjs/common';
import { AiPlansService } from './ai-plans.service';

/** Giá gói AI công khai cho paywall; chỉ trả các gói đang bật. */
@Controller('ai-plans')
export class AiPlansController {
  constructor(private readonly aiPlansService: AiPlansService) {}

  @Get()
  async findActive() {
    return this.aiPlansService.findActive();
  }
}
