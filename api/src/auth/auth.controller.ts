import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService, type TokenPair } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { User } from '../users/user.entity.js';
import {
  credentialsSchema,
  refreshSchema,
  registerSchema,
  type Credentials,
  type RefreshBody,
  type Register,
} from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';

interface AuthResponse extends TokenPair {
  user: User;
}

@ApiTags('auth')
@Public()
@Throttle({ default: { limit: 10, ttl: 60_000 } })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  @Post('register')
  async register(@Body({ schema: registerSchema }) body: Register): Promise<AuthResponse> {
    const user = await this.credentials.register(body);
    const pair = await this.tokens.issue(user.id, { method: 'password' });
    return { ...pair, user };
  }

  @Post('token')
  @HttpCode(200)
  async token(@Body({ schema: credentialsSchema }) body: Credentials): Promise<AuthResponse> {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    const pair = await this.tokens.issue(user.id, { method: 'password' });
    return { ...pair, user };
  }

  @Post('token/refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshSchema }) body: RefreshBody): Promise<TokenPair> {
    // A new pair; an unknown, expired or reused token is a 401 (and a reuse revokes the family).
    return this.tokens.refresh(body.refreshToken);
  }

  @Post('token/revoke')
  @HttpCode(204)
  async revoke(@Body({ schema: refreshSchema }) body: RefreshBody): Promise<void> {
    await this.tokens.revoke(body.refreshToken);
  }
}
