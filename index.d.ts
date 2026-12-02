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

export interface Channel {
  channel: string;
  status: string;
  sends_to: string | null;
  account: { address: string; name: string; url: string } | null;
  quality: string | null;
  limits: { new_customers_per_day: number | null; messages_per_second: number | null };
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
    grantConsent(phone: string): Promise<Result<Consent>>;
    withdrawConsent(phone: string): Promise<Result<Consent>>;
  };

  channels: {
    list(): Promise<Result<Channel[]>>;
  };

  test: {
    inbound(params: InboundParams): Promise<Result<InboundMessage>>;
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
