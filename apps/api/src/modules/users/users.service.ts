import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { EnrollmentStatus } from '@/common/enums';
import { UploadFolder } from '@/constants/upload.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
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

  async findAll(query: ListUsersQueryDto = {}) {
    try {
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;
      const skip = (page - 1) * limit;

      const applyFilters = (qb: SelectQueryBuilder<UserProfile>) => {
        if (query.search?.trim()) {
          qb.andWhere(
            '(profile.fullName ILIKE :search OR account.email ILIKE :search)',
            { search: `%${query.search.trim()}%` },
          );
        }
        if (query.role) {
          qb.andWhere('account.role = :role', { role: query.role });
        }
        if (query.fitnessGoal) {
          qb.andWhere('profile.fitnessGoal = :fitnessGoal', {
            fitnessGoal: query.fitnessGoal,
          });
        }
        if (query.fitnessLevel) {
          qb.andWhere('profile.fitnessLevel = :fitnessLevel', {
            fitnessLevel: query.fitnessLevel,
          });
        }
        return qb;
      };

      const baseQuery = () =>
        applyFilters(
          this.userRepository
            .createQueryBuilder('profile')
            .innerJoin('profile.account', 'account'),
        );

      const total = await baseQuery().getCount();

      const sessionsSubQuery = (sub: SelectQueryBuilder<any>) =>
        sub
          .select('COUNT(session.id)')
          .from(EnrollmentSession, 'session')
          .innerJoin(
            Enrollment,
            'enrollment',
            'enrollment.id = session.enrollment_id',
          )
          .where('enrollment.account_id = account.id')
          .andWhere('session.completed_at IS NOT NULL');

      const lastActiveSubQuery = (sub: SelectQueryBuilder<any>) =>
        sub
          .select('MAX(session.completed_at)')
          .from(EnrollmentSession, 'session')
          .innerJoin(
            Enrollment,
            'enrollment',
            'enrollment.id = session.enrollment_id',
          )
          .where('enrollment.account_id = account.id');

      const currentProgramSubQuery = (sub: SelectQueryBuilder<any>) =>
        sub
          .select('plan.name')
          .from(WorkoutPlan, 'plan')
          .innerJoin(
            Enrollment,
            'enrollment',
            'enrollment.plan_id = plan.id',
          )
          .where('enrollment.account_id = account.id')
          .andWhere('enrollment.status = :activeStatus')
          .orderBy('enrollment.created_at', 'DESC')
          .limit(1);

      const qb = baseQuery()
        .select('profile.id', 'id')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('profile.avatarUrl', 'avatarUrl')
        .addSelect('profile.height', 'height')
        .addSelect('profile.weight', 'weight')
        .addSelect('profile.dateOfBirth', 'dateOfBirth')
        .addSelect('profile.fitnessGoal', 'fitnessGoal')
        .addSelect('profile.fitnessLevel', 'fitnessLevel')
        .addSelect('profile.createdAt', 'createdAt')
        .addSelect('account.id', 'accountId')
        .addSelect('account.email', 'email')
        .addSelect('account.role', 'role')
        .addSelect((sub) => sessionsSubQuery(sub), 'workoutsSessions')
        .addSelect((sub) => lastActiveSubQuery(sub), 'lastActive')
        .addSelect((sub) => currentProgramSubQuery(sub), 'currentProgram')
        .setParameter('activeStatus', EnrollmentStatus.ACTIVE)
        .groupBy('profile.id')
        .addGroupBy('account.id');

      switch (query.sort) {
        case 'oldest':
          qb.orderBy('profile.createdAt', 'ASC');
          break;
        case 'name':
          qb.orderBy('profile.fullName', 'ASC');
          break;
        case 'sessions':
          qb.orderBy('"workoutsSessions"', 'DESC');
          break;
        case 'lastActive':
          qb.orderBy('"lastActive"', 'DESC', 'NULLS LAST');
          break;
        default:
          qb.orderBy('profile.createdAt', 'DESC');
      }

      const rows = await qb.offset(skip).limit(limit).getRawMany();

      const items = rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        avatarUrl: row.avatarUrl ?? null,
        height: row.height != null ? Number(row.height) : null,
        weight: row.weight != null ? Number(row.weight) : null,
        dateOfBirth: row.dateOfBirth ?? null,
        fitnessGoal: row.fitnessGoal ?? null,
        fitnessLevel: row.fitnessLevel ?? null,
        createdAt: row.createdAt,
        accountId: row.accountId,
        email: row.email,
        role: row.role,
        account: {
          id: row.accountId,
          email: row.email,
          role: row.role,
        },
        workoutsSessions: Number(row.workoutsSessions || 0),
        lastActive: row.lastActive ?? null,
        currentProgram: row.currentProgram ?? null,
      }));

      return {
        status: true,
        message: items.length ? 'Get all users successfully' : 'No users found',
        data: {
          items,
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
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
