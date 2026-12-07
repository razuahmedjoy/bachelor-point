import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull, LessThan } from 'typeorm';
import { RefreshTokenEntity, RevokedFamilyEntity } from './refresh-token.entity.js';

/**
 * Refresh tokens in PostgreSQL, so they survive restarts and work across
 * several API instances. Implements the contract documented on
 * RefreshTokenStore (single conditional write in markRefreshTokenUsed, family
 * revocation that also covers tokens saved later).
 */
@Injectable()
export class TypeOrmRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  private get tokens() {
    return this.dataSource.getRepository(RefreshTokenEntity);
  }

  private get revoked() {
    return this.dataSource.getRepository(RevokedFamilyEntity);
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.tokens.findOneBy({ id });
    if (!row) return undefined;
    const record: RefreshTokenRecord = {
      id: row.id,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
    };
    // Optional fields come back absent, never null.
    if (row.usedAt) record.usedAt = row.usedAt;
    if (row.claims) record.claims = row.claims;
    return record;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.tokens.insert({
      id: record.id,
      familyId: record.familyId,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      familyExpiresAt: record.familyExpiresAt,
      usedAt: record.usedAt ?? null,
      claims: (record.claims ?? null) as Record<string, any> | null,
    });
    // Keep the tables bounded: families past their absolute lifetime can never be used again.
    const now = record.createdAt;
    await this.tokens.delete({ familyExpiresAt: LessThan(now) });
    await this.revoked.delete({ familyExpiresAt: LessThan(now) });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result = await this.tokens.update({ id, usedAt: IsNull() }, { usedAt: at });
    return (result.affected ?? 0) === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const sample = await this.tokens.findOne({
      where: { familyId },
      select: { familyExpiresAt: true },
    });
    await this.revoked
      .createQueryBuilder()
      .insert()
      .values({ familyId, revokedAt: new Date(), familyExpiresAt: sample?.familyExpiresAt ?? null })
      .orIgnore()
      .execute();
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.revoked.existsBy({ familyId });
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO auth_revoked_families (family_id, revoked_at, family_expires_at)
       SELECT family_id, now(), max(family_expires_at)
       FROM auth_refresh_tokens WHERE user_id = $1
       GROUP BY family_id
       ON CONFLICT (family_id) DO NOTHING`,
      [userId],
    );
  }
}
