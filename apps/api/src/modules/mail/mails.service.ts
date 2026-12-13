import { createMailerConfig } from '@/configs/nodemailer';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailsService {
  private readonly logger = new Logger(MailsService.name);
  private transporter?: nodemailer.Transporter;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    // Khi gửi qua webhook thì không cần kiểm tra SMTP (và tránh timeout lúc khởi động
    // trên Render free, nơi cổng SMTP bị chặn).
    if (this.configService.get<string>('MAIL_WEBHOOK_URL')?.trim()) {
      this.logger.log('Mail delivery configured via webhook');
      return;
    }
    // Không chặn khởi động ứng dụng nếu SMTP tạm thời không phản hồi.
    void this.initializeTransporter();
  }

  /** Tạo transporter lười, sau khi ConfigModule đã nạp xong biến môi trường. */
  private getTransporter(): nodemailer.Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport(
        createMailerConfig(this.configService),
      );
    }
    return this.transporter;
  }

  private async initializeTransporter() {
    try {
      await this.getTransporter().verify();
      this.logger.log('Mail server connection verified successfully');
    } catch (error) {
      this.logger.error('Failed to initialize mail transporter:', error);
    }
  }

  /**
   * Gửi qua Google Apps Script webhook (HTTPS 443). Dùng cho Render free vì
   * dịch vụ này chặn outbound SMTP 25/465/587. Nếu chưa cấu hình webhook thì
   * quay lại SMTP như cũ (local hoặc Render paid).
   */
  private async sendViaWebhook(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
  }): Promise<boolean> {
    const url = this.configService.get<string>('MAIL_WEBHOOK_URL')?.trim();
    if (!url) return false;

    const secret =
      this.configService.get<string>('MAIL_WEBHOOK_SECRET')?.trim() ?? '';

    try {
      const response = await axios.post(
        url,
        {
          secret,
          to: options.to,
          subject: options.subject,
          text: options.text ?? '',
          html: options.html ?? '',
        },
        {
          timeout: 15_000,
          headers: { 'Content-Type': 'application/json' },
          maxRedirects: 5,
        },
      );

      let data = response.data;
      // Apps Script có thể trả JSON dưới dạng chuỗi (sau redirect
      // script.googleusercontent.com), nên parse thủ công cho chắc.
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          this.logger.error(
            `Mail webhook returned non-JSON response: ${data.slice(0, 200)}`,
          );
          return false;
        }
      }
      if (!data || typeof data !== 'object' || data.ok !== true) {
        this.logger.error(
          `Mail webhook rejected the email: ${JSON.stringify(data)?.slice(0, 300)}`,
        );
        return false;
      }

      this.logger.log(
        `Email sent via webhook (quota remaining: ${data.remaining ?? 'n/a'})`,
      );
      return true;
    } catch (error) {
      this.logger.error('Error sending email via webhook:', error);
      return false;
    }
  }

  private async sendMail(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    from?: string;
  }): Promise<boolean> {
    if (this.configService.get<string>('MAIL_WEBHOOK_URL')?.trim()) {
      return this.sendViaWebhook(options);
    }

    try {
      const from =
        options.from ||
        this.configService.get<string>('MAIL_FROM') ||
        this.configService.get<string>('EMAIL_USER');

      const mailOptions = {
        from,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      };
      const info = await this.getTransporter().sendMail(mailOptions);
      this.logger.log(`Email sent: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error('Error sending email:', error);
      return false;
    }
  }

  // ==================== AI MONITORING EMAILS ====================

  async sendAiMonitoringPurchaseSuccessEmail(user: {
    email: string;
    fullName: string;
    expiryDate: Date;
    planName?: string;
    amount?: number;
  }): Promise<boolean> {
    const subject = '🎉 AI Monitoring Subscription Activated Successfully!';

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to AI Monitoring, ${user.fullName}!</h2>
        
        <p>Thank you for your purchase. Your <strong>AI Monitoring Subscription</strong> is now active.</p>
        
        <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
          <p><strong>Plan:</strong> ${user.planName || 'AI Monitoring'}</p>
          <p><strong>Valid until:</strong> ${user.expiryDate.toLocaleDateString('en-US')}</p>
          ${user.amount ? `<p><strong>Amount paid:</strong> $${user.amount}</p>` : ''}
        </div>

        <p>With AI Monitoring, you can now:</p>
        <ul>
          <li>✅ Get automatic rep counting during workouts</li>
          <li>✅ Receive movement monitoring support</li>
        </ul>

        <a href="${process.env.FRONTEND_URL}/dashboard" 
           style="display: inline-block; background-color: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 25px 0;">
          Go to My Dashboard
        </a>

        <p>Best regards,<br><strong>The FitVision Team</strong></p>
      </div>
    `;

    return this.sendMail({ to: user.email, subject, html });
  }

  async sendAiMonitoringExpiringSoonEmail(user: {
    email: string;
    fullName: string;
    daysLeft: number;
    expiryDate: Date;
  }): Promise<boolean> {
    const subject = `⚠️ Your AI Monitoring Subscription Expires in ${user.daysLeft} Days`;

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2>Hi ${user.fullName},</h2>
        
        <p>Your AI Monitoring subscription will expire in <strong>${user.daysLeft} days</strong> (on ${user.expiryDate.toLocaleDateString('en-US')}).</p>
        
        <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Don't lose your AI workout support!</strong></p>
        </div>

        <p>Renew now to continue using:</p>
        <ul>
          <li>Automatic rep counting</li>
          <li>AI movement monitoring</li>
        </ul>

        <a href="${process.env.FRONTEND_URL}/session" 
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 25px 0;">
          Renew Subscription Now
        </a>

        <p>Best regards,<br>The FitVision Team</p>
      </div>
    `;

    return this.sendMail({ to: user.email, subject, html });
  }

  async sendAiMonitoringExpiredEmail(user: {
    email: string;
    fullName: string;
    expiredDate?: Date;
  }): Promise<boolean> {
    const subject = '⚠️ Your AI Monitoring Subscription Has Expired';

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2>Hi ${user.fullName},</h2>
        
        <p>Your <strong>AI Monitoring Subscription</strong> expired on 
        <strong>${user.expiredDate ? user.expiredDate.toLocaleDateString('en-US') : 'recently'}</strong>.</p>
        
        <div style="background-color: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>AI rep counting and movement monitoring have been paused.</strong></p>
        </div>

        <p>Renew your subscription to continue enjoying automatic rep detection and movement support during your workouts.</p>
        
        <a href="${process.env.FRONTEND_URL}/session" 
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 25px 0;">
          Renew AI Monitoring
        </a>

        <p>Best regards,<br>The FitVision Team</p>
      </div>
    `;

    return this.sendMail({ to: user.email, subject, html });
  }

  async sendPasswordResetEmail(user: {
    email: string;
    fullName: string;
    resetToken: string;
  }): Promise<boolean> {
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${user.resetToken}`;

    const subject = 'Reset Your FitVision Password';

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        
        <p>Hello ${user.fullName},</p>
        
        <p>You have requested to reset your password for your FitVision account.</p>
        
        <p>Click the button below to create a new password:</p>
        
        <a href="${resetLink}" 
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 25px 0;">
          Reset My Password
        </a>

        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          This link will expire in <strong>1 hour</strong> for security reasons.<br>
          If you did not request this reset, please ignore this email.
        </p>

        <p>Best regards,<br>The FitVision Team</p>
      </div>
    `;

    return this.sendMail({ to: user.email, subject, html });
  }

  // ==================== EMAIL VERIFICATION ====================

  async sendEmailVerificationEmail(user: {
    email: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<boolean> {
    const subject = `[FitVision] Mã xác thực email / Email verification code: ${user.code}`;

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="margin-bottom: 8px;">Xác thực email của bạn</h2>
        <p style="color: #666; margin-top: 0;">Verify your FitVision email address</p>

        <p>Chào bạn,</p>
        <p>Nhập mã dưới đây để hoàn tất đăng ký tài khoản FitVision:</p>

        <div style="background-color: #fdf6e3; border: 1px solid #e6d5a8; padding: 24px; border-radius: 12px; margin: 20px 0; text-align: center;">
          <p style="margin: 0 0 8px; font-size: 14px; color: #666;">Mã xác thực / Verification code</p>
          <p style="margin: 0; font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #1f1a0f;">${user.code}</p>
        </div>

        <p style="color: #666; font-size: 14px;">
          Mã có hiệu lực trong <strong>${user.expiresInMinutes} phút</strong>.
          Nếu bạn không đăng ký FitVision, hãy bỏ qua email này.
        </p>
        <p style="color: #666; font-size: 14px;">
          This code expires in <strong>${user.expiresInMinutes} minutes</strong>.
          If you didn't sign up for FitVision, you can ignore this email.
        </p>

        <p>Trân trọng,<br><strong>Đội ngũ FitVision</strong></p>
      </div>
    `;

    return this.sendMail({
      to: user.email,
      subject,
      text: `Mã xác thực FitVision: ${user.code} (hết hạn sau ${user.expiresInMinutes} phút).`,
      html,
    });
  }
}