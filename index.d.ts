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
  /** A phone in E.164 or a WhatsApp `user_id` for WhatsApp, the `from` of the customer's message for Instagram. */
  to: string;
  /** `whatsapp`, `instagram` or `auto`. */
  channel: string;
  /** `text`, `template`, `image`, `video`, `audio`, `voice`, `document`, `buttons`, `list` or `location`. */
  type: string;
  text?: { body: string };
  template?: { name: string; language: string; parameters?: string[] | Record<string, string> };
  image?: { url?: string; mediaId?: string; caption?: string };
  video?: { url?: string; mediaId?: string; caption?: string };
  audio?: { url?: string; mediaId?: string };
  voice?: { url?: string; mediaId?: string };
  document?: { url?: string; mediaId?: string; filename?: string; caption?: string };
  buttons?: ButtonsContent;
  list?: ListContent;
  location?: LocationContent;
}

/** A reply button: the `id` you get back on a tap, and the `title` on the button, up to 20 characters. */
export interface ButtonOption {
  id: string;
  title: string;
}

export interface ButtonsContent {
  /** Up to 60 characters. Instagram joins it to the text. */
  header?: string;
  body: string;
  footer?: string;
  /** 1 to 3 buttons, ids and titles all different. */
  options: ButtonOption[];
}

/** A row of a list: the `id` you get back on a choice, a `title` up to 24 characters and a `description` up to 72. */
export interface ListRow {
  id: string;
  title: string;
  description?: string;
}

export interface ListSection {
  title: string;
  rows: ListRow[];
}

export interface ListContent {
  header?: string;
  body: string;
  footer?: string;
  /** The button that opens the list, up to 20 characters. */
  button: string;
  /** Up to 10 rows in all, no two ids alike. */
  sections: ListSection[];
}

