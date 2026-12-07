import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';

/**
 * Verifies `Authorization: Bearer <jwt>` and loads the user on every request,
 * so a banned user or a role change takes effect immediately.
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  protected async validate({ sub }: JwtClaims): Promise<User | null> {
    if (!sub) return null;
    const user = await this.users.findById(sub);
    return user && user.status === 'active' ? user : null;
  }
}
