import { z } from 'zod';
import { LOCALES } from '../users/user.entity.js';
import { bdPhone } from '../users/users.schemas.js';

export const credentialsSchema = z.object({
  email: z.email().trim().max(254),
  password: z.string().min(1).max(200),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const registerSchema = z.object({
  email: z.email().trim().max(254),
  password: z.string().min(8, 'At least 8 characters').max(200),
  name: z.string().trim().min(2).max(100),
  phone: bdPhone.optional(),
  preferredLocale: z.enum(LOCALES).default('bn'),
});
export type Register = z.infer<typeof registerSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(10).max(500) });
export type RefreshBody = z.infer<typeof refreshSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, 'At least 8 characters').max(200),
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;
