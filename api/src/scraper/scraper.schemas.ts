import { z } from 'zod';

export const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  adapter: z.string().trim().min(1).max(40),
  baseUrl: z.url(),
  config: z.record(z.string(), z.any()).default({}),
  enabled: z.boolean().default(false),
  autoPublish: z.boolean().default(false),
});
export type CreateSource = z.infer<typeof createSourceSchema>;

export const updateSourceSchema = createSourceSchema.partial();
export type UpdateSource = z.infer<typeof updateSourceSchema>;

/**
 * An admin pastes the text of an ad found elsewhere (a Facebook group post,
 * a WhatsApp message, a poster). It's parsed like a scraped ad and queued for review.
 */
export const importTextSchema = z.object({
  text: z.string().trim().min(20).max(5000),
  sourceUrl: z.url().optional(),
  postedAt: z.iso.datetime().optional(),
});
export type ImportText = z.infer<typeof importTextSchema>;
