# Airbox Node.js SDK

Send WhatsApp and Instagram messages with [Airbox](https://airboxhq.dev) from Node.js: one REST API for both.

The [docs](https://airboxhq.dev/docs) cover the API, [this SDK's page](https://airboxhq.dev/docs/sdks/node) shows every call in it with its endpoint, and [llms-full.txt](https://airboxhq.dev/llms-full.txt) gives a coding agent the whole API in one file.

Start with the [quickstart](https://airboxhq.dev/docs/quickstart), test it on the simulator with [test mode](https://airboxhq.dev/docs/test-mode), and read [going live](https://airboxhq.dev/docs/going-live) before a client sends real messages.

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

See [Sending messages](https://airboxhq.dev/docs/sending).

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

`to` takes a phone in E.164, a WhatsApp `user_id` such as `KZ.13491208655302741918` or an Instagram id. A WhatsApp
customer who shares no number has `from: null` on their message and a `user_id` to answer by:

```js
await client.messages.sendText({ to: message.user_id, body: "Thanks, we got it" });
```

A `user_id` that has not written yet gets `recipient_unknown`, and a message that needs a phone, such as an
authentication template, gets `phone_required`.

There is a call for each type: `sendText`, `sendImage`, `sendVideo`, `sendAudio`, `sendVoice`, `sendDocument`,
`sendButtons`, `sendList` and `sendLocation`. Files go by `url` or by `mediaId`.

```js
await client.messages.sendImage({ to: "+77011234567", url: "https://example.com/menu.jpg", caption: "Our menu" });

await client.messages.sendDocument({ to: "+77011234567", url: "https://example.com/1042.pdf", filename: "invoice-1042.pdf" });

await client.messages.sendButtons({
  to: "+77011234567",
  body: "Your order is ready. When will you pick it up?",
  options: [
    { id: "pickup-today", title: "Today" },
    { id: "pickup-tomorrow", title: "Tomorrow" },
  ],
});
```

A tap comes back in `message.received` as `button_reply`, with your `id` and the message it answers in `reply_to`. A
list sent with `sendList` comes back the same way as `list_reply`. Lists and locations go on WhatsApp only.

`messages.send(params)` still takes the full body, as in 0.1.0.

## Templates

See [Templates](https://airboxhq.dev/docs/templates).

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

See [Media](https://airboxhq.dev/docs/media).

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

## Webhooks

See [Webhooks](https://airboxhq.dev/docs/webhooks).

Airbox calls your webhook when a customer writes, a message changes status or a channel changes. Check each call
before you trust it. `verifyWebhook` needs no API key, only the signing secret of the webhook, which starts with
`whsec_`. Set it as `AIRBOX_WEBHOOK_SECRET` or pass it as the third argument.

```js
import express from "express";
import { verifyWebhook, WebhookVerificationError } from "@airboxhq/api";

const app = express();

app.post("/airbox/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  let event;

  try {
    event = await verifyWebhook(req.body, req.headers);
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      return res.sendStatus(400);
    }

    throw error;
  }

  if (event.type === "message.received") {
    console.log(event.data.from, event.data.text?.body);
  }

  res.sendStatus(200);
});
```

Pass the raw body exactly as it arrived. A body parsed and written again as JSON no longer matches the signature.
`headers` is a plain object, a `Headers` or a `Map`. `client.webhooks.verify(...)` takes the same arguments.

A webhook that does not verify throws `WebhookVerificationError`, so answer 400. A missing or invalid secret throws a
plain `Error`, because that is a mistake in your setup. A timestamp more than 300 seconds from your clock is refused.
Pass `{ tolerance: 600 }` as the fourth argument to change it.

The event is `{ id, type, mode, timestamp, workspace, data }`. `id` is the `webhook-id` header, the same on every
retry, so skip an id you have handled. `mode` is `'test'` for the simulator and the test event, `'live'` for real
channels, so one address can hear both. It is missing on events sent before 12 December 2026. The
types:

- `message.received`: `data` is an `InboundMessage`.
- `message.reaction`: `data` is a `Reaction`.
- `message.edited`: `data` is an `Edit`.
- `message.status` and `message.refused`: `data` is a `Message`.
- `channel.updated`: `data` is a `Channel`.
- `webhook.test`: `data` is `{ message }`.

A type this version does not know comes back as it is, with `data` untouched, so a new event never breaks your
receiver. In TypeScript, checking `type` narrows `data`, and a newer type reaches only a `switch`'s `default`, where
`event as UnknownWebhookEvent` reads it. It runs in Node, Bun, Deno, Cloudflare Workers and the Next.js Edge runtime. The
[webhook docs](https://airboxhq.dev/docs/webhooks) list every event.

To try a receiver on your computer, the [Airbox CLI](https://github.com/airboxhq/cli) forwards your workspace's test
events to it, signed as Airbox signs them. It takes a test key from `AIRBOX_API_KEY` and saves the listen secret as
`AIRBOX_WEBHOOK_SECRET` in `.env`:

```bash
npx -y @airboxhq/cli webhooks listen --forward-to http://localhost:3000/airbox/webhook
```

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

See [Channels](https://airboxhq.dev/docs/channels).

On a WhatsApp number, `health.free_replies` holds the month's free replies: `used`, `limit`, `month`, `runs_out_on` and `as_of`. It is `null` until Meta has sent the month's figures.

```js
const { data: channels } = await client.channels.list();
console.log(channels.map((channel) => `${channel.channel}: ${channel.status}`));
```

## Test

See [Test mode](https://airboxhq.dev/docs/test-mode).

```js
await client.test.inbound({ from: "+77011234567", text: { body: "Hello!" }, name: "Asel" });
```

Writes to your workspace as a customer. Only a test key may call it. With `type: "button_reply"` and
`buttonReply: { id, title }` it taps the last buttons the test key sent that number, and `listReply` and `location`
work the same way. `type: "reaction"` with `reaction: { messageId, emoji, action }` answers a `Reaction`, `type: "edit"` with
`edit: { messageId, text }` an `Edit`, and `replyTo: { type: "story", id, url }` on a text makes it a story reply.

A message from Instagram can answer a story, so `reply_to` on an `InboundMessage` is `{ type: "story", id, url }` or
`null`, and `edited_at` is when the customer last edited it, `null` when they never did.

## Connect link

See [Connecting a client](https://airboxhq.dev/docs/connecting).

```js
const { data: link } = await client.connectLink.create(
  {
    language: "en",
    phone: { displayName: "Smile Clinic", category: "HEALTH", description: "Dental clinic in Almaty" },
    business: { name: "Smile Clinic LLP", email: "hello@smile.kz", website: "https://smile.kz", country: "KZ" },
  },
  { idempotencyKey: "client-1042" },
);
console.log(link.url, link.expires_at, link.connected_channels);

const { data: open } = await client.connectLink.get();
await client.connectLink.revoke();
```

Send the `url` to your client. They connect WhatsApp and Instagram on that page, and `channel.updated` tells you when a
channel connects. The link works for 7 days and replaces the open one. It needs a live key. `get` answers `not_found`
when no link is open, and `revoke` answers `{ data: null, error: null }`. The same `idempotencyKey` within 24 hours
returns the first link. Meta takes `phone.displayName`, `phone.category` and `phone.description` together, so send all
three or none.

## Workspace

See [Clients and workspaces](https://airboxhq.dev/docs/workspaces).

```js
const { data } = await client.workspace.get();
console.log(data.workspace.name, data.live, data.to_go_live.filter((step) => !step.done));
```

The workspace the key works in and the steps left before it goes live.

## Account key

An account key, `abx_acct_...`, sets up workspaces and their connect links for your clients. It sends no messages.
`AirboxAccount` takes it and `Airbox` refuses it, the other way round for a workspace key.

While the wallet is on, `get()` also returns `balance`: `amount` in the currency's minor units, and `currency`, such as `KZT`. Without the wallet it is absent.

```js
import { AirboxAccount } from "@airboxhq/api";

const account = new AirboxAccount(process.env.AIRBOX_ACCOUNT_KEY);

const { data: me } = await account.get();
const { data: workspaces } = await account.workspaces.list();
const { data: workspace } = await account.workspaces.get(workspaces[0].id);

const { data: created } = await account.workspaces.create("Smile Clinic", { idempotencyKey: "client-1042" });
console.log(created.keys.live.key, created.keys.test.key);

const { data: link } = await account.connectLink.create(created.id, { language: "en" }, { idempotencyKey: "client-1042" });
await account.connectLink.get(created.id);
await account.connectLink.revoke(created.id);
```

`keys` holds the workspace's live and test keys, shown this once. A retry with the same `idempotencyKey` and name makes no
second workspace and answers it without `keys`, so keep the keys from the first answer. The connect link takes the same
params and answers the same `ConnectLink` as the workspace client, with no live key needed first.

## Errors

See [Errors and retries](https://airboxhq.dev/docs/errors-retries).

Calls never throw on a refusal. They answer `{ data: null, error }`, with the API's own `code` and the `requestId` to
quote to support. A workspace key on an account call answers `account_key_required`, and an account key on a
workspace call `workspace_key_required`.

```js
const { data, error } = await client.media.download("med_missing");
if (error) console.log(error.code, error.status);
```

## License

MIT
