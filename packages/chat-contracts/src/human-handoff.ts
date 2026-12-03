import { z } from 'zod';

export const chatHumanHandoffRequestSchema = z.strictObject({
  conversationId: z.uuid(),
  requestId: z.uuid().describe('A unique idempotency key for this request.'),
  reason: z.string().trim().min(1).max(500).describe('Why a human is needed. Visible only to internal reception staff.'),
  summary: z.string().trim().min(1).max(2000).describe('A concise context summary for the receiving human. Do not include credentials.'),
});
export const chatHumanHandoffAcceptSchema = z.strictObject({ conversationId: z.uuid(), requestId: z.uuid() });
export type ChatHumanHandoff = {
  id: string; recipientMemberId: string; reason: string; summary: string; requestedAt: string;
};
