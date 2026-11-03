import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { UploadFolder } from '@/constants/upload.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ProfileDto } from './dto/profile.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UserProfile)
    private readonly userRepository: Repository<UserProfile>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll() {
    try {
      const users = await this.userRepository.find({
        relations: { account: true },
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          account: { id: true, email: true, role: true },
        },
      });

      return {
        status: true,
        message: users.length ? 'Get all users successfully' : 'No users found',
        data: users,
      };
    } catch (error) {
      this.logger.error(`Get all users error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get all users');
    }
  }

  async getMe(accountId: string) {
    return this.findProfile({ accountId });
  }

  async getById(profileId: string) {
    return this.findProfile({ id: profileId });
  }

  private async findProfile(where: { id?: string; accountId?: string }) {
    try {
      const user = await this.userRepository.findOne({
        where,
        relations: { account: true },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      return {
        status: true,
        message: 'Get user detail successfully',
        data: user,
      };
    } catch (error) {
      this.logger.error(`Get user detail error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get user detail');
    }
  }

  async createProfile(
    dto: ProfileDto,
    accountId: string,
    file?: Express.Multer.File,
  ) {
    try {
      if (
        !dto.fullName ||
        dto.weight == null ||
        dto.height == null ||
        !dto.dateOfBirth
      ) {
        throw new BadRequestException(
          'fullName, weight, height and dateOfBirth are required',
        );
      }

      const existingAccount = await this.accountRepository.exists({
        where: { id: accountId },
      });
      if (!existingAccount) {
        throw new NotFoundException('Account not found');
      }

      const existingProfile = await this.userRepository.findOne({
        where: { accountId },
      });
      if (existingProfile) {
        throw new ConflictException('Profile already exists');
      }

      const profile = this.userRepository.create({
        ...dto,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        avatarUrl: this.resolveAvatar(file) ?? dto.avatarUrl ?? null,
        accountId,
        createdBy: accountId,
      });

      const saved = await this.userRepository.save(profile);
      return {
        status: true,
        message: 'Create profile successfully',
        data: saved,
      };
    } catch (error) {
      this.logger.error(`Create profile error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot create profile');
    }
  }

  async updateMe(
    dto: ProfileDto,
    accountId: string,
    file?: Express.Multer.File,
  ) {
    try {
      const existingProfile = await this.userRepository.findOne({
        where: { accountId },
      });
      if (!existingProfile) {
        throw new NotFoundException('Profile not found');
      }

      return this.saveProfile(existingProfile, dto, accountId, file);
    } catch (error) {
      this.logger.error(`Update profile error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update profile');
    }
  }

  async updateById(
    profileId: string,
    dto: ProfileDto,
    actorAccountId: string,
    file?: Express.Multer.File,
  ) {
    try {
      const existingProfile = await this.userRepository.findOne({
        where: { id: profileId },
      });
      if (!existingProfile) {
        throw new NotFoundException('Profile not found');
      }

      return this.saveProfile(existingProfile, dto, actorAccountId, file);
    } catch (error) {
      this.logger.error(`Update profile error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update profile');
    }
  }

  private async saveProfile(
    existingProfile: UserProfile,
    dto: ProfileDto,
    actorAccountId: string,
    file?: Express.Multer.File,
  ) {
    const avatarUrl = this.resolveAvatar(file);

    const profile = await this.userRepository.save({
      ...existingProfile,
      ...dto,
      dateOfBirth: dto.dateOfBirth
        ? new Date(dto.dateOfBirth)
        : existingProfile.dateOfBirth,
      avatarUrl: avatarUrl ?? existingProfile.avatarUrl,
      updatedBy: actorAccountId,
    });

    return {
      status: true,
      message: 'Update profile successfully',
      data: profile,
    };
  }

  private resolveAvatar(file?: Express.Multer.File) {
    return file
      ? `/public/uploads/${UploadFolder.USER}/${file.filename}`
      : undefined;
  }

  async changePassword(accountId: string, data: ChangePasswordDto) {
    try {
      const account = await this.accountRepository.findOne({
        where: { id: accountId },
      });
      if (!account) {
        throw new NotFoundException('Account not found');
      }

      const isPasswordValid = await bcrypt.compare(
        data.currentPassword,
        account.password,
      );
      if (!isPasswordValid) {
        throw new BadRequestException('Current password is incorrect');
      }

      account.password = await bcrypt.hash(data.newPassword, 10);
      await this.accountRepository.save(account);

      return {
        status: true,
        message: 'Password changed successfully',
      };
    } catch (error) {
      this.logger.error(`Change password error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot change password');
    }
  }

  async remove(profileId: string) {
    try {
      const profile = await this.userRepository.findOne({
        where: { id: profileId },
      });
      if (!profile) {
        throw new NotFoundException('Profile not found');
      }

      await this.dataSource.transaction(async (manager) => {
        await manager.delete(Enrollment, { accountId: profile.accountId });
        await manager.delete(RefreshToken, { accountId: profile.accountId });
        await manager.delete(UserProfile, { id: profile.id });
        await manager.delete(Account, { id: profile.accountId });
      });

      return { status: true, message: 'Delete user successfully' };
    } catch (error) {
      this.logger.error(`Delete user error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot delete user');
    }
  }
}
