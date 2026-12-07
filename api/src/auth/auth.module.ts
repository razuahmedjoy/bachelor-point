import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { AdminPolicy } from './admin.policy.js';
import { AccountController } from './account.controller.js';
import { AuthController } from './auth.controller.js';
import './auth.types.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { RefreshTokenEntity, RevokedFamilyEntity } from './refresh-token.entity.js';
import { TypeOrmRefreshTokenStore } from './typeorm-refresh-token.store.js';

/**
 * Sign-up, sign-in and token refresh. AuthenticationModule.forRoot() itself is
 * registered in AppModule (it must come before AuthorizationModule).
 */
@Module({
  imports: [UsersModule, TypeOrmModule.forFeature([RefreshTokenEntity, RevokedFamilyEntity])],
  controllers: [AuthController, AccountController],
  providers: [CredentialsService, JwtAuth, TypeOrmRefreshTokenStore, AdminPolicy],
})
export class AuthModule {}
