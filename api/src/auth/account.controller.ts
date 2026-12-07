import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, TokenService, type TokenPair } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { changePasswordSchema, type ChangePassword } from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class AccountController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Changes the password and signs out every other device (all refresh tokens
   * revoked). Returns a fresh token pair so this session continues.
   */
  @Post('password')
  @HttpCode(200)
  @Can.Anyone()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body({ schema: changePasswordSchema }) body: ChangePassword,
  ): Promise<TokenPair> {
    await this.credentials.changePassword(userId, body.currentPassword, body.newPassword);
    await this.tokens.revokeAll(userId);
    return this.tokens.issue(userId, { method: 'password' });
  }
}
