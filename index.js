/**
 * Node.js SDK for the Airbox API: WhatsApp and Instagram messages through one REST API.
 * Every call answers `{ data, error }`: one of them is null.
 */

export const DEFAULT_BASE_URL = 'https://api.airboxhq.dev/v1';
export const VERSION = '0.12.0';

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

/** The keys given, without those left undefined or null. */
const given = (part) => Object.fromEntries(Object.entries(part).filter(([, value]) => value !== undefined && value !== null));

/** `{ url }` or `{ media_id }`, plus the keys given. Keys that are not given stay out. */
const mediaPart = ({ url, mediaId, ...rest }) => given({ url, media_id: mediaId, ...rest });

class Messages {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /**
   * Sends any message, the body as the API takes it.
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

  /** A document, by `url` or by `mediaId`, with the `filename` the customer sees and an optional `caption`. */
  sendDocument({ to, url, mediaId, filename, caption, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'document', document: mediaPart({ url, mediaId, filename, caption }) }, options);
  }

  /** A text with up to 3 reply buttons, each `{ id, title }`. A tap comes back as `button_reply`. */
  sendButtons({ to, body, options: buttons, header, footer, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'buttons', buttons: given({ header, body, footer, options: buttons }) }, options);
  }

  /** A list that opens from its `button`, in `sections` of `rows`. A choice comes back as `list_reply`. WhatsApp only. */
  sendList({ to, body, button, sections, header, footer, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'list', list: given({ header, body, footer, button, sections }) }, options);
  }

  /** A point on the map, with an optional `name` and `address`. WhatsApp only. */
  sendLocation({ to, latitude, longitude, name, address, channel = 'auto' }, options = {}) {
    return this.send({ to, channel, type: 'location', location: given({ latitude, longitude, name, address }) }, options);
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

class ConnectLink {
  #client;
  #base;

  constructor(client, base = '/connect_link') {
    this.#client = client;
    this.#base = base;
  }

  /**
   * Makes the link for a client to connect WhatsApp and Instagram, and replaces the open one. A live key only.
   * The same `idempotencyKey` within 24 hours returns the first link.
   */
  create(params = {}, options = {}) {
    return this.#client.request('POST', this.#base, toApi(params), idempotency(options));
  }

  /** The open link, with the channels already connected through it. `not_found` when none is open. */
  get() {
    return this.#client.request('GET', this.#base);
  }

  /** Closes the open link. Channels already connected stay. Asking again changes nothing. */
  revoke() {
    return this.#client.request('DELETE', this.#base);
  }
}

class Workspace {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** The workspace the key works in and what is left before it goes live. */
  get() {
    return this.#client.request('GET', '/workspace');
  }
}

class AccountConnectLink {
  #client;

  constructor(client) {
    this.#client = client;
  }

  #path(workspaceId) {
    return `/account/workspaces/${encodeURIComponent(workspaceId)}/connect_link`;
  }

  /** Makes a workspace's connect link and replaces the open one. No live key is needed first. */
  create(workspaceId, params = {}, options = {}) {
    return this.#client.request('POST', this.#path(workspaceId), toApi(params), idempotency(options));
  }

  /** A workspace's open link. `not_found` when none is open. */
  get(workspaceId) {
    return this.#client.request('GET', this.#path(workspaceId));
  }

  /** Closes a workspace's open link. Asking again changes nothing. */
  revoke(workspaceId) {
    return this.#client.request('DELETE', this.#path(workspaceId));
  }
}

class Workspaces {
  #client;

  constructor(client) {
    this.#client = client;
  }

  /** The account's workspaces on the API plan, as the array inside the API's `data`. */
  async list() {
    const { data, error } = await this.#client.request('GET', '/account/workspaces');

    return error ? { data: null, error } : { data: data?.data ?? [], error: null };
  }

  /** One workspace with what is left before it goes live and its channels. */
  get(id) {
    return this.#client.request('GET', `/account/workspaces/${encodeURIComponent(id)}`);
  }

  /**
   * Makes a workspace for a new client. The answer carries its `keys` (`live` and `test`) this once.
   * A retry with the same `idempotencyKey` and name makes no second workspace and answers it without `keys`.
   */
  create(name, options = {}) {
    return this.#client.request('POST', '/account/workspaces', { name }, idempotency(options));
  }
}

/** A webhook that did not verify: a header is missing, the time is stale or no signature matches. Answer 400. */
export class WebhookVerificationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WebhookVerificationError';
  }
}

const encoder = new TextEncoder();

function webhookKey(secret) {
  const value = secret || globalThis.process?.env?.AIRBOX_WEBHOOK_SECRET;

  if (!value) {
    throw new Error('Set AIRBOX_WEBHOOK_SECRET to the signing secret of your webhook, it starts with whsec_.');
  }

  const bytes = base64Bytes(value.startsWith('whsec_') ? value.slice(6) : value);

  if (!bytes || bytes.length === 0) {
    throw new Error('The webhook signing secret is not valid. Copy it again from the Airbox area, it starts with whsec_.');
  }

  return bytes;
}

/** The bytes of a standard base64 string, or null when it is not one. */
function base64Bytes(text) {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text)) {
    return null;
  }

  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

/** One header by name, whatever the case. A list answers its first value. */
function headerValue(headers, name) {
  let value;

  if (typeof headers?.get === 'function' && !(headers instanceof Map)) {
    value = headers.get(name);
  } else {
    for (const [key, item] of headers instanceof Map ? headers : Object.entries(headers ?? {})) {
      if (String(key).toLowerCase() === name) {
        value = item;
        break;
      }
    }
  }

  return String(Array.isArray(value) ? (value[0] ?? '') : (value ?? ''));
}

