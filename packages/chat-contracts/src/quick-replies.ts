import { z } from 'zod';

export const chatQuickReplyListSchema = z.strictObject({
  keyword: z.string().trim().max(200).default(''),
  page: z.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});
export const chatQuickReplySaveSchema = z.strictObject({
  id: z.uuid(), body: z.string().trim().min(1).max(4000),
});
export const chatQuickReplyDeleteSchema = z.strictObject({ id: z.uuid() });
export const chatQuickReplyMoveToTopSchema = z.strictObject({ id: z.uuid() });
export type ChatQuickReply = z.infer<typeof chatQuickReplySaveSchema>;
