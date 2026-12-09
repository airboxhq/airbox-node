# Airbox Node.js SDK

Send WhatsApp and Instagram messages with [Airbox](https://airboxhq.dev) from Node.js: one REST API for both.

The [docs](https://airboxhq.dev/docs) cover every call, and [llms-full.txt](https://airboxhq.dev/llms-full.txt) gives a coding agent the whole API in one file.

## Install

```bash
npm install @airboxhq/api
```

Node.js 18 or newer. No dependencies.

## Make the client

```js
import { Airbox } from "@airboxhq/api";

const client = new Airbox(process.env.AIRBOX_API_KEY);
```

A test key sends to the simulator, so you can try every call before connecting a number.

## Messages

```js
const { data, error } = await client.messages.sendText({
  to: "+77011234567",
  body: "Your order is ready",
}, { idempotencyKey: "order-1042" });

if (error) {
  throw new Error(`${error.code}: ${error.message} (${error.requestId})`);
}

const { data: message } = await client.messages.get(data.id);
console.log(message.status);
```

The channel is `auto` unless you set it, so a reply goes out on the channel the customer last wrote on. The same
`idempotencyKey` within 24 hours never sends twice.

There is a call for each type: `sendText`, `sendImage`, `sendVideo`, `sendAudio` and `sendVoice`. Files go by `url`
or by `mediaId`.

```js
await client.messages.sendImage({ to: "+77011234567", url: "https://example.com/menu.jpg", caption: "Our menu" });
```

`messages.send(params)` still takes the full body, as in 0.1.0.

## Templates

```js
const { data: templates } = await client.templates.list();

await client.templates.send("order_ready", {
  to: "+77011234567",
  language: "ru",
  parameters: ["Asel", "1042"],
});
```

`parameters` is a list for numbered placeholders or a map for named ones. Templates go out on WhatsApp.

## Media

```js
import { readFile, writeFile } from "node:fs/promises";

const { data: media } = await client.media.upload(await readFile("voice.ogg"), {
  filename: "voice.ogg",
  contentType: "audio/ogg",
});

await client.messages.sendVoice({ to: "+77011234567", mediaId: media.id });

const { data: bytes } = await client.media.download(media.id);
await writeFile("copy.ogg", bytes);
```

`upload` takes a `Blob`, a `Buffer` or a `Uint8Array`. The channel is `whatsapp` unless you set it.

## Contacts

```js
const { data: page } = await client.contacts.list({ phone: "+77011234567" });
console.log(page.data, page.has_more);

const { data: contact } = await client.contacts.get(page.data[0].id);

const { data: conversation } = await client.contacts.listMessages(contact.id, { limit: 50 });
console.log(conversation.data.map((message) => message.direction));

await client.contacts.grantConsent("+77011234567");
await client.contacts.withdrawConsent("+77011234567");
```

`list` and `listMessages` answer a page, `{ data, has_more }`, newest first for messages. Pass the `id` of the last
item as `after` to get the next page, and `limit` (1 to 100) to size it. Params you leave out are not sent.

## Channels

```js
const { data: channels } = await client.channels.list();
console.log(channels.map((channel) => `${channel.channel}: ${channel.status}`));
```

## Test

```js
await client.test.inbound({ from: "+77011234567", text: { body: "Hello!" }, name: "Asel" });
```

Writes to your workspace as a customer. Only a test key may call it.

## Errors

Calls never throw on a refusal. They answer `{ data: null, error }`, with the API's own `code` and the `requestId` to
quote to support.

```js
const { data, error } = await client.media.download("med_missing");
if (error) console.log(error.code, error.status);
```

## License

MIT
