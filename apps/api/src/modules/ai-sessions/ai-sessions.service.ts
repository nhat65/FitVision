import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AiSessionLease } from '@/entities/ai-session-lease.entity';
import { FaceVerificationToken } from '@/entities/face-verification-token.entity';
import { sha256Hex } from '@/common/utils/face-crypto';
import { BillingService } from '@/modules/billing/billing.service';
import { FaceService } from '@/modules/face/face.service';
import { StartLeaseDto } from './dto/ai-session.dto';

const LEASE_STALE_MS = 45_000;
const HEARTBEAT_INTERVAL_MS = 10_000;

export interface LeaseRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AiSessionsService {
  constructor(
    @InjectRepository(AiSessionLease)
    private readonly leaseRepository: Repository<AiSessionLease>,
    private readonly dataSource: DataSource,
    private readonly billingService: BillingService,
    private readonly faceService: FaceService,
  ) {}

  async start(
    userId: string,
    dto: StartLeaseDto,
    meta: LeaseRequestMeta = {},
  ) {
    const hasSubscription =
      await this.billingService.hasValidSubscription(userId);
    if (!hasSubscription) {
      throw new ForbiddenException({
        message: 'AI subscription is required to start an AI session',
        code: 'AI_SUBSCRIPTION_INVALID',
      });
    }

    void this.faceService.pruneExpiredTokens().catch(() => undefined);

    const tokenHash = sha256Hex(dto.verificationToken);

    return this.dataSource.transaction(async (manager) => {
      const tokenRepo = manager.getRepository(FaceVerificationToken);
      const leaseRepo = manager.getRepository(AiSessionLease);
      const now = new Date();

      const token = await tokenRepo.findOne({
        where: { tokenHash, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!token) {
        throw new BadRequestException({
          message: 'Face verification is required before starting an AI session',
          code: 'FACE_VERIFICATION_REQUIRED',
        });
      }
      if (token.usedAt || token.expiresAt <= now) {
        throw new BadRequestException({
          message: 'Face verification expired. Please verify again',
          code: 'FACE_VERIFICATION_EXPIRED',
        });
      }
      if (token.deviceId !== dto.deviceId) {
        throw new BadRequestException({
          message: 'Face verification was issued for another device',
          code: 'FACE_VERIFICATION_DEVICE_MISMATCH',
        });
      }

      token.usedAt = now;
      await tokenRepo.save(token);

      const staleBefore = new Date(now.getTime() - LEASE_STALE_MS);
      await leaseRepo
        .createQueryBuilder()
        .update(AiSessionLease)
        .set({
          status: 'expired',
          endedAt: now,
          endReason: 'heartbeat_timeout',
        })
        .where('user_id = :userId', { userId })
        .andWhere('status = :active', { active: 'active' })
        .andWhere('last_heartbeat_at < :staleBefore', { staleBefore })
        .execute();

      const activeLeases = await leaseRepo.find({
        where: { userId, status: 'active' },
        lock: { mode: 'pessimistic_write' },
      });

      let replacedLeaseId: string | null = null;
      for (const lease of activeLeases) {
        lease.status = 'replaced';
        lease.endedAt = now;
        lease.endReason = 'replaced';
        await leaseRepo.save(lease);
        replacedLeaseId = lease.id;
      }

      const lease = leaseRepo.create({
        userId,
        deviceId: dto.deviceId,
        deviceLabel: dto.deviceLabel?.trim() || null,
        status: 'active',
        startedAt: now,
        lastHeartbeatAt: now,
        endedAt: null,
        endReason: null,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent?.slice(0, 300) ?? null,
      });
      const saved = await leaseRepo.save(lease);

      return {
        status: true,
        message: 'AI session started',
        data: {
          leaseId: saved.id,
          deviceId: saved.deviceId,
          heartbeatIntervalMs: HEARTBEAT_INTERVAL_MS,
          leaseTimeoutSeconds: LEASE_STALE_MS / 1000,
          replacedPreviousSession: replacedLeaseId !== null,
        },
      };
    });
  }

  async heartbeat(userId: string, leaseId: string, deviceId: string) {
    const lease = await this.leaseRepository.findOne({
      where: { id: leaseId, userId },
    });
    if (!lease) {
      throw new NotFoundException({
        message: 'AI session lease not found',
        code: 'LEASE_NOT_FOUND',
      });
    }
    if (lease.deviceId !== deviceId) {
      throw new ConflictException({
        message: 'This AI session belongs to another device',
        code: 'LEASE_DEVICE_MISMATCH',
      });
    }
    if (lease.status !== 'active') {
      throw new ConflictException({
        message:
          lease.status === 'replaced'
            ? 'Your account started an AI session on another device'
            : 'This AI session is no longer active',
        code: lease.status === 'replaced' ? 'LEASE_REPLACED' : 'LEASE_ENDED',
        leaseStatus: lease.status,
      });
    }

    lease.lastHeartbeatAt = new Date();
    await this.leaseRepository.save(lease);

    return {
      status: true,
      message: 'Heartbeat recorded',
      data: {
        leaseId: lease.id,
        active: true,
        serverTime: lease.lastHeartbeatAt.toISOString(),
      },
    };
  }

  async end(userId: string, leaseId: string, deviceId: string) {
    const lease = await this.leaseRepository.findOne({
      where: { id: leaseId, userId },
    });
    if (!lease) {
      return {
        status: true,
        message: 'AI session lease already cleared',
        data: { leaseId, ended: true },
      };
    }
    if (lease.deviceId !== deviceId) {
      throw new ConflictException({
        message: 'This AI session belongs to another device',
        code: 'LEASE_DEVICE_MISMATCH',
      });
    }
    if (lease.status === 'active') {
      lease.status = 'ended';
      lease.endedAt = new Date();
      lease.endReason = 'client_end';
      await this.leaseRepository.save(lease);
    }

    return {
      status: true,
      message: 'AI session ended',
      data: { leaseId, ended: true },
    };
  }
}
