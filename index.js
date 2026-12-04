/**
 * Node.js SDK for the Airbox API: WhatsApp and Instagram messages through one REST API.
 * Every call answers `{ data, error }`: one of them is null.
 */

export const DEFAULT_BASE_URL = 'https://crm.fintelligence.kz/api/v1';
export const VERSION = '0.3.0';

const snake = (key) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The request body with camelCase keys written as the API's snake_case, at every depth. */
function toApi(value) {
  if (Array.isArray(value)) {
    return value.map(toApi);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [snake(key), toApi(item)]));
  }

  return value;
}

const idempotency = (options = {}) => (options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {});

/** `{ url }` or `{ media_id }`, plus the keys given. Keys that are not given stay out. */
function mediaPart({ url, mediaId, ...rest }) {
  return Object.fromEntries(
    Object.entries({ url, media_id: mediaId, ...rest }).filter(([, value]) => value !== undefined && value !== null),
  );
}

class Messages {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /**
   * Sends a text, a template, an image or a voice message.
   * The same `idempotencyKey` never sends twice.
   */
  send(params, options = {}) {
    return this.#client.request('POST', '/messages', toApi(params), idempotency(options));
  }

  /** A text message. `channel: 'auto'` answers on the channel the customer last wrote on. */
  sendText({ to, body, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'text', text: { body } }, options);
  }

  /** An image, by `url` or by `mediaId`, with an optional `caption`. */
  sendImage({ to, url, mediaId, caption, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'image', image: mediaPart({ url, mediaId, caption }) }, options);
  }

  /** A video, by `url` or by `mediaId`, with an optional `caption`. */
  sendVideo({ to, url, mediaId, caption, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'video', video: mediaPart({ url, mediaId, caption }) }, options);
  }

  /** An audio file, by `url` or by `mediaId`. */
  sendAudio({ to, url, mediaId, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'audio', audio: mediaPart({ url, mediaId }) }, options);
  }

  /** A voice message, by `url` or by `mediaId`. */
  sendVoice({ to, url, mediaId, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'voice', voice: mediaPart({ url, mediaId }) }, options);
  }

  /** A message by its id, with its current status. */
  get(id) {
    return this.#client.request('GET', `/messages/${encodeURIComponent(id)}`);
  }
}

class Templates {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** The approved templates, as the array inside the API's `data`. */
  async list() {
    const { data, error } = await this.#client.request('GET', '/templates');

    return error ? { data: null, error } : { data: data?.data ?? [], error: null };
  }

  /**
   * Sends a template. `parameters` is a list of strings or a map of strings, sent as given.
   * Templates go out on WhatsApp.
   */
  send(name, { to, language, parameters, channel = 'whatsapp' }, options = {}) {
    const template = { name, language, ...(parameters === undefined ? {} : { parameters }) };

    return this.#client.request('POST', '/messages', { to, channel, type: 'template', template }, idempotency(options));
  }
}

class Media {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /**
   * Uploads a file to send by its `id`. `file` is a Blob, a Buffer or a Uint8Array.
   * The filename comes from `filename`, else the file's own name, else `file`.
   */
  upload(file, { channel = 'whatsapp', filename, contentType } = {}) {
    const type = contentType ?? (file instanceof Blob && file.type ? file.type : 'application/octet-stream');
    const blob = file instanceof Blob ? (file.type === type ? file : file.slice(0, file.size, type)) : new Blob([file], { type });
    const form = new FormData();

    form.append('file', blob, filename ?? file.name ?? 'file');
    form.append('channel', channel);

    return this.#client.request('POST', '/media', form);
  }

  /** A file's bytes, answered as `{ data: Uint8Array, error: null }`. */
  download(id) {
    return this.#client.request('GET', `/media/${encodeURIComponent(id)}`, undefined, { Accept: '*/*' }, { raw: true });
  }
}