export interface LocationContent {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

export interface Message {
  id: string;
  status: string;
  channel: string;
  /** The customer's WhatsApp user ID from Meta, null on other channels and when Meta sent none. */
  user_id: string | null;
  /** The customer's username without the @, null when they have none. */
  username: string | null;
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

export interface SendDocumentParams extends SendMediaParams {
  /** The name the customer sees. An uploaded file keeps its own when this is left out. */
  filename?: string;
}

export interface SendButtonsParams extends ButtonsContent {
  to: string;
  channel?: string;
}

export interface SendListParams extends ListContent {
  to: string;
  channel?: string;
}

export interface SendLocationParams extends LocationContent {
  to: string;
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
  cause: 'payment_failed' | 'display_name_not_approved' | 'business_not_verified' | (string & {}) | null;
}

/** A WhatsApp number's free replies for the month, as Meta counted them. */
export interface ChannelFreeReplies {
  /** The replies the number has sent this month, as Meta counted them at `as_of`. */
  used: number;
  /** The replies a month Meta lets through free for each number. */
  limit: number;
  /** The month counted, `YYYY-MM`. */
  month: string;
  /** The day the free replies run out at the pace of the last 7 full days, `YYYY-MM-DD`. Null when they last the month, are gone already or there is no pace to go by. */
  runs_out_on: string | null;
  /** When Meta's figures were last fetched. Replies since then are not counted. */
  as_of: string | null;
}

/** Meta's verdict on a WhatsApp number: whether it can send, and why not. */
export interface ChannelHealth {
  /** Null until Meta is first asked. */
  status: 'available' | 'limited' | 'blocked' | null;
  /** What blocks comes first. Empty when all is well. */
  reasons: ChannelHealthReason[];
  name_status: string | null;
  checked_at: string | null;
  /** The month's free replies. Null until Meta has sent the month's figures. */
  free_replies?: ChannelFreeReplies | null;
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
  /** `types` are the values of `type` the channel takes. Another gets `type_unsupported`. */
  rules: { free_text_window_hours: number | null; templates: boolean; types: string[]; receipts: string[] };
  alerts: unknown[];
  whatsapp?: { shared_with_phone_app: boolean };
  instagram?: unknown;
}

/** The categories Meta takes for a new number's business. */
export type ConnectLinkPhoneCategory =
  | 'APPAREL'
  | 'AUTO'
  | 'BEAUTY'
  | 'EDU'
  | 'ENTERTAIN'
  | 'EVENT_PLAN'
  | 'FINANCE'
  | 'GOVT'
  | 'GROCERY'
  | 'HEALTH'
  | 'HOTEL'
  | 'NONPROFIT'
  | 'OTHER'
  | 'PROF_SERVICES'
  | 'RESTAURANT'
  | 'RETAIL'
  | 'TRAVEL';

export type ConnectLinkCountry =
  | 'KZ'
  | 'RU'
  | 'UZ'
  | 'KG'
  | 'TJ'
  | 'TM'
  | 'AZ'
  | 'AM'
  | 'GE'
  | 'BY'
  | 'UA'
  | 'MD'
  | 'TR'
  | 'AE'
  | 'DE'
  | 'GB'
  | 'US'
  | 'auto';

/** The body of a connect link. Meta takes `phone.displayName`, `phone.category` and `phone.description` together. */
export interface CreateConnectLinkParams {
  /** The language of the link's page. The workspace owner's language when left out. */
  language?: 'ru' | 'en';
  phone?: {
    /** The new number's name in WhatsApp, up to 75 characters. */
    displayName?: string | null;
    category?: ConnectLinkPhoneCategory;
    /** What the business does, up to 512 characters. */
    description?: string | null;
  };
  business?: {
    /** The id of the client's business portfolio at Meta, 6 to 20 digits. With it, the other `business` fields are left out. */
    id?: string;
    /** Up to 75 characters. Needed with `email` and `website`, unless `id` is given. */
    name?: string | null;
    email?: string | null;
    website?: string | null;
    /** A listed code, or `auto` to take it from `business.phone`. `KZ` when neither is given. */
    country?: ConnectLinkCountry;
    /** In E.164, up to 32 characters. */
    phone?: string | null;
  };
}

export interface ConnectLink {
  /** The address to send the client. It works until `expires_at`. */
  url: string;
  /** When the link stops working, 7 days after it was made. */
  expires_at: string;
  /** The channels the client connected through the link. Empty until one connects. */
  connected_channels: Array<'whatsapp' | 'instagram'>;
  created_at: string;
}

/** One step to going live. */
export interface GoLiveStep {
  step: 'claim' | 'webhook' | 'live_key' | 'channel' | 'first_message' | 'payment';
  /** Who takes the step: `agent` at `endpoint`, `person` at `url`. */
  by: 'agent' | 'person';
  done: boolean;
  title: string;
  description: string;
  /** A person's step only. */
  page?: string;
  /** A person's step only. */
  url?: string | null;
  /** An agent's step only. */
  endpoint?: string | null;
}

/** The workspace a key works in, from `workspace.get()`. */
export interface CurrentWorkspace {
  workspace: { id: string; name: string };
  /** When the workspace goes unless a person claims it. Null once claimed and for any other workspace. */
  claim_by: string | null;
  live: boolean;
  to_go_live: GoLiveStep[];
}

export interface WorkspaceState {
  id: string;
  name: string;
  live: boolean;
  to_go_live: GoLiveStep[];
}

export interface WorkspaceDetail extends WorkspaceState {
  channels: Channel[];
}

export interface NewWorkspaceKey {
  id: string;
  name: string;
  mode: 'live' | 'test';
  /** The key itself, shown this once. */
  key: string;
  created_at: string;
}

export interface CreatedWorkspace extends WorkspaceState {
  /** The first keys, shown this once. Absent or null when an `idempotencyKey` replays the call. */
  keys?: { live: NewWorkspaceKey; test: NewWorkspaceKey } | null;
}

export interface Account {
  id: string;
  name: string;
  created_at: string;
  /** How many workspaces the account runs on the API plan. */
  workspaces: number;
  /** The one webhook address the account's workspaces share. */
  webhook: { url: string | null; events: string[] };
  /** The account's balance, only while the wallet is on. `amount` is in the currency's minor units, `currency` is such as `KZT`. */
  balance?: { amount: number; currency: string } | null;
}

export interface InboundParams {
  /** A phone in E.164 or a WhatsApp `user_id` such as `KZ.13491208655302741918`. */
  from: string;
  /** Needed for a text, the default type. */
  text?: { body: string };
  name?: string;
  /** `text`, `voice`, `audio`, `image`, `video`, `document`, `location`, `button_reply`, `list_reply`, `reaction` or `edit`. */
  type?: string;
  /** For a made-up photo, video or document. */
  caption?: string;
  location?: LocationContent;
  /** Answers the last buttons the test key sent this number. */
  buttonReply?: { id: string; title: string };
  /** Answers the last list the test key sent this number. */
  listReply?: { id: string; title: string; description?: string };
  /** With `type: 'reaction'`. Leave `emoji` out when `action` is `removed`. */
  reaction?: { messageId: string; emoji?: string | null; action?: 'added' | 'removed' };
  /** With `type: 'edit'`. The message must be a text the made-up customer wrote. */
  edit?: { messageId: string; text: string };
  /** Makes a text a reply to an Instagram story. */
  replyTo?: { type: 'story'; id: string; url?: string | null };
}

/** The Instagram story a message answers. Meta lets `url` expire, so keep what you need when the message arrives. */
export interface InboundReplyTo {
  type: 'story';
  id: string;
  url: string | null;
}

/** A file a customer sent. Download it with `media.download(media_id)` before `expires_at`. */
export interface InboundMedia {
  media_id: string;
  mime_type: string;
  /** Null on Instagram. */
  sha256: string | null;
  expires_at: string;
  /** A photo, a video or a document only. */
  caption?: string | null;
  /** A document only. Null on Instagram. */
  filename?: string | null;
}

/** What a customer sent. `type` names the key that holds it. */
export interface InboundMessage {
  id: string;
  contact_id: string;
  /** Null for a WhatsApp customer whose number Meta does not show: answer them by `user_id`. */
  from: string | null;
  /** A WhatsApp customer's user ID, which `to` takes in place of a number. Null on other channels and when Meta sent none. */
  user_id: string | null;
  /** The customer's username without the @, null when they have none. */
  username: string | null;
  name: string | null;
  channel: string;
  /** `text`, `voice`, `audio`, `image`, `video`, `document`, `location`, `button_reply` or `list_reply`. More may come. */
  type: string;
  /** Absent for a voice note, an audio file, a photo and a video. A document, a location, a tap and a choice have a label or title here. */
  text?: { body: string };
  voice?: InboundMedia;
  audio?: InboundMedia;
  image?: InboundMedia;
  video?: InboundMedia;
  document?: InboundMedia;
  location?: { latitude: number; longitude: number; name: string | null; address: string | null; url: string | null };
  /** A tap on your buttons or a template's. `reply_to` is the message it answers, null when it did not go through Airbox. */
  button_reply?: { id: string; title: string; reply_to: string | null };
  list_reply?: { id: string; title: string; description: string | null; reply_to: string | null };
  /** The Instagram story the message answers, null when it answers none. */
  reply_to: InboundReplyTo | null;
  /** When the customer last edited the message, null when they never did. `text` then holds the new text. */
  edited_at: string | null;
  received_at: string;
  free_text_until: string | null;
}

/** A customer reacted to a message or took the reaction back: the `message.reaction` webhook's `data`. */
export interface Reaction {
  /** The message reacted to, null when it is not one we have. */
  message_id: string | null;
  contact_id: string;
  from: string | null;
  user_id: string | null;
  username: string | null;
  channel: string;
  /** Empty for a reaction taken back. */
  emoji: string;
  action: 'added' | 'removed';
  reacted_at: string;
}

/** A customer edited a message: the `message.edited` webhook's `data`. `id` is the message that was edited. */
export interface Edit {
  id: string;
  contact_id: string;
  from: string | null;
  user_id: string | null;
  username: string | null;
  channel: string;
  /** The new text. */
  text: string;
  edit_count: number;
  edited_at: string;
}

export interface Contact {
  id: string;
  name: string;
  /** Null for a customer known only on Instagram or by a WhatsApp `user_id`. */
  phone: string | null;
  /** Their WhatsApp user ID, which `to` takes in place of a number. Null when Meta sent none. */
  user_id: string | null;
  /** Their username without the @, null when they have none. */
  username: string | null;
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

/** `test` for the simulator and the test event, `live` for real channels, so one address can hear both. */
export type WebhookMode = 'test' | 'live';

interface WebhookEventOf<Type extends string, Data> {
  /** The event's `webhook-id`, the same on every retry, so skip an id you have handled. */
  id: string;
  type: Type;
  /** Missing on events sent before 12 December 2026. */
  mode?: WebhookMode;
  /** When the event happened. The `webhook-timestamp` header is when this try was sent. */
  timestamp: string;
  workspace: WebhookWorkspace;
  data: Data;
}

/** A customer wrote to you. */
export type MessageReceivedEvent = WebhookEventOf<'message.received', InboundMessage>;

/** A customer reacted to a message. */
export type MessageReactionEvent = WebhookEventOf<'message.reaction', Reaction>;

/** A customer edited a message. */
export type MessageEditedEvent = WebhookEventOf<'message.edited', Edit>;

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
  /** The event's `webhook-id`, the same on every retry, so skip an id you have handled. */
  id: string;
  type: string & {};
  mode?: WebhookMode;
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
  | MessageReactionEvent
  | MessageEditedEvent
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
    sendDocument(params: SendDocumentParams, options?: RequestOptions): Promise<Result<Message>>;
    sendButtons(params: SendButtonsParams, options?: RequestOptions): Promise<Result<Message>>;
    sendList(params: SendListParams, options?: RequestOptions): Promise<Result<Message>>;
    sendLocation(params: SendLocationParams, options?: RequestOptions): Promise<Result<Message>>;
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

