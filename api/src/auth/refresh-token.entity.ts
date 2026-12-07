import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Rotating refresh tokens, stored by SHA-256 (never the token itself). */
@Entity({ name: 'auth_refresh_tokens' })
export class RefreshTokenEntity {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  id: string;

  @Index()
  @Column({ name: 'family_id', type: 'varchar', length: 128 })
  familyId: string;

  @Index()
  @Column({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'family_expires_at', type: 'timestamptz' })
  familyExpiresAt: Date;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  claims: Record<string, any> | null;
}

@Entity({ name: 'auth_revoked_families' })
export class RevokedFamilyEntity {
  @PrimaryColumn({ name: 'family_id', type: 'varchar', length: 128 })
  familyId: string;

  @Column({ name: 'revoked_at', type: 'timestamptz' })
  revokedAt: Date;

  /** Kept so the row can be dropped once the family could no longer be used anyway. */
  @Column({ name: 'family_expires_at', type: 'timestamptz', nullable: true })
  familyExpiresAt: Date | null;
}
