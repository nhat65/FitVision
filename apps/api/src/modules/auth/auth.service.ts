import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { MoreThan, Repository } from 'typeorm';
import { randomBytes, randomInt } from 'crypto';
import * as bcrypt from 'bcrypt';
import { AccountRole } from '@/common/enums';
import { Account } from '@/entities/account.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { MailsService } from '@/modules/mail/mails.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

/** Mã xác thực email: 6 số, sống 10 phút, gửi lại tối thiểu sau 60 giây. */
const VERIFICATION_CODE_TTL_MINUTES = 10;
const VERIFICATION_RESEND_COOLDOWN_SECONDS = 60;
const MAX_VERIFICATION_ATTEMPTS = 5;

/** Đặt lại mật khẩu: token sống 60 phút, gửi lại tối thiểu sau 60 giây. */
const PASSWORD_RESET_TTL_MINUTES = 60;
const PASSWORD_RESET_RESEND_COOLDOWN_SECONDS = 60;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(UserProfile)
    private readonly userRepository: Repository<UserProfile>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailsService: MailsService,
  ) {}

  async login(loginDto: LoginDto, request: Request) {
    try {
      const { email: rawEmail, password } = loginDto;
      const email = rawEmail.trim().toLowerCase();
      const account = await this.accountRepository.findOne({
        where: { email },
        select: [
          'id',
          'email',
          'password',
          'role',
          'lockedAt',
          'emailVerifiedAt',
        ],
      });
      if (!account) {
        throw new UnauthorizedException('Invalid email!');
      }
      if (account.lockedAt) {
        throw new UnauthorizedException(
          'Account is locked. Please contact an administrator.',
        );
      }

      const user = await this.userRepository.findOne({
        where: { accountId: account.id },
        select: [
          'id',
          'fullName',
          'weight',
          'height',
          'fitnessGoal',
          'fitnessLevel',
        ],
      });

      const isPasswordValid = await bcrypt.compare(password, account.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid password!');
      }

      if (!account.emailVerifiedAt) {
        throw new ForbiddenException({
          message: 'Please verify your email before signing in',
          code: 'EMAIL_NOT_VERIFIED',
        });
      }

      const result = await this.generateTokens(
        {
          accountId: account.id,
          username: account.email,
          role: account.role,
        },
        request,
      );

      const hasAiMonitoring = await this.subscriptionRepo.findOne({
        where: { accountId: account.id, isActive: true },
      });

      return {
        status: true,
        message: 'Login successful',
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          user: {
            id: account.id,
            userId: user?.id,
            fullName: user?.fullName,
            email: account.email,
            role: account.role,
            weight: user?.weight,
            height: user?.height,
            fitnessGoal: user?.fitnessGoal,
            fitnessLevel: user?.fitnessLevel,
            aiMonitoring: Boolean(hasAiMonitoring),
          },
        },
      };
    } catch (error) {
      this.logger.error(`Login error: ${error.message}`, error.stack);
      if (
        error instanceof UnauthorizedException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      throw new BadRequestException('Login failed');
    }
  }

  async register(registerDto: RegisterDto) {
    const { email: rawEmail, password, confirmPassword } = registerDto;
    const email = rawEmail.trim().toLowerCase();

    if (password !== confirmPassword) {
      throw new BadRequestException({
        message: 'Password must match confirmation password',
        code: 'PASSWORD_MISMATCH',
      });
    }

    try {
      const existingAccount = await this.accountRepository.findOne({
        where: { email },
      });

      // Email đã xác thực thì không cho đăng ký lại.
      if (existingAccount?.emailVerifiedAt) {
        throw new ConflictException({
          message: 'Email is already registered',
          code: 'EMAIL_ALREADY_IN_USE',
        });
      }

      let account = existingAccount;
      if (!account) {
        const hashedPassword = await bcrypt.hash(password, 10);
        account = this.accountRepository.create({
          email,
          password: hashedPassword,
          // Không bao giờ lấy role từ client: đăng ký công khai luôn là USER.
          role: AccountRole.USER,
          emailVerifiedAt: null,
        });
      }

      const code = this.generateVerificationCode();
      account.emailVerificationCode = await bcrypt.hash(code, 10);
      account.emailVerificationExpiresAt = new Date(
        Date.now() + VERIFICATION_CODE_TTL_MINUTES * 60_000,
      );
      account.emailVerificationSentAt = new Date();
      account.emailVerificationAttempts = 0;
      await this.accountRepository.save(account);

      const sent = await this.mailsService.sendEmailVerificationEmail({
        email,
        code,
        expiresInMinutes: VERIFICATION_CODE_TTL_MINUTES,
      });
      if (!sent) {
        throw new BadRequestException({
          message: 'Could not send verification email. Please try again.',
          code: 'VERIFICATION_EMAIL_FAILED',
        });
      }

      this.logger.log(`Verification code sent to ${email}`);

      return {
        status: true,
        message: 'Verification code sent. Please check your email.',
        data: {
          email,
          requiresVerification: true,
          expiresInMinutes: VERIFICATION_CODE_TTL_MINUTES,
        },
      };
    } catch (error) {
      this.logger.error(`Registration error: ${error.message}`, error.stack);
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new BadRequestException('Registration failed');
    }
  }

  /** Xác thực email bằng mã 6 số đã gửi khi đăng ký. */
  async verifyEmail(dto: VerifyEmailDto) {
    const email = dto.email.trim().toLowerCase();
    const code = dto.code.trim();

    const account = await this.accountRepository.findOne({
      where: { email },
    });

    if (!account) {
      throw new BadRequestException({
        message: 'Verification code is invalid or expired',
        code: 'INVALID_VERIFICATION_CODE',
      });
    }

    if (account.emailVerifiedAt) {
      return {
        status: true,
        message: 'Email is already verified',
        data: { email, verified: true },
      };
    }

    if (
      !account.emailVerificationCode ||
      !account.emailVerificationExpiresAt
    ) {
      throw new BadRequestException({
        message: 'Verification code is invalid or expired',
        code: 'INVALID_VERIFICATION_CODE',
      });
    }

    if (account.emailVerificationExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException({
        message: 'Verification code has expired. Please request a new one.',
        code: 'VERIFICATION_CODE_EXPIRED',
      });
    }

    if (account.emailVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new BadRequestException({
        message: 'Too many incorrect attempts. Please request a new code.',
        code: 'TOO_MANY_VERIFICATION_ATTEMPTS',
      });
    }

    const isMatch = await bcrypt.compare(code, account.emailVerificationCode);
    if (!isMatch) {
      await this.accountRepository.update(account.id, {
        emailVerificationAttempts: account.emailVerificationAttempts + 1,
      });
      throw new BadRequestException({
        message: 'Verification code is incorrect',
        code: 'INVALID_VERIFICATION_CODE',
      });
    }

    account.emailVerifiedAt = new Date();
    account.emailVerificationCode = null;
    account.emailVerificationExpiresAt = null;
    account.emailVerificationSentAt = null;
    account.emailVerificationAttempts = 0;
    await this.accountRepository.save(account);

    this.logger.log(`Email verified for ${email}`);

    return {
      status: true,
      message: 'Email verified successfully',
      data: { email, verified: true },
    };
  }

  /** Gửi lại mã xác thực, có giới hạn tần suất 60 giây. */
  async resendVerification(dto: ResendVerificationDto) {
    const email = dto.email.trim().toLowerCase();

    const account = await this.accountRepository.findOne({
      where: { email },
    });

    if (!account) {
      throw new NotFoundException({
        message: 'Account not found',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    if (account.emailVerifiedAt) {
      throw new BadRequestException({
        message: 'Email is already verified',
        code: 'EMAIL_ALREADY_VERIFIED',
      });
    }

    if (account.emailVerificationSentAt) {
      const elapsedMs =
        Date.now() - account.emailVerificationSentAt.getTime();
      const cooldownMs = VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000;
      if (elapsedMs < cooldownMs) {
        const retryAfterSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
        throw new BadRequestException({
          message: `Please wait ${retryAfterSeconds}s before requesting a new code`,
          code: 'VERIFICATION_RESEND_TOO_SOON',
          retryAfterSeconds,
        });
      }
    }

    const code = this.generateVerificationCode();
    account.emailVerificationCode = await bcrypt.hash(code, 10);
    account.emailVerificationExpiresAt = new Date(
      Date.now() + VERIFICATION_CODE_TTL_MINUTES * 60_000,
    );
    account.emailVerificationSentAt = new Date();
    account.emailVerificationAttempts = 0;
    await this.accountRepository.save(account);

    const sent = await this.mailsService.sendEmailVerificationEmail({
      email,
      code,
      expiresInMinutes: VERIFICATION_CODE_TTL_MINUTES,
    });
    if (!sent) {
      throw new BadRequestException({
        message: 'Could not send verification email. Please try again.',
        code: 'VERIFICATION_EMAIL_FAILED',
      });
    }

    return {
      status: true,
      message: 'Verification code resent',
      data: {
        email,
        requiresVerification: true,
        expiresInMinutes: VERIFICATION_CODE_TTL_MINUTES,
      },
    };
  }

  private generateVerificationCode(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /**
   * Gửi link đặt lại mật khẩu. Luôn trả cùng một thông báo để không lộ
   * email nào đã đăng ký. Token dạng `<accountId>.<random>`; DB chỉ lưu hash.
   */
  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const genericResponse = {
      status: true,
      message:
        'If that email is registered, a password reset link has been sent.',
    };

    try {
      const account = await this.accountRepository.findOne({
        where: { email },
      });
      if (!account) {
        return genericResponse;
      }

      if (
        account.resetPasswordSentAt &&
        Date.now() - account.resetPasswordSentAt.getTime() <
          PASSWORD_RESET_RESEND_COOLDOWN_SECONDS * 1000
      ) {
        return genericResponse;
      }

      const rawToken = randomBytes(32).toString('hex');
      account.resetPasswordToken = await bcrypt.hash(rawToken, 10);
      account.resetPasswordExpiresAt = new Date(
        Date.now() + PASSWORD_RESET_TTL_MINUTES * 60_000,
      );
      account.resetPasswordSentAt = new Date();
      await this.accountRepository.save(account);

      const profile = await this.userRepository.findOne({
        where: { accountId: account.id },
        select: ['fullName'],
      });

      const sent = await this.mailsService.sendPasswordResetEmail({
        email: account.email,
        fullName: profile?.fullName || account.email,
        resetToken: `${account.id}.${rawToken}`,
      });
      if (!sent) {
        this.logger.error(
          `Could not send password reset email to ${account.email}`,
        );
      }

      return genericResponse;
    } catch (error) {
      // Không để lộ lỗi nội bộ hoặc sự tồn tại của email.
      this.logger.error(
        `Forgot password error: ${error.message}`,
        error.stack,
      );
      return genericResponse;
    }
  }

  async resetPassword(dto: ResetPasswordDto) {
    const [accountId, rawToken] = dto.token.split('.');
    if (!accountId || !rawToken) {
      throw new BadRequestException({
        message: 'Invalid reset token',
        code: 'INVALID_RESET_TOKEN',
      });
    }

    const account = await this.accountRepository.findOne({
      where: { id: accountId },
    });
    if (
      !account ||
      !account.resetPasswordToken ||
      !account.resetPasswordExpiresAt
    ) {
      throw new BadRequestException({
        message: 'Invalid reset token',
        code: 'INVALID_RESET_TOKEN',
      });
    }

    if (account.resetPasswordExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException({
        message: 'Reset token has expired',
        code: 'RESET_TOKEN_EXPIRED',
      });
    }

    const isMatch = await bcrypt.compare(
      rawToken,
      account.resetPasswordToken,
    );
    if (!isMatch) {
      throw new BadRequestException({
        message: 'Invalid reset token',
        code: 'INVALID_RESET_TOKEN',
      });
    }

    account.password = await bcrypt.hash(dto.password, 10);
    account.resetPasswordToken = null;
    account.resetPasswordExpiresAt = null;
    account.resetPasswordSentAt = null;
    await this.accountRepository.save(account);

    // Đổi mật khẩu xong thu hồi mọi phiên cũ để bảo vệ tài khoản.
    await this.refreshTokenRepository.update(
      { accountId: account.id },
      { isRevoked: true },
    );

    this.logger.log(`Password reset for account ${account.id}`);

    return { status: true, message: 'Password reset successfully' };
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) {
      return { status: true, message: 'Logout successfully' };
    }

    try {
      const tokenRecord = await this.refreshTokenRepository.findOne({
        where: { token: refreshToken },
      });

      if (tokenRecord) {
        await this.refreshTokenRepository.update(tokenRecord.id, {
          isRevoked: true,
        });
      }

      return { status: true, message: 'Logout successfully' };
    } catch (error) {
      this.logger.error(`Logout error: ${error.message}`, error.stack);
      throw new BadRequestException('Logout failed');
    }
  }

  async generateTokens(
    payload: {
      username: string;
      role: AccountRole;
      accountId: string;
    },
    request: Request,
  ) {
    const accessToken = await this.generateAccessToken(
      payload.accountId,
      payload.username,
      payload.role,
    );
    const refreshToken = await this.generateRefreshToken(
      payload.accountId,
      payload.username,
      payload.role,
    );

    await this.refreshTokenRepository.save({
      accountId: payload.accountId,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'] || 'unknown',
    });

    return { accessToken, refreshToken };
  }

  private async generateAccessToken(
    id: string,
    username: string,
    role: AccountRole,
  ): Promise<string> {
    return this.jwtService.sign(
      { id, username, role, type: 'access' },
      {
        expiresIn: '1d',
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      },
    );
  }

  private async generateRefreshToken(
    id: string,
    username: string,
    role: AccountRole,
  ): Promise<string> {
    return this.jwtService.sign(
      { id, username, role, type: 'refresh' },
      {
        expiresIn: '7d',
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      },
    );
  }

  async refreshAccessToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      }) as { id: string; username: string; role: AccountRole; type: string };

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const refreshTokenRecord = await this.refreshTokenRepository.findOne({
        where: {
          token: refreshToken,
          isRevoked: false,
          expiresAt: MoreThan(new Date()),
        },
      });
      if (!refreshTokenRecord) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      const account = await this.accountRepository.findOne({
        where: { id: payload.id },
        select: ['id', 'email', 'role', 'lockedAt'],
      });
      if (!account) {
        throw new UnauthorizedException('Account not found');
      }
      if (account.lockedAt) {
        throw new UnauthorizedException(
          'Account is locked. Please contact an administrator.',
        );
      }

      const user = await this.userRepository.findOne({
        where: { accountId: account.id },
        select: [
          'id',
          'fullName',
          'weight',
          'height',
          'fitnessGoal',
          'fitnessLevel',
        ],
      });

      const hasAiMonitoring = await this.subscriptionRepo.findOne({
        where: { accountId: account.id, isActive: true },
      });

      const newAccessToken = await this.generateAccessToken(
        account.id,
        account.email,
        account.role,
      );

      return {
        status: true,
        message: 'Token refreshed successfully',
        data: {
          accessToken: newAccessToken,
          refreshToken,
          user: {
            id: account.id,
            userId: user?.id,
            fullName: user?.fullName,
            email: account.email,
            role: account.role,
            weight: user?.weight,
            height: user?.height,
            fitnessGoal: user?.fitnessGoal,
            fitnessLevel: user?.fitnessLevel,
            aiMonitoring: Boolean(hasAiMonitoring),
          },
        },
      };
    } catch (error) {
      this.logger.error(`Refresh token error: ${error.message}`, error.stack);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
