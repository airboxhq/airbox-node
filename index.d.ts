export declare const DEFAULT_BASE_URL: string;
export declare const VERSION: string;

/** A request the API refused, or one that never reached it. */
export interface AirboxError {
  /** The API's own code, such as `outside_window`. */
  code: string;
  message: string;
  /** The HTTP status, 0 when no answer came. */
  status: number;
  /** What to quote to support. */
  requestId: string | null;
  /** The refused message, when the refusal names one. */
  messageId?: string | null;
}

export type Result<T> = { data: T; error: null } | { data: null; error: AirboxError };

export interface SendMessageParams {
  /** A phone in E.164 for WhatsApp, the `from` of the customer's message for Instagram. */
  to: string;
  /** `whatsapp`, `instagram` or `auto`. */
  channel: string;
  /** `text`, `template`, `image`, `video`, `audio` or `voice`. */
  type: string;
  text?: { body: string };
  template?: { name: string; language: string; parameters?: string[] | Record<string, string> };
  image?: { url?: string; mediaId?: string; caption?: string };
  video?: { url?: string; mediaId?: string; caption?: string };
  audio?: { url?: string; mediaId?: string };
  voice?: { url?: string; mediaId?: string };
}

export interface Message {
  id: string;
  status: string;
  channel: string;
  [field: string]: unknown;
}

export interface RequestOptions {
  /** The same key never sends twice. */
  idempotencyKey?: string;
}

export interface SendMediaParams {
  to: string;
  /** A public link to the file. Give this or `mediaId`. */
  url?: string;
  /** The `id` of an uploaded file. Give this or `url`. */
  mediaId?: string;
  caption?: string;
  /** `whatsapp`, `instagram` or `auto`. Defaults to `auto`. */
  channel?: string;
}

export interface SendAudioParams {
  to: string;
  url?: string;
  mediaId?: string;
  channel?: string;
}

export interface SendTextParams {
  to: string;
  body: string;
  /** Defaults to `auto`, the channel the customer last wrote on. */
  channel?: string;
}

export interface SendTemplateParams {
  to: string;
  language: string;
  /** A list for positional placeholders, a map for named ones. */
  parameters?: string[] | Record<string, string>;
  /** Defaults to `whatsapp`. */
  channel?: string;
}

export interface Template {
  name: string;
  language: string;
  category: string;
  parameters: string[];
  body: string;
}

export interface Media {
  id: string;
  channel: string;
  mime_type: string;
  size: number;
  expires_at: string;
}

export interface UploadOptions {
  /** Defaults to `whatsapp`. */
  channel?: string;
  /** Defaults to the file's own name, else `file`. */
  filename?: string;
  /** Defaults to the Blob's type, else `application/octet-stream`. */
  contentType?: string;
}

export interface Consent {
  phone: string;
  contact_id: string;
  channel: string;
  granted: boolean;
  recorded_at: string;
}

/** One reason a WhatsApp number sends with limits or not at all. */
export interface ChannelHealthReason {
  /** The number, the client's WhatsApp account, its business portfolio, or our app at Meta. */
  part: 'number' | 'account' | 'business' | 'app';
  status: 'limited' | 'blocked';
  /** What it is, when Airbox knows it. More codes may come. */
  cause: 'payment_failed' | 'display_name_not_approved' | (string & {}) | null;
}

/** Meta's verdict on a WhatsApp number: whether it can send, and why not. */
export interface ChannelHealth {
  /** Null until Meta is first asked. */
  status: 'available' | 'limited' | 'blocked' | null;
  /** What blocks comes first. Empty when all is well. */
  reasons: ChannelHealthReason[];
  name_status: string | null;
  checked_at: string | null;
}

/** Why a channel is `disconnected`. More codes may come. */
export type ChannelDisconnectReason =
  | 'client_disconnected'
  | 'phone_inactive'
  | 'phone_changed'
  | 'number_reregistered'
  | 'account_deleted'
  | 'disabled'
  | 'access_revoked'
  | 'other'
  | (string & {});

export interface Channel {
  channel: string;
  status: string;
  /** Why the channel was cut, null for any other status than `disconnected`. */
  disconnect_reason: ChannelDisconnectReason | null;
  sends_to: string | null;
  account: { address: string; name: string; url: string } | null;
  quality: string | null;
  limits: {
    new_customers_per_day: number | null;
    new_customers_last_24h: number | null;
    messages_per_second: number | null;
  };
  /** WhatsApp only, null on other channels. */
  health: ChannelHealth | null;
  rules: { free_text_window_hours: number; templates: boolean; receipts: string[] };
  alerts: unknown[];
  whatsapp?: { shared_with_phone_app: boolean };
  instagram?: unknown;
}

export interface InboundParams {
  from: string;
  text: { body: string };
  name?: string;
  type?: string;
  caption?: string;
}

export interface InboundMessage {
  id: string;
  contact_id: string;
  from: string;
  name: string;
  channel: string;
  type: string;
  text: { body: string };
  received_at: string;
  free_text_until: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  instagram_id: string | null;
  /** The channel the customer last wrote on: `whatsapp`, `instagram` or `simulator`. */
  channel: string | null;
  free_text_until: string | null;
  consent: boolean;
  opted_out: boolean;
  last_message_at: string | null;
  created_at: string;
}

export interface ListContactsParams {
  /** A phone in E.164, the `+` is optional. */
  phone?: string;
  /** 1 to 100. */
  limit?: number;
  /** The `id` of the last contact on the previous page. */
  after?: string;
}

export interface ListMessagesParams {
  /** 1 to 100. */
  limit?: number;
  /** The `id` of the last message on the previous page. */
  after?: string;
}

