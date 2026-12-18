import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Airbox, VERSION } from '../index.js';

const BASE = 'https://api.test/v1';

function setup(answer = { status: 200, body: {} }) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, ...init });
    const { status, body, bytes } = typeof answer === 'function' ? answer(url, init) : answer;

    return new Response(bytes ?? JSON.stringify(body), { status });
  };

  return { calls, client: new Airbox('key_1', { baseUrl: BASE, fetch }) };
}

const json = (call) => JSON.parse(call.body);

test('version is 0.9.0 and the User-Agent says so', async () => {
  const { client, calls } = setup();
  await client.messages.get('m1');

  assert.equal(VERSION, '0.9.0');
  assert.equal(calls[0].headers['User-Agent'], 'airbox-node/0.9.0');
});

test('messages.send keeps the 0.1.0 body and idempotency header', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  const result = await client.messages.send({ to: '+7701', channel: 'whatsapp', type: 'image', image: { mediaId: 'med_1' } }, { idempotencyKey: 'k1' });

  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, `${BASE}/messages`);
  assert.equal(calls[0].headers.Authorization, 'Bearer key_1');
  assert.equal(calls[0].headers['Content-Type'], 'application/json');
  assert.equal(calls[0].headers['Idempotency-Key'], 'k1');
  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'whatsapp', type: 'image', image: { media_id: 'med_1' } });
  assert.deepEqual(result, { data: { id: 'm1' }, error: null });
});

test('messages.get', async () => {
  const { client, calls } = setup({ status: 200, body: { id: 'a/b', status: 'sent' } });
  const result = await client.messages.get('a/b');

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/messages/a%2Fb`);
  assert.equal(calls[0].headers.Accept, 'application/json');
  assert.equal(calls[0].body, undefined);
  assert.equal(calls[0].headers['Content-Type'], undefined);
  assert.equal(result.data.status, 'sent');
});

test('messages.sendText defaults to auto', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  const result = await client.messages.sendText({ to: '+7701', body: 'Hi' }, { idempotencyKey: 'k2' });

  assert.equal(calls[0].url, `${BASE}/messages`);
  assert.equal(calls[0].headers['Idempotency-Key'], 'k2');
  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'auto', type: 'text', text: { body: 'Hi' } });
  assert.equal(result.data.id, 'm1');
});

test('a WhatsApp user ID goes in `to` as given, and test.inbound takes one in `from`', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1', user_id: 'KZ.13491208655302741918', username: null } });
  const sent = await client.messages.sendText({ to: 'KZ.13491208655302741918', body: 'Hi' });
  await client.test.inbound({ from: 'KZ.13491208655302741918', text: { body: 'Hello' } });

  assert.deepEqual(json(calls[0]), { to: 'KZ.13491208655302741918', channel: 'auto', type: 'text', text: { body: 'Hi' } });
  assert.equal(json(calls[1]).from, 'KZ.13491208655302741918');
  assert.equal(sent.data.user_id, 'KZ.13491208655302741918');
  assert.equal(sent.data.username, null);
});

test('messages.sendImage and sendVideo by url and by mediaId, no nulls', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  await client.messages.sendImage({ to: '+7701', url: 'https://x/y.jpg', caption: 'Look' });
  await client.messages.sendImage({ to: '+7701', mediaId: 'med_1', channel: 'whatsapp' });
  await client.messages.sendVideo({ to: '+7701', mediaId: 'med_2', caption: 'Clip' });
  await client.messages.sendVideo({ to: '+7701', url: 'https://x/y.mp4' });

  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'auto', type: 'image', image: { url: 'https://x/y.jpg', caption: 'Look' } });
  assert.deepEqual(json(calls[1]), { to: '+7701', channel: 'whatsapp', type: 'image', image: { media_id: 'med_1' } });
  assert.deepEqual(json(calls[2]), { to: '+7701', channel: 'auto', type: 'video', video: { media_id: 'med_2', caption: 'Clip' } });
  assert.deepEqual(json(calls[3]), { to: '+7701', channel: 'auto', type: 'video', video: { url: 'https://x/y.mp4' } });
});

test('messages.sendAudio and sendVoice', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  await client.messages.sendAudio({ to: '+7701', url: 'https://x/a.mp3' });
  await client.messages.sendVoice({ to: '+7701', mediaId: 'med_3' });

  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'auto', type: 'audio', audio: { url: 'https://x/a.mp3' } });
  assert.deepEqual(json(calls[1]), { to: '+7701', channel: 'auto', type: 'voice', voice: { media_id: 'med_3' } });
});

test('messages.sendDocument with its filename and caption, no nulls', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  await client.messages.sendDocument({ to: '+7701', url: 'https://x/1042.pdf', filename: 'invoice-1042.pdf', caption: 'Invoice' });
  await client.messages.sendDocument({ to: '+7701', mediaId: 'med_4', filename: null });

  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'auto', type: 'document', document: { url: 'https://x/1042.pdf', filename: 'invoice-1042.pdf', caption: 'Invoice' } });
  assert.deepEqual(json(calls[1]), { to: '+7701', channel: 'auto', type: 'document', document: { media_id: 'med_4' } });
});

test('messages.sendButtons keeps the request options apart from the buttons', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  const buttons = [{ id: 'pickup-today', title: 'Today' }, { id: 'pickup-tomorrow', title: 'Tomorrow' }];
  await client.messages.sendButtons({ to: '+7701', body: 'When?', options: buttons, footer: 'Shop' }, { idempotencyKey: 'k2' });

  assert.equal(calls[0].headers['Idempotency-Key'], 'k2');
  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'auto', type: 'buttons', buttons: { body: 'When?', footer: 'Shop', options: buttons } });
});

test('messages.sendList and sendLocation', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  const sections = [{ title: 'Today', rows: [{ id: 'today-18', title: '18:00 to 20:00', description: 'By courier' }] }];
  await client.messages.sendList({ to: '+7701', body: 'When?', button: 'Pick a time', sections, channel: 'whatsapp' });
  await client.messages.sendLocation({ to: '+7701', latitude: 43.238949, longitude: 76.889709, name: 'Pickup point' });

  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'whatsapp', type: 'list', list: { body: 'When?', button: 'Pick a time', sections } });
  assert.deepEqual(json(calls[1]), { to: '+7701', channel: 'auto', type: 'location', location: { latitude: 43.238949, longitude: 76.889709, name: 'Pickup point' } });
});

test('templates.list answers the array inside data', async () => {
  const templates = [{ name: 'order_ready', language: 'ru', category: 'utility', parameters: ['1'], body: 'Hi {{1}}' }];
  const { client, calls } = setup({ status: 200, body: { data: templates } });
  const result = await client.templates.list();

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/templates`);
  assert.deepEqual(result, { data: templates, error: null });
});

