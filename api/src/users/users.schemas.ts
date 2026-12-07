import { z } from 'zod';
import { LOCALES } from './user.entity.js';

export const bdPhone = z
  .string()
  .trim()
  .regex(/^(?:\+?88)?01[3-9]\d{8}$/, 'Must be a Bangladeshi mobile number');

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: bdPhone.nullable(),
    preferredLocale: z.enum(LOCALES),
  })
  .partial();
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
