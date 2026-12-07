import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import type { ListingEntity } from './listing.entity.js';

@Policy()
export class ListingPolicy implements PolicyBefore<User> {
  before(user: User | null) {
    if (user?.role === 'admin') return true;
  }

  create(user: User | null): boolean {
    return !!user && user.status === 'active';
  }

  edit(user: User, listing: ListingEntity): boolean {
    return listing.ownerId === user.id;
  }

  /** Pending, rejected or expired listings are visible to their owner (and admins) only. */
  view(user: User | null, listing: ListingEntity): boolean {
    return listing.status === 'active' || listing.status === 'rented' || listing.ownerId === user?.id;
  }
}