class Contacts {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** A page of contacts. Filter by `phone`, page with `limit` and `after`. */
  list({ phone, limit, after } = {}) {
    const query = new URLSearchParams(
      Object.entries({ phone, limit, after }).filter(([, value]) => value !== undefined && value !== null),
    ).toString();

    return this.#client.request('GET', `/contacts${query ? `?${query}` : ''}`);
  }

  /** A contact by its id. */
  get(id) {
    return this.#client.request('GET', `/contacts/${encodeURIComponent(id)}`);
  }

  /** A page of the contact's conversation, newest first. Page with `limit` and `after`, the id of the last message. */
  listMessages(id, { limit, after } = {}) {
    const query = new URLSearchParams(
      Object.entries({ limit, after }).filter(([, value]) => value !== undefined && value !== null),
    ).toString();

    return this.#client.request('GET', `/contacts/${encodeURIComponent(id)}/messages${query ? `?${query}` : ''}`);
  }

  /** Records the contact's consent to be written to. */
  grantConsent(phone) {
    return this.#client.request('POST', `/contacts/${encodeURIComponent(phone)}/consent`);
  }

  /** Records that the contact withdrew consent. */
  withdrawConsent(phone) {
    return this.#client.request('DELETE', `/contacts/${encodeURIComponent(phone)}/consent`);
  }
}

class Channels {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** Your channels with their status, limits and rules, as the array inside the API's `data`. */
  async list() {
    const { data, error } = await this.#client.request('GET', '/channels');

    return error ? { data: null, error } : { data: data?.data ?? [], error: null };
  }
}

class Test {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** Writes to your workspace as a customer. Only a test key may call it. */
  inbound(params) {
    return this.#client.request('POST', '/test/inbound', toApi(params));
  }
}

/** The Airbox API client. Make it with your API key, then call its resources: `client.messages.send(...)`. */
export class Airbox {
  #apiKey;
  #baseUrl;
  #fetch;

  /**
   * @param {string} [apiKey] A test key sends to the simulator, a live key to your connected channels.
   * @param {{ baseUrl?: string, fetch?: typeof fetch }} [options]
   */
  constructor(apiKey = process.env.AIRBOX_API_KEY, options = {}) {
    if (!apiKey) {
      throw new Error('An API key is required.');
    }

    this.#apiKey = apiKey;
    this.#baseUrl = (options.baseUrl ?? process.env.AIRBOX_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.#fetch = options.fetch ?? globalThis.fetch;
    this.messages = new Messages(this);
    this.templates = new Templates(this);
    this.media = new Media(this);
    this.contacts = new Contacts(this);
    this.channels = new Channels(this);
    this.test = new Test(this);
  }

  /**
   * Sends one request and answers `{ data, error }`.
   * A FormData body goes out as multipart. `{ raw: true }` answers the bytes of a success.
   */
  async request(method, path, body, headers = {}, options = {}) {
    const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
    let response;

    try {
      response = await this.#fetch(this.#baseUrl + path, {
        method,
        headers: {
          Authorization: `Bearer ${this.#apiKey}`,
          Accept: 'application/json',
          'User-Agent': `airbox-node/${VERSION}`,
          ...(body === undefined || multipart ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
        body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      });
    } catch (cause) {
      return { data: null, error: { code: 'network_error', message: String(cause?.message ?? cause), status: 0, requestId: null } };
    }

    if (options.raw && response.ok) {
      return { data: new Uint8Array(await response.arrayBuffer()), error: null };
    }

    const raw = await response.text();
    let json = null;

    try {
      json = raw ? JSON.parse(raw) : null;
    } catch {
      json = null;
    }

    if (response.ok) {
      return { data: json, error: null };
    }

    const error = json?.error ?? {};

    return {
      data: null,
      error: {
        code: error.code ?? `http_${response.status}`,
        message: error.message ?? 'The request failed.',
        status: response.status,
        requestId: error.request_id ?? null,
        messageId: error.message_id ?? null,
      },
    };
  }
}

export default Airbox;
