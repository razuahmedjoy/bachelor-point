import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

/**
 * Imported after AuthenticationModule: global guards run in module order, so
 * request.user is already set and signed-in users get their own budget.
 * Counts are per instance; switch to Redis storage when running several.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: Number(process.env.THROTTLE_LIMIT ?? 120) }],
      getTracker: (req: { user?: { id: string }; ip?: string }) =>
        req.user ? `user:${req.user.id}` : `ip:${req.ip}`,
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
