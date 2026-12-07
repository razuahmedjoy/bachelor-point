import type { User } from '../users/user.entity.js';

// Tells @nestjs/authentication the shape of the signed-in user, once for the whole app:
// @CurrentUser(), AuthenticationContext and the providers are typed from it.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}