/** One page of a list, with `has_more` true when another page follows. */
export interface Page<T> {
  data: T[];
  has_more: boolean;
}

/** A message the customer sent: the `message.received` webhook's `data`. */
export interface InboundConversationMessage extends InboundMessage {
  direction: 'inbound';
}

/** A message you sent, as `messages.get` answers it. */
export interface OutboundConversationMessage extends Message {
  direction: 'outbound';
  to: string;
  contact_id: string;
  type: string;
  error: unknown;
  sent_by: string | null;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
}

export type ConversationMessage = InboundConversationMessage | OutboundConversationMessage;

/** The workspace a webhook event belongs to. */
export interface WebhookWorkspace {
  id: string;
  name: string;
}

interface WebhookEventOf<Type extends string, Data> {
  type: Type;
  /** When the event happened. The `webhook-timestamp` header is when this try was sent. */
  timestamp: string;
  workspace: WebhookWorkspace;
  data: Data;
}

/** A customer wrote to you. */
export type MessageReceivedEvent = WebhookEventOf<'message.received', InboundMessage>;

/** A message of the workspace changed status. */
export type MessageStatusEvent = WebhookEventOf<'message.status', Message>;

/** A message was refused. */
export type MessageRefusedEvent = WebhookEventOf<'message.refused', Message>;

/** A channel changed, `data` is the channel as `channels.list` answers it. */
export type ChannelUpdatedEvent = WebhookEventOf<'channel.updated', Channel>;

/** Sent when you test the webhook address. Nothing to act on. */
export type WebhookTestEvent = WebhookEventOf<'webhook.test', { message: string }>;

/**
 * An event type this version does not know yet. `data` is as it came. `WebhookEvent` leaves it out so that checking
 * `type` narrows `data`, so read one in a `switch`'s `default` as `event as UnknownWebhookEvent`.
 */
export interface UnknownWebhookEvent {
  type: string & {};
  timestamp: string;
  workspace: WebhookWorkspace;
  data: unknown;
}

/**
 * A verified webhook event. Check or switch on `type` to narrow `data`. A type added after this version still comes
 * back, with `data` as it came: TypeScript sees it only in a `switch`'s `default`, as `UnknownWebhookEvent`.
 */
export type WebhookEvent =
  | MessageReceivedEvent
  | MessageStatusEvent
  | MessageRefusedEvent
  | ChannelUpdatedEvent
  | WebhookTestEvent;

export interface VerifyWebhookOptions {
  /** How many seconds the timestamp may be off your clock. Defaults to 300. */
  tolerance?: number;
}

/** The request headers: a plain object such as Express `req.headers`, a Fetch `Headers` or a Map. */
export type WebhookHeaders = Record<string, string | string[] | undefined> | Headers | Map<string, string>;

/** A webhook that did not verify: a header is missing, the time is stale or no signature matches. Answer 400. */
export declare class WebhookVerificationError extends Error {
  constructor(message: string);
}

/**
 * Checks a webhook's signature and answers the typed event. Pass the raw body exactly as received.
 * It needs no API key. The secret defaults to `AIRBOX_WEBHOOK_SECRET`.
 *
 * @throws {WebhookVerificationError} When the webhook is not genuine or not fresh.
 * @throws {Error} When no valid secret is set.
 */
export declare function verifyWebhook(
  payload: string | Uint8Array | ArrayBuffer,
  headers: WebhookHeaders,
  secret?: string,
  options?: VerifyWebhookOptions,
): Promise<WebhookEvent>;

export declare class Airbox {
  /**
   * @param apiKey A test key sends to the simulator, a live key to your connected channels.
   */
  constructor(apiKey?: string, options?: { baseUrl?: string; fetch?: typeof fetch });

  messages: {
    send(params: SendMessageParams, options?: RequestOptions): Promise<Result<Message>>;
    sendText(params: SendTextParams, options?: RequestOptions): Promise<Result<Message>>;
    sendImage(params: SendMediaParams, options?: RequestOptions): Promise<Result<Message>>;
    sendVideo(params: SendMediaParams, options?: RequestOptions): Promise<Result<Message>>;
    sendAudio(params: SendAudioParams, options?: RequestOptions): Promise<Result<Message>>;
    sendVoice(params: SendAudioParams, options?: RequestOptions): Promise<Result<Message>>;
    get(id: string): Promise<Result<Message>>;
  };

  templates: {
    list(): Promise<Result<Template[]>>;
    send(name: string, params: SendTemplateParams, options?: RequestOptions): Promise<Result<Message>>;
  };

  media: {
    upload(file: Blob | Uint8Array, options?: UploadOptions): Promise<Result<Media>>;
    download(id: string): Promise<Result<Uint8Array>>;
  };

  contacts: {
    list(params?: ListContactsParams): Promise<Result<Page<Contact>>>;
    get(id: string): Promise<Result<Contact>>;
    listMessages(id: string, params?: ListMessagesParams): Promise<Result<Page<ConversationMessage>>>;
    grantConsent(phone: string): Promise<Result<Consent>>;
    withdrawConsent(phone: string): Promise<Result<Consent>>;
  };

  channels: {
    list(): Promise<Result<Channel[]>>;
  };

  test: {
    inbound(params: InboundParams): Promise<Result<InboundMessage>>;
  };

  webhooks: {
    verify(
      payload: string | Uint8Array | ArrayBuffer,
      headers: WebhookHeaders,
      secret?: string,
      options?: VerifyWebhookOptions,
    ): Promise<WebhookEvent>;
  };

  /** Sends one request. A FormData body goes out as multipart, `{ raw: true }` answers bytes. */
  request(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
    options?: { raw?: boolean },
  ): Promise<Result<any>>;
}

export default Airbox;
