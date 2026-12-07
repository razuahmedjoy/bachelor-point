import { BadRequestException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import type { Register } from './auth.schemas.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(input: Register): Promise<User> {
    // Insert and map the unique violation to 409; a lookup first would race.
    return this.users.create({
      email: input.email,
      name: input.name,
      phone: input.phone ?? null,
      preferredLocale: input.preferredLocale,
      passwordHash: await this.passwordHasher.hash(input.password),
    });
  }

  /** Checks the current password, then stores the new one. */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const found = await this.users.findCredentialsById(userId);
    const valid = await this.passwordHasher.verify(currentPassword, found?.passwordHash);
    if (!valid || !found) throw new BadRequestException('Current password is wrong');
    await this.users.updatePasswordHash(userId, await this.passwordHasher.hash(newPassword));
  }

  /** The user, or null when the email or the password is wrong (same timing either way). */
  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.users.findCredentials(email);
    // With no account, verify() checks a dummy hash, so timing doesn't reveal which emails exist.
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found || found.user.status !== 'active') return null;
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }
}
