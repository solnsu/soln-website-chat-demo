import { createGuestChatClient, type GuestChatHttpRequest } from '@soln/chat-sdk/guest';

type MiniProgramRequest = {
  url: string;
  method: 'POST';
  header: Record<string, string>;
  data: Parameters<GuestChatHttpRequest>[0]['body'];
  timeout: number;
  success: (result: { statusCode: number; data: unknown }) => void;
  fail: (error: unknown) => void;
};

type MiniProgramGuestChatOptions = Pick<Parameters<typeof createGuestChatClient>[0],
  'runtimeOrigin' | 'systemId' | 'entryId' | 'getAccessToken'> & {
  wx: { request: (options: MiniProgramRequest) => unknown };
};

export function createWeChatGuestChat({ wx, ...options }: MiniProgramGuestChatOptions) {
  const request: GuestChatHttpRequest = ({ url, method, headers, body, timeoutMs }) =>
    new Promise((resolve, reject) => {
      wx.request({
        url,
        method,
        header: headers,
        data: body,
        timeout: timeoutMs,
        success: ({ statusCode, data }) => resolve({ status: statusCode, body: data }),
        fail: reject,
      });
    });

  return createGuestChatClient({ ...options, request });
}
