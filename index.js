/**
 * Node.js SDK for the Airbox API: WhatsApp and Instagram messages through one REST API.
 * Every call answers `{ data, error }`: one of them is null.
 */

export const DEFAULT_BASE_URL = 'https://crm.fintelligence.kz/api/v1';
export const VERSION = '0.1.0';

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
    const headers = options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {};

    return this.#client.request('POST', '/messages', toApi(params), headers);
  }

  /** A message by its id, with its current status. */
  get(id) {
    return this.#client.request('GET', `/messages/${encodeURIComponent(id)}`);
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
  }

  /** Sends one request and answers `{ data, error }`. */
  async request(method, path, body, headers = {}) {
    let response;

    try {
      response = await this.#fetch(this.#baseUrl + path, {
        method,
        headers: {
          Authorization: `Bearer ${this.#apiKey}`,
          Accept: 'application/json',
          'User-Agent': `airbox-node/${VERSION}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (cause) {
      return { data: null, error: { code: 'network_error', message: String(cause?.message ?? cause), status: 0, requestId: null } };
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
