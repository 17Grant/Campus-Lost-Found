import { z } from 'zod';

export const listNotificationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

// Omit ids to mark every unread notification as read
export const markReadSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100).optional(),
});