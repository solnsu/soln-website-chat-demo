import { guestChatSessionSchema } from '@soln/chat-contracts';
import { GuestChatError } from './errors.js';
import { chatOperations, type ResponseSchema } from './operations.js';

export { GuestChatError };
export type { GuestChatSession } from '@soln/chat-contracts';
export type * from './types.js';

export type GuestChatHttpRequest = (input: {
  url: string;
  method: 'POST';
  headers: Record<string, string>;
  body: { input: object };
  timeoutMs: number;
}) => Promise<{ status: number; body: unknown }>;

const fetchRequest: GuestChatHttpRequest = async ({ url, method, headers, body, timeoutMs }) => {
  const response = await fetch(url, { method, headers, credentials: 'omit', cache: 'no-store', redirect: 'error',
    body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  return { status: response.status, body: await response.json().catch(() => null) };
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const originPattern = /^https?:\/\/(?:[a-z0-9.-]+|\[[0-9a-f:]+\])(?::[0-9]{1,5})?$/i;
const localHttpOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i;

export function createGuestChatClient(options: {
  runtimeOrigin: string;
  systemId: string;
  entryId: string;
  getAccessToken: () => string | Promise<string>;
  request?: GuestChatHttpRequest;
  timeoutMs?: number;
}) {
  const { runtimeOrigin, systemId, entryId, getAccessToken } = options;
  if (!originPattern.test(runtimeOrigin) || (!runtimeOrigin.toLowerCase().startsWith('https://') && !localHttpOrigin.test(runtimeOrigin))) {
    throw new Error('CHAT_RUNTIME_ORIGIN_INVALID');
  }
  if (!uuidPattern.test(systemId) || !uuidPattern.test(entryId)) throw new Error('CHAT_GUEST_ENTRY_ID_INVALID');
  const timeoutMs = options.timeoutMs ?? 15000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) throw new Error('CHAT_TIMEOUT_INVALID');
  const transport = options.request ?? fetchRequest;
  const base = `${runtimeOrigin}/api/open-link/user/${systemId}/chat/reception/${entryId}/commands`;

  async function request<T>(operation: string, schema: ResponseSchema<T>, input: object = {}): Promise<T> {
    const token = await getAccessToken();
    if (!/^slua_[A-Za-z0-9_-]{43}$/.test(token)) throw new GuestChatError('OPEN_LINK_USER_TOKEN_INVALID', 401);
    const { status, body } = await transport({ url: `${base}/${operation}`, method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: { input },
      timeoutMs: operation.startsWith('media.') ? Math.max(timeoutMs, 60000) : timeoutMs });
    if (status < 200 || status >= 300) {
      const code = body && typeof body === 'object' && 'code' in body && typeof body.code === 'string' ? body.code : 'CHAT_REQUEST_FAILED';
      throw new GuestChatError(code, status);
    }
    const result = schema.safeParse(body);
    if (!result.success) throw new GuestChatError('CHAT_RESPONSE_INVALID', status);
    return result.data;
  }

  return {
    createSession: () => request('session.create', guestChatSessionSchema),
    getSession: () => request('session.get', guestChatSessionSchema),
    ...chatOperations(request, GuestChatError),
  };
}

export type GuestChatClient = ReturnType<typeof createGuestChatClient>;