test('templates.send with positional and named parameters', async () => {
  const { client, calls } = setup({ status: 201, body: { id: 'm1' } });
  await client.templates.send('order_ready', { to: '+7701', language: 'ru', parameters: ['Asel', '1042'] }, { idempotencyKey: 'k3' });
  await client.templates.send('order_ready', { to: '+7701', language: 'ru', parameters: { firstName: 'Asel' }, channel: 'whatsapp' });
  await client.templates.send('hello', { to: '+7701', language: 'en' });

  assert.equal(calls[0].url, `${BASE}/messages`);
  assert.equal(calls[0].headers['Idempotency-Key'], 'k3');
  assert.deepEqual(json(calls[0]), { to: '+7701', channel: 'whatsapp', type: 'template', template: { name: 'order_ready', language: 'ru', parameters: ['Asel', '1042'] } });
  assert.deepEqual(json(calls[1]).template.parameters, { firstName: 'Asel' });
  assert.deepEqual(json(calls[2]).template, { name: 'hello', language: 'en' });
});

test('media.upload sends multipart without a Content-Type of its own', async () => {
  const media = { id: 'med_1', channel: 'whatsapp', mime_type: 'audio/ogg', size: 3, expires_at: '2026-11-08T09:30:00+00:00' };
  const { client, calls } = setup({ status: 201, body: media });
  const result = await client.media.upload(Buffer.from([1, 2, 3]), { filename: 'voice.ogg', contentType: 'audio/ogg' });

  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, `${BASE}/media`);
  assert.equal(calls[0].headers['Content-Type'], undefined);
  assert.equal(calls[0].headers.Authorization, 'Bearer key_1');
  assert.ok(calls[0].body instanceof FormData);

  const file = calls[0].body.get('file');
  assert.equal(file.name, 'voice.ogg');
  assert.equal(file.type, 'audio/ogg');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), new Uint8Array([1, 2, 3]));
  assert.equal(calls[0].body.get('channel'), 'whatsapp');
  assert.deepEqual(result, { data: media, error: null });
});

