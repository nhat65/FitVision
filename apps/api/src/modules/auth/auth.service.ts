import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource, MoreThan, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AccountRole } from '@/common/enums';
import { Account } from '@/entities/account.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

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
    private readonly dataSource: DataSource,
  ) {}

  async login(loginDto: LoginDto, request: Request) {
    try {
      const { email, password } = loginDto;
      const account = await this.accountRepository.findOne({
        where: { email },
        select: ['id', 'email', 'password', 'role', 'lockedAt'],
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
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Login failed');
    }
  }

  async register(registerDto: RegisterDto) {
    const { email, password, confirmPassword, role } = registerDto;
    if (password !== confirmPassword) {
      throw new BadRequestException(
        'Password must match confirmation password',
      );
    }

    try {
      return await this.dataSource.transaction(
        async (transactionalEntityManager) => {
          const accountRepo = transactionalEntityManager.getRepository(Account);
          const existingAccount = await accountRepo.exists({
            where: { email },
          });
          if (existingAccount) {
            throw new ConflictException('Username has been used');
          }

          const hashedPassword = await bcrypt.hash(password, 10);
          const newAccount = accountRepo.create({
            email,
            password: hashedPassword,
            role: role ? role : AccountRole.USER,
          });
          await accountRepo.save(newAccount);

          return {
            status: true,
            message: 'Register successfully.',
          };
        },
      );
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
