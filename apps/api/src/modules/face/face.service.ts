import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { IsNull, LessThan, Repository } from 'typeorm';
import { Account } from '@/entities/account.entity';
import { AiSessionLease } from '@/entities/ai-session-lease.entity';
import { FaceChallenge } from '@/entities/face-challenge.entity';
import { FaceCredential } from '@/entities/face-credential.entity';
import { FaceVerificationLog } from '@/entities/face-verification-log.entity';
import { FaceVerificationToken } from '@/entities/face-verification-token.entity';
import {
  decryptDescriptor,
  encryptDescriptor,
  euclideanDistance,
  randomToken,
  sha256Hex,
} from '@/common/utils/face-crypto';
import { FACE_ACTIONS, EnrollFaceDto, VerifyFaceDto } from './dto/face.dto';

export const FACE_CONSENT_VERSION = '2026-12-face-v1';
export const FACE_MODEL_VERSION = 'face-api-1.7.15-128d';
const DESCRIPTOR_LENGTH = 128;
const CHALLENGE_TTL_MS = 120_000;
const VERIFICATION_TOKEN_TTL_MS = 120_000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 10;

export interface FaceRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function getMatchThreshold(): number {
  const raw = Number(process.env.FACE_MATCH_THRESHOLD);
  if (Number.isFinite(raw) && raw > 0.2 && raw < 1) return raw;
  return 0.55;
}

function assertValidDescriptor(descriptor: number[]): void {
  if (descriptor.length !== DESCRIPTOR_LENGTH) {
    throw new BadRequestException({
      message: 'Face descriptor has invalid length',
      code: 'FACE_DESCRIPTOR_INVALID',
    });
  }
  let normSq = 0;
  for (const value of descriptor) {
    if (!Number.isFinite(value) || Math.abs(value) > 10) {
      throw new BadRequestException({
        message: 'Face descriptor contains invalid values',
        code: 'FACE_DESCRIPTOR_INVALID',
      });
    }
    normSq += value * value;
  }
  if (normSq < 0.05) {
    throw new BadRequestException({
      message: 'Face descriptor is empty',
      code: 'FACE_DESCRIPTOR_INVALID',
    });
  }
}

@Injectable()
export class FaceService {
  private readonly logger = new Logger(FaceService.name);

