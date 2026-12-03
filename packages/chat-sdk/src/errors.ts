export class AnonymousChatError extends Error {
  constructor(readonly code: string, readonly status: number) { super(code); this.name = 'AnonymousChatError'; }
}

export class GuestChatError extends Error {
  constructor(readonly code: string, readonly status: number) { super(code); this.name = 'GuestChatError'; }
}
