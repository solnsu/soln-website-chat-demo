import {
  chatListMessagesInputSchema, chatMarkReadInputSchema, chatSendResultSchema, chatMessagePageSchema,
  chatReadResultSchema, type ChatListMessagesInput,
  chatAnonymousSendInputSchema, chatAnonymousMediaUploadSchema, chatAnonymousMediaSchema, chatAnonymousMediaReadInputSchema,
  chatAnonymousMediaContentSchema, chatAnonymousStickerListInputSchema, chatAnonymousStickerPageSchema,
  type ChatAnonymousSendInput, type ChatAnonymousMediaUpload, type ChatAnonymousMediaReadInput,
  type ChatMarkReadInput, chatAnonymousReactionInputSchema, chatReactionResultSchema } from '@soln/chat-contracts';
import { AnonymousChatError } from './errors.js';

export type ResponseSchema<T> = { safeParse(value: unknown): { success: true; data: T } | { success: false } };
type Request = <T>(operation: string, schema: ResponseSchema<T>, input?: object) => Promise<T>;

export function chatOperations(request: Request, InvalidInputError = AnonymousChatError) {
  function input<T>(schema: ResponseSchema<T>, value: unknown): T {
    const result = schema.safeParse(value);
    if (!result.success) throw new InvalidInputError('CHAT_INPUT_INVALID', 0);
    return result.data;
  }
  return {
    async sendMessage(value: ChatAnonymousSendInput) {
      return request('message.send', chatSendResultSchema, input(chatAnonymousSendInputSchema, value));
    },
    async uploadMedia(value: ChatAnonymousMediaUpload) {
      return request('media.upload', chatAnonymousMediaSchema, input(chatAnonymousMediaUploadSchema, value));
    },
    async readMedia(value: ChatAnonymousMediaReadInput) {
      return request('media.read', chatAnonymousMediaContentSchema, input(chatAnonymousMediaReadInputSchema, value));
    },
    async listStickers(value: { afterId?: string; limit?: number } = {}) {
      return request('sticker.list', chatAnonymousStickerPageSchema, input(chatAnonymousStickerListInputSchema, value));
    },
    async listMessages(value: ChatListMessagesInput = {}) {
      return request('message.list', chatMessagePageSchema, input(chatListMessagesInputSchema, value));
    },
    async reactToMessage(value: { messageId: string; requestId: string; emoji: string }) {
      return request('message.react', chatReactionResultSchema, input(chatAnonymousReactionInputSchema, value));
    },
    async markRead(value: ChatMarkReadInput) {
      return request('conversation.mark-read', chatReadResultSchema, input(chatMarkReadInputSchema, value));
    },
  };
}
