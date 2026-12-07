import { Body, Controller, Get, NotFoundException, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { User } from './user.entity.js';
import { UsersRepository } from './users.repository.js';
import { updateProfileSchema, type UpdateProfile } from './users.schemas.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersRepository) {}

  @Get()
  @Can.Anyone()
  me(@CurrentUser() user: User): User {
    return user;
  }

  @Patch()
  @Can.Anyone()
  async update(
    @CurrentUser('id') userId: string,
    @Body({ schema: updateProfileSchema }) body: UpdateProfile,
  ): Promise<User> {
    const user = await this.users.updateProfile(userId, body);
    if (!user) throw new NotFoundException();
    return user;
  }
}
