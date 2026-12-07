import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../common/schemas.js';
import { toUser, UserEntity, type Locale, type User, type UserRole, type UserStatus } from './user.entity.js';

export interface NewUser {
  email: string;
  passwordHash: string;
  name: string;
  phone?: string | null;
  role?: UserRole;
  preferredLocale?: Locale;
}

/** All user queries. The password hash never leaves this class except through findCredentials(). */
@Injectable()
export class UsersRepository {
  constructor(@InjectRepository(UserEntity) private readonly users: Repository<UserEntity>) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.users.findOneBy({ id });
    return row ? toUser(row) : null;
  }

  async findCredentials(email: string): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.toLowerCase() })
      .getOne();
    return row ? { user: toUser(row), passwordHash: row.passwordHash } : null;
  }

  async findCredentialsById(id: string): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    return row ? { user: toUser(row), passwordHash: row.passwordHash } : null;
  }

  async create(input: NewUser): Promise<User> {
    try {
      const row = await this.users.save(
        this.users.create({ ...input, email: input.email.toLowerCase() }),
      );
      return toUser(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Email already registered');
      throw error;
    }
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.users.update({ id }, { passwordHash });
  }

  async updateProfile(
    id: string,
    changes: Partial<Pick<User, 'name' | 'phone' | 'preferredLocale'>>,
  ): Promise<User | null> {
    const result = await this.users.update({ id }, changes);
    return result.affected ? this.findById(id) : null;
  }

  async updateAdminFields(
    id: string,
    changes: Partial<{ role: UserRole; status: UserStatus }>,
  ): Promise<User | null> {
    const result = await this.users.update({ id }, changes);
    return result.affected ? this.findById(id) : null;
  }

  async search(query: string | undefined, skip: number, take: number): Promise<{ items: User[]; total: number }> {
    const qb = this.users
      .createQueryBuilder('u')
      .orderBy('u.createdAt', 'DESC')
      .addOrderBy('u.id', 'DESC')
      .skip(skip)
      .take(take);
    if (query) {
      qb.where('u.email ILIKE :q OR u.name ILIKE :q OR u.phone ILIKE :q', {
        q: `%${query.replace(/[%_\\]/g, '\\$&')}%`,
      });
    }
    const [rows, total] = await qb.getManyAndCount();
    return { items: rows.map(toUser), total };
  }

  count(): Promise<number> {
    return this.users.count();
  }
}