test('media.upload defaults for a Uint8Array and a typed Blob', async () => {
  const { client, calls } = setup({ status: 201, body: {} });
  await client.media.upload(new Uint8Array([9]), { channel: 'instagram' });
  await client.media.upload(new Blob(['x'], { type: 'image/png' }));

  const first = calls[0].body.get('file');
  assert.equal(first.name, 'file');
  assert.equal(first.type, 'application/octet-stream');
  assert.equal(calls[0].body.get('channel'), 'instagram');

  const second = calls[1].body.get('file');
  assert.equal(second.type, 'image/png');
  assert.equal(calls[1].body.get('channel'), 'whatsapp');
});

test('media.download answers the bytes and asks for any type', async () => {
  const bytes = new Uint8Array([0, 255, 10, 13, 128]);
  const { client, calls } = setup({ status: 200, bytes });
  const result = await client.media.download('med_1');

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/media/med_1`);
  assert.equal(calls[0].headers.Accept, '*/*');
  assert.equal(result.error, null);
  assert.ok(result.data instanceof Uint8Array);
  assert.deepEqual(result.data, bytes);
});

test('media.download decodes a JSON error', async () => {
  const { client } = setup({ status: 404, body: { error: { code: 'media_not_found', message: 'Gone.', request_id: 'req_1' } } });
  const result = await client.media.download('med_x');

  assert.equal(result.data, null);
  assert.equal(result.error.code, 'media_not_found');
  assert.equal(result.error.status, 404);
  assert.equal(result.error.requestId, 'req_1');
});

test('contacts.grantConsent and withdrawConsent encode the phone', async () => {
  const consent = { phone: '+77011234567', contact_id: 'c1', channel: 'whatsapp', granted: true, recorded_at: 'now' };
  const { client, calls } = setup({ status: 201, body: consent });
  const granted = await client.contacts.grantConsent('+77011234567');
  const withdrawn = await client.contacts.withdrawConsent('+77011234567');

  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, `${BASE}/contacts/%2B77011234567/consent`);
  assert.equal(calls[0].body, undefined);
  assert.equal(calls[0].headers['Content-Type'], undefined);
  assert.equal(calls[1].method, 'DELETE');
  assert.equal(calls[1].url, `${BASE}/contacts/%2B77011234567/consent`);
  assert.equal(calls[1].body, undefined);
  assert.deepEqual(granted.data, consent);
  assert.equal(withdrawn.error, null);
});

test('channels.list answers the array inside data', async () => {
  const channels = [{ channel: 'whatsapp', status: 'connected' }];
  const { client, calls } = setup({ status: 200, body: { data: channels } });
  const result = await client.channels.list();

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/channels`);
  assert.deepEqual(result, { data: channels, error: null });
});

test('test.inbound sends the body as given', async () => {
  const inbound = { id: 'i1', from: '+7701', text: { body: 'Hello' } };
  const { client, calls } = setup({ status: 201, body: inbound });
  const result = await client.test.inbound({ from: '+7701', text: { body: 'Hello' }, name: 'Asel' });

  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, `${BASE}/test/inbound`);
  assert.equal(calls[0].headers['Content-Type'], 'application/json');
  assert.deepEqual(json(calls[0]), { from: '+7701', text: { body: 'Hello' }, name: 'Asel' });
  assert.deepEqual(result.data, inbound);
});

test('test.inbound writes a tap in the API\'s snake_case', async () => {
  const { client, calls } = setup({ status: 201, body: {} });
  await client.test.inbound({ from: '+7701', type: 'button_reply', buttonReply: { id: 'pickup-today', title: 'Today' } });

  assert.deepEqual(json(calls[0]), { from: '+7701', type: 'button_reply', button_reply: { id: 'pickup-today', title: 'Today' } });
});