  constructor(
    @InjectRepository(FaceCredential)
    private readonly credentialRepository: Repository<FaceCredential>,
    @InjectRepository(FaceChallenge)
    private readonly challengeRepository: Repository<FaceChallenge>,
    @InjectRepository(FaceVerificationLog)
    private readonly logRepository: Repository<FaceVerificationLog>,
    @InjectRepository(FaceVerificationToken)
    private readonly tokenRepository: Repository<FaceVerificationToken>,
    @InjectRepository(AiSessionLease)
    private readonly leaseRepository: Repository<AiSessionLease>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async getStatus(userId: string) {
    const credential = await this.credentialRepository.findOne({
      where: { userId },
    });
    const now = new Date();
    const lockedUntil =
      credential?.lockedUntil && credential.lockedUntil > now
        ? credential.lockedUntil
        : null;

    return {
      status: true,
      message: 'Get face verification status successfully',
      data: {
        enrolled: Boolean(credential),
        locked: Boolean(lockedUntil),
        lockedUntil: lockedUntil ? lockedUntil.toISOString() : null,
        lastVerifiedAt: credential?.lastVerifiedAt
          ? credential.lastVerifiedAt.toISOString()
          : null,
        consentAt: credential?.consentAt
          ? credential.consentAt.toISOString()
          : null,
        consentVersion: FACE_CONSENT_VERSION,
        modelVersion: FACE_MODEL_VERSION,
        maxFailedAttempts: MAX_FAILED_ATTEMPTS,
        lockMinutes: LOCK_MINUTES,
      },
    };
  }

  async createChallenge(userId: string) {
    // Vô hiệu hoá các thử thách cũ chưa dùng để tránh tồn đọng.
    await this.challengeRepository.update(
      { userId, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const rawToken = randomToken(24);
    const turnAction =
      Math.random() < 0.5 ? 'turn_left' : 'turn_right';
    const actions = ['blink', turnAction];
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

    const challenge = this.challengeRepository.create({
      userId,
      tokenHash: sha256Hex(rawToken),
      actions: actions.join(','),
      expiresAt,
      usedAt: null,
    });
    const saved = await this.challengeRepository.save(challenge);

    return {
      status: true,
      message: 'Face challenge created',
      data: {
        challengeId: saved.id,
        challengeToken: rawToken,
        actions,
        expiresAt: expiresAt.toISOString(),
      },
    };
  }

  async enroll(userId: string, dto: EnrollFaceDto, meta: FaceRequestMeta = {}) {
    if (!dto.consentAccepted || dto.consentVersion !== FACE_CONSENT_VERSION) {
      throw new BadRequestException({
        message: 'Face biometric consent is required',
        code: 'FACE_CONSENT_REQUIRED',
      });
    }
    assertValidDescriptor(dto.descriptor);

    const existing = await this.credentialRepository.findOne({
      where: { userId },
    });
    if (existing) {
      await this.assertCurrentPassword(userId, dto.currentPassword);
    }

    await this.consumeChallenge(
      userId,
      dto.challengeId,
      dto.challengeToken,
      dto.performedActions,
    );

    const now = new Date();
    const encrypted = encryptDescriptor(dto.descriptor);

    if (existing) {
      existing.descriptorEncrypted = encrypted;
      existing.modelVersion = FACE_MODEL_VERSION;
      existing.consentVersion = FACE_CONSENT_VERSION;
      existing.consentAt = now;
      existing.failedAttempts = 0;
      existing.lockedUntil = null;
      existing.lastVerifiedAt = now;
      await this.credentialRepository.save(existing);
    } else {
      await this.credentialRepository.save(
        this.credentialRepository.create({
          userId,
          descriptorEncrypted: encrypted,
          modelVersion: FACE_MODEL_VERSION,
          consentVersion: FACE_CONSENT_VERSION,
          consentAt: now,
          failedAttempts: 0,
          lockedUntil: null,
          lastVerifiedAt: now,
        }),
      );
    }

    let issued: { token: string; expiresAt: Date } | null = null;
    if (dto.deviceId) {
      issued = await this.issueVerificationToken(userId, dto.deviceId);
    }

    await this.writeLog({
      userId,
      action: existing ? 're_enroll' : 'enroll',
      success: true,
      reason: null,
      matchDistance: null,
      deviceId: dto.deviceId ?? null,
      ipAddress: meta.ipAddress ?? null,
    });

    return {
      status: true,
      message: 'Face enrolled successfully',
      data: {
        enrolled: true,
        consentVersion: FACE_CONSENT_VERSION,
        modelVersion: FACE_MODEL_VERSION,
        verified: Boolean(issued),
        verificationToken: issued?.token ?? null,
        expiresAt: issued?.expiresAt.toISOString() ?? null,
      },
    };
  }

  async verify(userId: string, dto: VerifyFaceDto, meta: FaceRequestMeta = {}) {
    assertValidDescriptor(dto.descriptor);

    const credential = await this.credentialRepository.findOne({
      where: { userId },
    });
    if (!credential) {
      throw new NotFoundException({
        message: 'Face verification is not enrolled',
        code: 'FACE_NOT_ENROLLED',
      });
    }

    const now = new Date();
    if (credential.lockedUntil && credential.lockedUntil > now) {
      throw new HttpException(
        {
          message: 'Face verification is temporarily locked',
          code: 'FACE_LOCKED',
          lockedUntil: credential.lockedUntil.toISOString(),
        },
        HttpStatus.LOCKED,
      );
    }

    await this.consumeChallenge(
      userId,
      dto.challengeId,
      dto.challengeToken,
      dto.performedActions,
    );

    const storedDescriptor = decryptDescriptor(
      credential.descriptorEncrypted,
    );
    const distance = euclideanDistance(dto.descriptor, storedDescriptor);
    const threshold = getMatchThreshold();

    if (distance <= threshold) {
      credential.failedAttempts = 0;
      credential.lockedUntil = null;
      credential.lastVerifiedAt = now;
      await this.credentialRepository.save(credential);

      const issued = await this.issueVerificationToken(
        userId,
        dto.deviceId,
      );

      await this.writeLog({
        userId,
        action: 'verify',
        success: true,
        reason: null,
        matchDistance: Number(distance.toFixed(4)),
        deviceId: dto.deviceId,
        ipAddress: meta.ipAddress ?? null,
      });

      return {
        status: true,
        message: 'Face verification successful',
        data: {
          verified: true,
          verificationToken: issued.token,
          expiresAt: issued.expiresAt.toISOString(),
        },
      };
    }

    const attempts = credential.failedAttempts + 1;
    let lockedUntil: Date | null = null;
    if (attempts >= MAX_FAILED_ATTEMPTS) {
      lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
      credential.failedAttempts = 0;
      credential.lockedUntil = lockedUntil;
    } else {
      credential.failedAttempts = attempts;
    }
    await this.credentialRepository.save(credential);

    await this.writeLog({
      userId,
      action: 'verify',
      success: false,
      reason: lockedUntil ? 'locked' : 'mismatch',
      matchDistance: Number(distance.toFixed(4)),
      deviceId: dto.deviceId,
      ipAddress: meta.ipAddress ?? null,
    });

    if (lockedUntil) {
      throw new HttpException(
        {
          message: 'Too many failed face verification attempts',
          code: 'FACE_LOCKED',
          lockedUntil: lockedUntil.toISOString(),
        },
        HttpStatus.LOCKED,
      );
    }

    throw new BadRequestException({
      message: 'Face does not match the enrolled owner',
      code: 'FACE_MISMATCH',
      remainingAttempts: MAX_FAILED_ATTEMPTS - attempts,
    });
  }

  async deleteCredential(
    userId: string,
    currentPassword: string,
    meta: FaceRequestMeta = {},
  ) {
    const credential = await this.credentialRepository.findOne({
      where: { userId },
    });
    if (!credential) {
      return {
        status: true,
        message: 'No face credential to delete',
        data: { enrolled: false },
      };
    }

    await this.assertCurrentPassword(userId, currentPassword);
    await this.credentialRepository.remove(credential);
    await this.tokenRepository.delete({ userId });
    await this.challengeRepository.update(
      { userId, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    await this.leaseRepository.update(
      { userId, status: 'active' },
      {
        status: 'ended',
        endedAt: new Date(),
        endReason: 'face_deleted',
      },
    );

    await this.writeLog({
      userId,
      action: 'delete',
      success: true,
      reason: null,
      matchDistance: null,
      deviceId: null,
      ipAddress: meta.ipAddress ?? null,
    });

    return {
      status: true,
      message: 'Face credential deleted',
      data: { enrolled: false },
    };
  }

  private async assertCurrentPassword(
    userId: string,
    currentPassword?: string,
  ): Promise<void> {
    if (!currentPassword) {
      throw new BadRequestException({
        message: 'Current password is required to change face data',
        code: 'FACE_PASSWORD_REQUIRED',
      });
    }
    const account = await this.accountRepository.findOne({
      where: { id: userId },
      select: ['id', 'password'],
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    const valid = await bcrypt.compare(currentPassword, account.password);
    if (!valid) {
      throw new BadRequestException({
        message: 'Current password is incorrect',
        code: 'FACE_PASSWORD_INVALID',
      });
    }
  }

  private async consumeChallenge(
    userId: string,
    challengeId: string,
    challengeToken: string,
    performedActions: string[],
  ): Promise<void> {
    const challenge = await this.challengeRepository.findOne({
      where: { id: challengeId, userId },
    });
    if (!challenge || challenge.usedAt) {
      throw new BadRequestException({
        message: 'Face challenge is invalid or already used',
        code: 'FACE_CHALLENGE_INVALID',
      });
    }
    if (challenge.expiresAt <= new Date()) {
      throw new BadRequestException({
        message: 'Face challenge has expired',
        code: 'FACE_CHALLENGE_EXPIRED',
      });
    }
    if (sha256Hex(challengeToken) !== challenge.tokenHash) {
      throw new BadRequestException({
        message: 'Face challenge is invalid',
        code: 'FACE_CHALLENGE_INVALID',
      });
    }

    const required = challenge.actions
      .split(',')
      .filter((action): action is string =>
        (FACE_ACTIONS as readonly string[]).includes(action),
      );
    const performed = new Set(performedActions);
    if (!required.every((action) => performed.has(action))) {
      throw new BadRequestException({
        message: 'Liveness actions were not completed',
        code: 'FACE_LIVENESS_INCOMPLETE',
      });
    }

    const result = await this.challengeRepository.update(
      { id: challenge.id, userId, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!result.affected) {
      throw new BadRequestException({
        message: 'Face challenge is already used',
        code: 'FACE_CHALLENGE_INVALID',
      });
    }
  }

  private async issueVerificationToken(
    userId: string,
    deviceId: string,
  ): Promise<{ token: string; expiresAt: Date }> {
    const rawToken = randomToken(24);
    const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);
    await this.tokenRepository.save(
      this.tokenRepository.create({
        tokenHash: sha256Hex(rawToken),
        userId,
        deviceId,
        expiresAt,
        usedAt: null,
      }),
    );
    return { token: rawToken, expiresAt };
  }

  private async writeLog(entry: Partial<FaceVerificationLog>) {
    try {
      await this.logRepository.save(this.logRepository.create(entry));
    } catch (error) {
      this.logger.warn(
        `Cannot write face verification log: ${(error as Error).message}`,
      );
    }
  }

  /** Xoá token hết hạn (gọi định kỳ khi tạo token mới). */
  async pruneExpiredTokens(): Promise<void> {
    await this.tokenRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    await this.challengeRepository.delete({
      expiresAt: LessThan(new Date()),
    });
  }
}
