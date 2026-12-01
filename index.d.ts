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

export declare class Airbox {
  /**
   * @param apiKey A test key sends to the simulator, a live key to your connected channels.
   */
  constructor(apiKey?: string, options?: { baseUrl?: string; fetch?: typeof fetch });

  messages: {
    send(params: SendMessageParams, options?: RequestOptions): Promise<Result<Message>>;
    get(id: string): Promise<Result<Message>>;
  };
}

export default Airbox;