test('test.inbound writes a reaction, an edit and a story reply in the API\'s snake_case', async () => {
  const { client, calls } = setup({ status: 201, body: {} });
  await client.test.inbound({ from: '+7701', type: 'reaction', reaction: { messageId: 'm1', emoji: '👍', action: 'added' } });
  await client.test.inbound({ from: '+7701', type: 'edit', edit: { messageId: 'm1', text: 'New' } });
  await client.test.inbound({ from: '+7701', text: { body: 'Hi' }, replyTo: { type: 'story', id: 's1', url: 'https://x/s1' } });

  assert.deepEqual(json(calls[0]), { from: '+7701', type: 'reaction', reaction: { message_id: 'm1', emoji: '👍', action: 'added' } });
  assert.deepEqual(json(calls[1]), { from: '+7701', type: 'edit', edit: { message_id: 'm1', text: 'New' } });
  assert.deepEqual(json(calls[2]), { from: '+7701', text: { body: 'Hi' }, reply_to: { type: 'story', id: 's1', url: 'https://x/s1' } });
});

test('an error answer becomes { data: null, error }', async () => {
  const { client } = setup({ status: 403, body: { error: { code: 'test_key_required', message: 'No.', request_id: 'req_2', message_id: 'm9' } } });
  const result = await client.test.inbound({ from: '+7701', text: { body: 'x' } });

  assert.deepEqual(result, {
    data: null,
    error: { code: 'test_key_required', message: 'No.', status: 403, requestId: 'req_2', messageId: 'm9' },
  });
});

test('a list call passes its error through', async () => {
  const { client } = setup({ status: 401, body: { error: { code: 'unauthenticated', message: 'No.', request_id: 'r' } } });
  const result = await client.channels.list();

  assert.equal(result.data, null);
  assert.equal(result.error.code, 'unauthenticated');
});

test('a network failure answers network_error', async () => {
  const client = new Airbox('k', { baseUrl: BASE, fetch: async () => { throw new Error('down'); } });
  const result = await client.templates.list();

  assert.equal(result.error.code, 'network_error');
  assert.equal(result.error.status, 0);
});

test('contacts.list sends only the params given and encodes the phone', async () => {
  const page = { data: [{ id: 'c1', phone: '+77011234567' }], has_more: false };
  const { client, calls } = setup({ status: 200, body: page });
  const result = await client.contacts.list({ phone: '+77011234567', limit: 50, after: 'c0' });
  await client.contacts.list();
  await client.contacts.list({ limit: 5 });

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/contacts?phone=%2B77011234567&limit=50&after=c0`);
  assert.equal(calls[1].url, `${BASE}/contacts`);
  assert.equal(calls[2].url, `${BASE}/contacts?limit=5`);
  assert.equal(calls[0].body, undefined);
  assert.deepEqual(result, { data: page, error: null });
});

test('contacts.get encodes the id and answers the contact', async () => {
  const contact = { id: 'a/b', name: 'Asel', phone: null, consent: true };
  const { client, calls } = setup({ status: 200, body: contact });
  const result = await client.contacts.get('a/b');

  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/contacts/a%2Fb`);
  assert.deepEqual(result, { data: contact, error: null });
});

test('contacts.listMessages pages the conversation with a direction on each message', async () => {
  const page = {
    data: [
      { direction: 'outbound', id: 'm2', to: '+77011234567', status: 'read' },
      { direction: 'inbound', id: 'm1', from: '+77011234567' },
    ],
    has_more: true,
  };
  const { client, calls } = setup({ status: 200, body: page });
  const result = await client.contacts.listMessages('c/1', { limit: 50, after: 'm0' });
  await client.contacts.listMessages('c1');

  assert.equal(calls[0].url, `${BASE}/contacts/c%2F1/messages?limit=50&after=m0`);
  assert.equal(calls[1].url, `${BASE}/contacts/c1/messages`);
  assert.deepEqual(result.data.data.map((message) => message.direction), ['outbound', 'inbound']);
  assert.equal(result.data.has_more, true);
});

test('contacts.get answers the API error for an unknown id', async () => {
  const { client } = setup({ status: 404, body: { error: { code: 'not_found', message: 'No such contact.', request_id: 'req_1' } } });
  const result = await client.contacts.get('nope');

  assert.equal(result.data, null);
  assert.equal(result.error.code, 'not_found');
  assert.equal(result.error.status, 404);
  assert.equal(result.error.requestId, 'req_1');
});