  connectLink: {
    /** Live key only. The same `idempotencyKey` within 24 hours returns the first link. */
    create(params?: CreateConnectLinkParams, options?: RequestOptions): Promise<Result<ConnectLink>>;
    get(): Promise<Result<ConnectLink>>;
    /** Answers `{ data: null, error: null }`. */
    revoke(): Promise<Result<null>>;
  };

  workspace: {
    get(): Promise<Result<CurrentWorkspace>>;
  };

  test: {
    inbound(params: InboundParams & { type: 'reaction' }): Promise<Result<Reaction>>;
    inbound(params: InboundParams & { type: 'edit' }): Promise<Result<Edit>>;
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

export declare class AirboxAccount {
  /**
   * @param apiKey An account key, it starts with abx_acct_. Defaults to `AIRBOX_ACCOUNT_KEY`.
   */
  constructor(apiKey?: string, options?: { baseUrl?: string; fetch?: typeof fetch });

  get(): Promise<Result<Account>>;

  workspaces: {
    list(): Promise<Result<WorkspaceState[]>>;
    get(id: string): Promise<Result<WorkspaceDetail>>;
    /** The answer carries `keys` once. A retry with the same `idempotencyKey` answers it without `keys`. */
    create(name: string, options?: RequestOptions): Promise<Result<CreatedWorkspace>>;
  };

  connectLink: {
    create(workspaceId: string, params?: CreateConnectLinkParams, options?: RequestOptions): Promise<Result<ConnectLink>>;
    get(workspaceId: string): Promise<Result<ConnectLink>>;
    /** Answers `{ data: null, error: null }`. */
    revoke(workspaceId: string): Promise<Result<null>>;
  };

  /** Sends one request. */
  request(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
    options?: { raw?: boolean },
  ): Promise<Result<any>>;
}

export default Airbox;
