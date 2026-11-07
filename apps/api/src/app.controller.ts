import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { Roles } from './common/decorators/role.decorator';
import { AccountRole } from './constants/enum';
import { RolesGuard } from './common/guards/role.guard';

@Controller()
@UseGuards(JwtAuthGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}


  @Get()
  @Roles(AccountRole.ADMIN)
  @UseGuards(RolesGuard)
  getHello(): string {
    return this.appService.getHello();
  }
}
