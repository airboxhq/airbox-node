# Airbox Node.js SDK

WhatsApp and Instagram messages through one REST API, from Node.js.

> Early release (0.1.0): sending and reading messages. Media, templates, consent and channels come next.

## Install

```bash
npm install @airboxhq/api
```

Node.js 18 or newer. No dependencies.

## Send a message

```js
import { Airbox } from "@airboxhq/api";

const client = new Airbox(process.env.WHATSAPP_API_KEY);

const { data, error } = await client.messages.send({
  to: "+77011234567",
  channel: "whatsapp",
  type: "text",
  text: { body: "Your order is ready" },
}, { idempotencyKey: "order-1042" });

if (error) {
  throw new Error(`${error.code}: ${error.message} (${error.requestId})`);
}

console.log(data);
```

A test key sends to the simulator, so you can try every call before connecting a number.

## Read a message back

```js
const { data: message } = await client.messages.get(data.id);
console.log(message.status);
```

## Errors

Calls never throw on a refusal. They answer `{ data: null, error }`, with the API's own `code` and the `requestId` to
quote to support.

## License

MIT
