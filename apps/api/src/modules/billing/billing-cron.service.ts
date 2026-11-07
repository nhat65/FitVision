import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThan, Repository } from 'typeorm';
import { SubscriptionStatus } from '@/common/enums';
import { Subscription } from '@/entities/subscription.entity';
import { MailsService } from '@/modules/mail/mails.service';

@Injectable()
export class BillingCronService {
  private readonly logger = new Logger(BillingCronService.name);

  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly mailsService: MailsService,
  ) {}

  /**
   * Chạy mỗi ngày lúc 8h sáng:
   * - Gửi nhắc nhở sắp hết hạn (trước 7 ngày và 1 ngày)
   * - Đánh dấu subscription đã hết hạn
   */
  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async handleSubscriptionReminders() {
    this.logger.log('Running daily subscription cron job...');

    const today = new Date();

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);
    await this.sendExpiringSoonEmails(7, sevenDaysLater);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    await this.sendExpiringSoonEmails(1, tomorrow);

    await this.processExpiredSubscriptions();
  }

  private async sendExpiringSoonEmails(daysLeft: number, expiryDate: Date) {
    const subscriptions = await this.subscriptionRepository.find({
      where: {
        endDate: Between(new Date(), expiryDate),
        status: SubscriptionStatus.ACTIVE,
        isActive: true,
      },
      relations: { account: { profile: true } },
    });

    for (const subscription of subscriptions) {
      const email = subscription.account?.email;
      if (!email || !subscription.endDate) {
        continue;
      }

      try {
        await this.mailsService.sendAiMonitoringExpiringSoonEmail({
          email,
          fullName: subscription.account?.profile?.fullName || 'User',
          daysLeft,
          expiryDate: subscription.endDate,
        });
        this.logger.log(
          `Sent expiring soon email to ${email} (${daysLeft} days left)`,
        );
      } catch (error) {
        this.logger.error(`Failed to send email to ${email}`, error);
      }
    }
  }

  private async processExpiredSubscriptions() {
    const expiredSubscriptions = await this.subscriptionRepository.find({
      where: {
        endDate: LessThan(new Date()),
        status: SubscriptionStatus.ACTIVE,
        isActive: true,
      },
      relations: { account: { profile: true } },
    });

    for (const subscription of expiredSubscriptions) {
      try {
        await this.subscriptionRepository.update(subscription.id, {
          status: SubscriptionStatus.EXPIRED,
          isActive: false,
        });

        const email = subscription.account?.email;
        if (email) {
          await this.mailsService.sendAiMonitoringExpiredEmail({
            email,
            fullName: subscription.account?.profile?.fullName || 'User',
            expiredDate: subscription.endDate ?? undefined,
          });
        }

        this.logger.log(
          `Marked subscription ${subscription.id} as EXPIRED and sent email`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to process expired subscription ${subscription.id}`,
          error,
        );
      }
    }
  }
}
