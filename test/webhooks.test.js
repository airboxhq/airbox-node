import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Airbox, verifyWebhook, WebhookVerificationError } from '../index.js';

const subtle = (globalThis.crypto ?? (await import('node:crypto')).webcrypto).subtle;
const SECRET = 'whsec_YWlyYm94LXNkay10ZXN0LXNlY3JldC0zMi1ieXRlcyE=';
const VECTOR_BODY =
  '{"type":"webhook.test","timestamp":"2026-10-09T09:30:00+00:00","workspace":{"id":"0199c5e2-0d4b-7e21-a3f6-8c2b1e7d9a40","name":"Smile Clinic"},"data":{"message":"Checking the webhook address. If this event arrived, everything is set up."}}';
const VECTOR_SIGNATURE = 'v1,6olGQmjZo1MmlZQTg8z4rjCca/jJazwp8JlQuAUA1ww=';
const WORKSPACE = { id: 'ws_1', name: 'Smile Clinic' };

async function sign(id, timestamp, body, secret = SECRET) {
  const raw = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (char) => char.charCodeAt(0));
  const key = await subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${body}`)));

  return `v1,${btoa(String.fromCharCode(...mac))}`;
}

const now = () => Math.floor(Date.now() / 1000);

async function signed(event, { timestamp = now(), secret = SECRET } = {}) {
  const body = JSON.stringify(event);

  return { body, headers: { 'webhook-id': 'msg_1', 'webhook-timestamp': String(timestamp), 'webhook-signature': await sign('msg_1', timestamp, body, secret) } };
}

const event = (type, data) => ({ type, mode: 'live', timestamp: '2026-10-09T09:30:00+00:00', workspace: WORKSPACE, data });

const refused = (promise) => assert.rejects(promise, WebhookVerificationError);

test('the fixed vector from crm-ai verifies', async () => {
  const headers = { 'webhook-id': 'msg_test_1', 'webhook-timestamp': '1760002200', 'webhook-signature': VECTOR_SIGNATURE };
  const result = await verifyWebhook(VECTOR_BODY, headers, SECRET, { tolerance: 10 ** 9 });

  assert.equal(result.type, 'webhook.test');
  assert.equal(result.id, 'msg_test_1');
  assert.equal(result.mode, undefined);
  assert.equal(result.data.message, 'Checking the webhook address. If this event arrived, everything is set up.');
  assert.deepEqual(result.workspace, { id: '0199c5e2-0d4b-7e21-a3f6-8c2b1e7d9a40', name: 'Smile Clinic' });
  await refused(verifyWebhook(VECTOR_BODY, headers, SECRET));
});

test('each typed event parses to its type', async () => {
  const types = {
    'message.received': { id: 'm1', contact_id: 'c1', from: '+7701', name: 'Asel', channel: 'whatsapp', type: 'text', text: { body: 'Hi' }, reply_to: null, edited_at: null, received_at: 'x', free_text_until: null },
    'message.reaction': { message_id: 'm1', contact_id: 'c1', from: '+7701', user_id: null, username: null, channel: 'whatsapp', emoji: '👍', action: 'added', reacted_at: 'x' },
    'message.edited': { id: 'm1', contact_id: 'c1', from: '+7701', user_id: null, username: null, channel: 'instagram', text: 'New', edit_count: 1, edited_at: 'x' },
    'message.status': { id: 'm2', status: 'delivered', channel: 'whatsapp' },
    'message.refused': { id: 'm3', status: 'refused', channel: 'whatsapp' },
    'channel.updated': { channel: 'whatsapp', status: 'connected' },
    'webhook.test': { message: 'Hello' },
  };

  for (const [type, data] of Object.entries(types)) {
    const { body, headers } = await signed(event(type, data));
    const result = await verifyWebhook(body, headers, SECRET);

    assert.equal(result.type, type);
    assert.equal(result.id, 'msg_1');
    assert.equal(result.mode, 'live');
    assert.deepEqual(result.data, data);
    assert.deepEqual(result.workspace, WORKSPACE);
    assert.equal(result.timestamp, '2026-10-09T09:30:00+00:00');
  }
});

test('a story reply and an edited message keep reply_to and edited_at as sent', async () => {
  const data = { id: 'm1', reply_to: { type: 'story', id: 's1', url: null }, edited_at: '2026-10-09T09:31:00+00:00' };
  const { body, headers } = await signed(event('message.received', data));
  const result = await verifyWebhook(body, headers, SECRET);

  assert.deepEqual(result.data.reply_to, { type: 'story', id: 's1', url: null });
  assert.equal(result.data.edited_at, '2026-10-09T09:31:00+00:00');
});

test('an unknown type gives a generic event', async () => {
  const { body, headers } = await signed(event('invoice.paid', { amount: 5 }));
  const result = await verifyWebhook(body, headers, SECRET);

  assert.equal(result.type, 'invoice.paid');
  assert.deepEqual(result.data, { amount: 5 });
});

test('a changed body, a wrong secret and a wrong signature are refused', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));

  await refused(verifyWebhook(body.replace('Hi', 'Ho'), headers, SECRET));
  await refused(verifyWebhook(body, headers, 'whsec_' + btoa('another-secret-another-secret-1234')));
  await refused(verifyWebhook(body, { ...headers, 'webhook-signature': 'v1,AAAA' }, SECRET));
  await refused(verifyWebhook(body, { ...headers, 'webhook-signature': 'v1' }, SECRET));
  await refused(verifyWebhook(body, { ...headers, 'webhook-id': 'msg_2' }, SECRET));
});

test('a timestamp 301 seconds old or ahead is refused, 299 passes, the tolerance can change', async () => {
  const data = event('webhook.test', { message: 'Hi' });

  for (const offset of [-301, 301]) {
    const { body, headers } = await signed(data, { timestamp: now() + offset });
    await refused(verifyWebhook(body, headers, SECRET));
  }

  const near = await signed(data, { timestamp: now() - 299 });
  assert.equal((await verifyWebhook(near.body, near.headers, SECRET)).type, 'webhook.test');

  const old = await signed(data, { timestamp: now() - 600 });
  assert.equal((await verifyWebhook(old.body, old.headers, SECRET, { tolerance: 900 })).type, 'webhook.test');
});

test('missing or malformed headers are refused', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));

  for (const name of Object.keys(headers)) {
    const { [name]: _gone, ...rest } = headers;
    await refused(verifyWebhook(body, rest, SECRET));
    await refused(verifyWebhook(body, { ...headers, [name]: '' }, SECRET));
  }

  await refused(verifyWebhook(body, {}, SECRET));
  await refused(verifyWebhook(body, { ...headers, 'webhook-timestamp': `${now()}x` }, SECRET));
  await refused(verifyWebhook(body, { ...headers, 'webhook-timestamp': '-5' }, SECRET));
});

test('only v2 signatures are refused, v1 among bad ones passes', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));
  const right = headers['webhook-signature'];

  await refused(verifyWebhook(body, { ...headers, 'webhook-signature': right.replace('v1,', 'v2,') }, SECRET));
  await refused(verifyWebhook(body, { ...headers, 'webhook-signature': `v2,${right.slice(3)} v3,abc` }, SECRET));

  for (const signature of [`v1,wrong ${right}`, `v2,${right.slice(3)} ${right}`, `${right} v1,wrong`]) {
    assert.equal((await verifyWebhook(body, { ...headers, 'webhook-signature': signature }, SECRET)).type, 'webhook.test');
  }
});

test('header names in any case, a Headers object and a Map pass', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));
  const shouting = { 'Webhook-Id': headers['webhook-id'], 'WEBHOOK-TIMESTAMP': headers['webhook-timestamp'], 'Webhook-Signature': [headers['webhook-signature']] };

  for (const given of [shouting, new Headers(headers), new Map(Object.entries(headers)), new Map(Object.entries(shouting))]) {
    assert.equal((await verifyWebhook(body, given, SECRET)).type, 'webhook.test');
  }
});

test('the payload may be a string, a Buffer, a Uint8Array or an ArrayBuffer, and is checked as bytes', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Привет' }));
  const bytes = new TextEncoder().encode(body);

  for (const payload of [body, Buffer.from(body), bytes, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)]) {
    assert.equal((await verifyWebhook(payload, headers, SECRET)).data.message, 'Привет');
  }

  await refused(verifyWebhook(JSON.stringify(JSON.parse(body), null, 2), headers, SECRET));
});

test('a secret without whsec_ passes', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));

  assert.equal((await verifyWebhook(body, headers, SECRET.slice(6))).type, 'webhook.test');
});

test('the secret falls back to AIRBOX_WEBHOOK_SECRET', async (t) => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));

  t.after(() => delete process.env.AIRBOX_WEBHOOK_SECRET);
  delete process.env.AIRBOX_WEBHOOK_SECRET;
  await assert.rejects(verifyWebhook(body, headers), /AIRBOX_WEBHOOK_SECRET/);

  process.env.AIRBOX_WEBHOOK_SECRET = SECRET;
  assert.equal((await verifyWebhook(body, headers)).type, 'webhook.test');
});

test('a missing, empty or invalid secret is a configuration error, not a refusal', async () => {
  const { body, headers } = await signed(event('webhook.test', { message: 'Hi' }));

  for (const secret of ['', 'whsec_', 'whsec_not base64!', undefined]) {
    const error = await verifyWebhook(body, headers, secret).catch((caught) => caught);

    assert.ok(error instanceof Error);
    assert.ok(!(error instanceof WebhookVerificationError));
  }
});

test('a body that is not JSON is refused after the signature checks out', async () => {
  const body = 'not json';
  const headers = { 'webhook-id': 'msg_1', 'webhook-timestamp': String(now()), 'webhook-signature': await sign('msg_1', now(), body) };

  await refused(verifyWebhook(body, headers, SECRET));
});

test('airbox.webhooks.verify does the same', async () => {
  const { body, headers } = await signed(event('message.status', { id: 'm1', status: 'read', channel: 'whatsapp' }));
  const result = await new Airbox('key_1').webhooks.verify(body, headers, SECRET);

  assert.equal(result.type, 'message.status');
});
