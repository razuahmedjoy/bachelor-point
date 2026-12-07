import { Policy } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';

/** Who may use the admin panel. */
@Policy()
export class AdminPolicy {
  access(user: User | null): boolean {
    return user?.role === 'admin';
  }
}
