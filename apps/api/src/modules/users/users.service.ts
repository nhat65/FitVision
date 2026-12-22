import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository, SelectQueryBuilder } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { AccountRole, EnrollmentStatus } from '@/common/enums';
import { getPlanTotals } from '@/common/utils/plan-totals';
import { UploadFolder } from '@/constants/upload.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { ProfileDto } from './dto/profile.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { LockAccountDto } from './dto/lock-account.dto';
import { AdminResetPasswordDto } from './dto/admin-reset-password.dto';

const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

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
    @InjectRepository(EnrollmentSession)
    private readonly sessionRepository: Repository<EnrollmentSession>,
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: ListUsersQueryDto = {}) {
    try {
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;
      const skip = (page - 1) * limit;

      const applyFilters = (qb: SelectQueryBuilder<Account>) => {
        if (query.search?.trim()) {
          qb.andWhere(
            '(profile.fullName ILIKE :search OR account.email ILIKE :search)',
            { search: `%${query.search.trim()}%` },
          );
        }
        if (query.role) {
          qb.andWhere('account.role = :role', { role: query.role });
        }
        if (query.status === 'locked') {
          qb.andWhere('account.lockedAt IS NOT NULL');
        }
        if (query.status === 'active') {
          qb.andWhere('account.lockedAt IS NULL');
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
          this.accountRepository
            .createQueryBuilder('account')
            .leftJoin('account.profile', 'profile'),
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
        .select('account.id', 'accountId')
        .addSelect('profile.id', 'id')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('profile.avatarUrl', 'avatarUrl')
        .addSelect('profile.height', 'height')
        .addSelect('profile.weight', 'weight')
        .addSelect('profile.dateOfBirth', 'dateOfBirth')
        .addSelect('profile.fitnessGoal', 'fitnessGoal')
        .addSelect('profile.fitnessLevel', 'fitnessLevel')
        .addSelect('profile.createdAt', 'profileCreatedAt')
        .addSelect('account.email', 'email')
        .addSelect('account.role', 'role')
        .addSelect('account.lockedAt', 'lockedAt')
        .addSelect('account.lockedReason', 'lockedReason')
        .addSelect('account.createdAt', 'createdAt')
        .addSelect((sub) => sessionsSubQuery(sub), 'workoutsSessions')
        .addSelect((sub) => lastActiveSubQuery(sub), 'lastActive')
        .addSelect((sub) => currentProgramSubQuery(sub), 'currentProgram')
        .setParameter('activeStatus', EnrollmentStatus.ACTIVE)
        .groupBy('account.id')
        .addGroupBy('profile.id');

      switch (query.sort) {
        case 'oldest':
          qb.orderBy('COALESCE(profile.createdAt, account.createdAt)', 'ASC');
          break;
        case 'name':
          qb.orderBy('COALESCE(profile.fullName, account.email)', 'ASC');
          break;
        case 'sessions':
          qb.orderBy('"workoutsSessions"', 'DESC');
          break;
        case 'lastActive':
          qb.orderBy('"lastActive"', 'DESC', 'NULLS LAST');
          break;
        default:
          qb.orderBy('COALESCE(profile.createdAt, account.createdAt)', 'DESC');
      }

      const rows = await qb.offset(skip).limit(limit).getRawMany();

      const since30d = new Date();
      since30d.setDate(since30d.getDate() - 30);

      const [globalTotal, admins, locked, activeRow, newRow] =
        await Promise.all([
          this.accountRepository.count(),
          this.accountRepository.count({ where: { role: AccountRole.ADMIN } }),
          this.accountRepository
            .createQueryBuilder('account')
            .where('account.lockedAt IS NOT NULL')
            .getCount(),
          this.enrollmentRepository
            .createQueryBuilder('enrollment')
            .innerJoin('enrollment.sessions', 'session')
            .select('COUNT(DISTINCT enrollment.accountId)', 'count')
            .where('session.completedAt >= :since', { since: since30d })
            .getRawOne<{ count: string }>(),
          this.accountRepository
            .createQueryBuilder('account')
            .where('account.createdAt >= :since', { since: since30d })
            .getCount(),
        ]);

      const items = rows.map((row) => ({
        id: row.id,
        accountId: row.accountId,
        fullName: row.fullName ?? null,
        avatarUrl: row.avatarUrl ?? null,
        height: row.height != null ? Number(row.height) : null,
        weight: row.weight != null ? Number(row.weight) : null,
        dateOfBirth: row.dateOfBirth ?? null,
        fitnessGoal: row.fitnessGoal ?? null,
        fitnessLevel: row.fitnessLevel ?? null,
        createdAt: row.profileCreatedAt ?? row.createdAt,
        email: row.email,
        role: row.role,
        lockedAt: row.lockedAt ?? null,
        lockedReason: row.lockedReason ?? null,
        account: {
          id: row.accountId,
          email: row.email,
          role: row.role,
          lockedAt: row.lockedAt ?? null,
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
          stats: {
            total: globalTotal,
            admins,
            locked,
            active30d: Number(activeRow?.count || 0),
            new30d: newRow,
          },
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

  /**
   * Chi tiết hoạt động của một tài khoản (dành cho admin):
   * - Các chương trình user đã/đang tham gia kèm tiến độ từng chương trình.
   * - Dòng hoạt động gần đây: buổi tập hoàn thành + đăng ký chương trình.
   */
  async getActivity(accountId: string) {
    try {
      const account = await this.accountRepository.findOne({
        where: { id: accountId },
        relations: { profile: true },
      });
      if (!account) {
        throw new NotFoundException('Account not found');
      }

      const enrollments = await this.enrollmentRepository.find({
        where: { accountId },
        relations: { plan: { planExercises: true }, sessions: true },
        order: { createdAt: 'DESC' },
      });

      const statusOrder: Record<string, number> = {
        [EnrollmentStatus.ACTIVE]: 0,
        [EnrollmentStatus.PAUSED]: 1,
        [EnrollmentStatus.COMPLETED]: 2,
        [EnrollmentStatus.DROPPED]: 3,
      };

      const enrollmentItems = enrollments
        .map((enrollment) => {
          const plan = enrollment.plan;
          const totals = plan
            ? getPlanTotals(plan)
            : { totalSessions: 0, weeks: 1 };
          const sessions = (enrollment.sessions ?? []).filter(
            (session) => session.completedAt != null,
          );
          const completedSessions = sessions.length;
          const lastSessionAt = sessions.reduce<Date | null>(
            (latest, session) => {
              const value = session.completedAt
                ? new Date(session.completedAt)
                : null;
              if (!value) return latest;
              if (!latest || value.getTime() > latest.getTime()) return value;
              return latest;
            },
            null,
          );
          const progressPercent =
            totals.totalSessions > 0
              ? Math.min(
                  Math.round((completedSessions / totals.totalSessions) * 100),
                  100,
                )
              : 0;

          return {
            id: enrollment.id,
            planId: enrollment.planId,
            planName: plan?.name ?? null,
            planImageUrl: plan?.imageUrl ?? null,
            difficulty: plan?.difficulty ?? null,
            isPremium: plan?.isPremium ?? false,
            status: enrollment.status,
            startDate: enrollment.startDate,
            currentWeek: enrollment.currentWeek,
            totalWeeks: totals.weeks,
            completedAt: enrollment.completedAt,
            enrolledAt: enrollment.createdAt,
            completedSessions,
            totalSessions: totals.totalSessions,
            progressPercent,
            lastSessionAt,
          };
        })
        .sort((a, b) => {
          const byStatus =
            (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99);
          if (byStatus !== 0) return byStatus;
          return (
            new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime()
          );
        });

      const [sessionRows, enrollmentRows] = await Promise.all([
        this.sessionRepository
          .createQueryBuilder('session')
          .innerJoin('session.enrollment', 'enrollment')
          .innerJoin('enrollment.plan', 'plan')
          .select('session.id', 'id')
          .addSelect('session.completedAt', 'timestamp')
          .addSelect('session.dayNumber', 'dayNumber')
          .addSelect('session.weekNumber', 'weekNumber')
          .addSelect('session.totalCalories', 'totalCalories')
          .addSelect('session.totalTimeSeconds', 'totalTimeSeconds')
          .addSelect('plan.id', 'planId')
          .addSelect('plan.name', 'planName')
          .where('enrollment.accountId = :accountId', { accountId })
          .andWhere('session.completedAt IS NOT NULL')
          .orderBy('session.completedAt', 'DESC')
          .limit(20)
          .getRawMany<{
            id: string;
            timestamp: Date;
            dayNumber: number;
            weekNumber: number;
            totalCalories: number;
            totalTimeSeconds: number;
            planId: string;
            planName: string;
          }>(),
        this.enrollmentRepository
          .createQueryBuilder('enrollment')
          .innerJoin('enrollment.plan', 'plan')
          .select('enrollment.id', 'id')
          .addSelect('enrollment.createdAt', 'timestamp')
          .addSelect('enrollment.status', 'status')
          .addSelect('plan.id', 'planId')
          .addSelect('plan.name', 'planName')
          .where('enrollment.accountId = :accountId', { accountId })
          .orderBy('enrollment.createdAt', 'DESC')
          .limit(20)
          .getRawMany<{
            id: string;
            timestamp: Date;
            status: string;
            planId: string;
            planName: string;
          }>(),
      ]);

      const recentActivities = [
        ...sessionRows.map((row) => ({
          id: `session-${row.id}`,
          type: 'session' as const,
          timestamp: row.timestamp,
          planId: row.planId,
          planName: row.planName,
          dayNumber: Number(row.dayNumber),
          weekNumber: Number(row.weekNumber),
          totalCalories: Number(row.totalCalories || 0),
          totalTimeSeconds: Number(row.totalTimeSeconds || 0),
        })),
        ...enrollmentRows.map((row) => ({
          id: `enrollment-${row.id}`,
          type: 'enrollment' as const,
          timestamp: row.timestamp,
          planId: row.planId,
          planName: row.planName,
          status: row.status,
        })),
      ]
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        )
        .slice(0, 20);

      return {
        status: true,
        message: 'Get user activity successfully',
        data: {
          accountId: account.id,
          fullName: account.profile?.fullName ?? null,
          email: account.email,
          enrollments: enrollmentItems,
          recentActivities,
        },
      };
    } catch (error) {
      this.logger.error(`Get user activity error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get user activity');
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

  /* ------------------------- Quản trị tài khoản -------------------------- */

  async updateRole(accountId: string, dto: UpdateRoleDto, actorId: string) {
    try {
      if (accountId === actorId) {
        throw new BadRequestException(
          'You cannot change the role of your own account',
        );
      }

      const account = await this.accountRepository.findOne({
        where: { id: accountId },
      });
      if (!account) {
        throw new NotFoundException('Account not found');
      }

      if (account.role === dto.role) {
        return {
          status: true,
          message: 'Role unchanged',
          data: { id: account.id, role: account.role },
        };
      }

      if (account.role === AccountRole.ADMIN) {
        const adminCount = await this.accountRepository.count({
          where: { role: AccountRole.ADMIN },
        });
        if (adminCount <= 1) {
          throw new BadRequestException(
            'Cannot demote the last remaining administrator',
          );
        }
      }

      account.role = dto.role;
      await this.accountRepository.save(account);
      // Vai trò nằm trong token → buộc đăng nhập lại.
      await this.refreshTokenRepository.delete({ accountId });

      return {
        status: true,
        message: 'Role updated successfully',
        data: { id: account.id, role: account.role },
      };
    } catch (error) {
      this.logger.error(`Update role error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update role');
    }
  }

  async setLocked(accountId: string, dto: LockAccountDto, actorId: string) {
    try {
      if (accountId === actorId && dto.locked) {
        throw new BadRequestException('You cannot lock your own account');
      }

      const account = await this.accountRepository.findOne({
        where: { id: accountId },
      });
      if (!account) {
        throw new NotFoundException('Account not found');
      }

      if (dto.locked && account.role === AccountRole.ADMIN) {
        const activeAdmins = await this.accountRepository.count({
          where: { role: AccountRole.ADMIN, lockedAt: IsNull() },
        });
        if (activeAdmins <= 1) {
          throw new BadRequestException(
            'Cannot lock the last active administrator',
          );
        }
      }

      account.lockedAt = dto.locked ? new Date() : null;
      account.lockedReason = dto.locked
        ? dto.reason?.trim() || null
        : null;
      await this.accountRepository.save(account);

      if (dto.locked) {
        await this.refreshTokenRepository.delete({ accountId });
      }

      return {
        status: true,
        message: dto.locked
          ? 'Account locked successfully'
          : 'Account unlocked successfully',
        data: {
          id: account.id,
          lockedAt: account.lockedAt,
          lockedReason: account.lockedReason,
        },
      };
    } catch (error) {
      this.logger.error(`Lock account error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update account status');
    }
  }

  async adminResetPassword(accountId: string, dto: AdminResetPasswordDto) {
    try {
      const account = await this.accountRepository.findOne({
        where: { id: accountId },
      });
      if (!account) {
        throw new NotFoundException('Account not found');
      }

      let tempPassword: string | null = null;
      let password = dto.password?.trim();

      if (password && password.length < 6) {
        throw new BadRequestException(
          'Password must be at least 6 characters',
        );
      }
      if (!password) {
        tempPassword = this.generatePassword();
        password = tempPassword;
      }

      account.password = await bcrypt.hash(password, 10);
      await this.accountRepository.save(account);
      await this.refreshTokenRepository.delete({ accountId });

      return {
        status: true,
        message: 'Password reset successfully',
        data: { email: account.email, tempPassword },
      };
    } catch (error) {
      this.logger.error(
        `Admin reset password error: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot reset password');
    }
  }

  private generatePassword(length = 10) {
    let result = '';
    for (let index = 0; index < length; index += 1) {
      result += PASSWORD_ALPHABET.charAt(
        Math.floor(Math.random() * PASSWORD_ALPHABET.length),
      );
    }
    return result;
  }

  async remove(id: string) {
    try {
      // Hỗ trợ cả profile id (FE cũ) và account id.
      const profileById = await this.userRepository.findOne({
        where: { id },
      });
      const accountId = profileById?.accountId ?? id;

      const account = await this.accountRepository.findOne({
        where: { id: accountId },
      });
      if (!account) {
        throw new NotFoundException('User not found');
      }

      if (account.role === AccountRole.ADMIN) {
        const adminCount = await this.accountRepository.count({
          where: { role: AccountRole.ADMIN },
        });
        if (adminCount <= 1) {
          throw new BadRequestException(
            'Cannot delete the last remaining administrator',
          );
        }
      }

      await this.dataSource.transaction(async (manager) => {
        await manager.delete(Enrollment, { accountId });
        await manager.delete(RefreshToken, { accountId });
        await manager.delete(UserProfile, { accountId });
        await manager.delete(Account, { id: accountId });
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