function payloadBytes(payload) {
  if (typeof payload === 'string') {
    return encoder.encode(payload);
  }

  if (payload instanceof ArrayBuffer) {
    return new Uint8Array(payload);
  }

  if (ArrayBuffer.isView(payload)) {
    return new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
  }

  throw new TypeError('The webhook payload must be the raw body: a string, a Uint8Array or an ArrayBuffer.');
}

/**
 * Checks a webhook's Standard Webhooks signature and answers the typed event.
 * Pass the raw body exactly as received, never re-encoded JSON. It needs no API key.
 * It uses Web Crypto, and on Node 18 takes it from `node:crypto`.
 *
 * @param {string | Uint8Array | ArrayBuffer} payload The raw request body.
 * @param {Record<string, string | string[] | undefined> | Headers | Map<string, string>} headers The request headers.
 * @param {string} [secret] The `whsec_` signing secret. Defaults to `AIRBOX_WEBHOOK_SECRET`.
 * @param {{ tolerance?: number }} [options] `tolerance` is how many seconds the timestamp may be off, 300 by default.
 * @throws {WebhookVerificationError} When the webhook is not genuine or not fresh.
 * @throws {Error} When no valid secret is set.
 */
export async function verifyWebhook(payload, headers, secret, options = {}) {
  const key = webhookKey(secret);
  const id = headerValue(headers, 'webhook-id');
  const timestamp = headerValue(headers, 'webhook-timestamp');
  const signatures = headerValue(headers, 'webhook-signature');

  if (id === '' || timestamp === '' || signatures === '' || !/^[0-9]+$/.test(timestamp)) {
    throw new WebhookVerificationError('The webhook headers are missing or malformed.');
  }

  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > (options.tolerance ?? 300)) {
    throw new WebhookVerificationError('The webhook timestamp is outside the tolerance.');
  }

  const body = payloadBytes(payload);
  const prefix = encoder.encode(`${id}.${timestamp}.`);
  const signed = new Uint8Array(prefix.length + body.length);

  signed.set(prefix);
  signed.set(body, prefix.length);

  const subtle = (globalThis.crypto ?? (await import('node:crypto')).webcrypto).subtle;
  const hmac = await subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let genuine = false;

  for (const candidate of signatures.split(' ')) {
    const comma = candidate.indexOf(',');
    const signature = comma === -1 ? null : base64Bytes(candidate.slice(comma + 1));

    if (candidate.slice(0, comma) === 'v1' && signature && (await subtle.verify('HMAC', hmac, signature, signed))) {
      genuine = true;
    }
  }

  if (!genuine) {
    throw new WebhookVerificationError('No webhook signature matches.');
  }

  let event;

  try {
    event = JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new WebhookVerificationError('The webhook body is not JSON.');
  }

  if (event === null || typeof event !== 'object' || typeof event.type !== 'string') {
    throw new WebhookVerificationError('The webhook body is not an event.');
  }

  return { ...event, id };
}

class Webhooks {
  /**
   * Checks a webhook and answers the typed event, the same as `verifyWebhook`.
   */
  verify(payload, headers, secret, options) {
    return verifyWebhook(payload, headers, secret, options);
  }
}

/** Sends the requests of a client and answers `{ data, error }`. */
class Http {
  #apiKey;
  #baseUrl;
  #fetch;

  constructor(apiKey, options) {
    this.#apiKey = apiKey;
    this.#baseUrl = (options.baseUrl ?? process.env.AIRBOX_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.#fetch = options.fetch ?? globalThis.fetch;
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

/** The Airbox API client. Make it with your API key, then call its resources: `client.messages.send(...)`. */
export class Airbox extends Http {
  /**
   * @param {string} [apiKey] A test key sends to the simulator, a live key to your connected channels.
   * @param {{ baseUrl?: string, fetch?: typeof fetch }} [options]
   */
  constructor(apiKey = process.env.AIRBOX_API_KEY, options = {}) {
    if (!apiKey) {
      throw new Error('An API key is required.');
    }

    if (apiKey.startsWith('abx_acct_')) {
      throw new Error('This is an account key. Use AirboxAccount for an account key.');
    }

    super(apiKey, options);
    this.messages = new Messages(this);
    this.templates = new Templates(this);
    this.media = new Media(this);
    this.contacts = new Contacts(this);
    this.channels = new Channels(this);
    this.connectLink = new ConnectLink(this);
    this.workspace = new Workspace(this);
    this.test = new Test(this);
    this.webhooks = new Webhooks();
  }
}

/**
 * The Airbox account client. Make it with an account key, `abx_acct_...`, to set up workspaces and their connect links.
 * It sends no messages: use `Airbox` with a workspace key for that.
 */
export class AirboxAccount extends Http {
  /**
   * @param {string} [apiKey] An account key, it starts with abx_acct_.
   * @param {{ baseUrl?: string, fetch?: typeof fetch }} [options]
   */
  constructor(apiKey = process.env.AIRBOX_ACCOUNT_KEY, options = {}) {
    if (!apiKey) {
      throw new Error('An account key is required.');
    }

    if (apiKey.startsWith('abx_live_') || apiKey.startsWith('abx_test_')) {
      throw new Error('This is a workspace key. Use Airbox for a workspace key.');
    }

    super(apiKey, options);
    this.workspaces = new Workspaces(this);
    this.connectLink = new AccountConnectLink(this);
  }

  /** The account: its id, name, how many workspaces it runs on the API plan, its webhook and, while the wallet is on, its `balance`. */
  get() {
    return this.request('GET', '/account');
  }
}

export default Airbox;
