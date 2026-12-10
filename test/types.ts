import { verifyWebhook, type UnknownWebhookEvent } from '../index.js';

const event = await verifyWebhook('', {});

if (event.type === 'message.received') {
  const from: string = event.data.from;
  const body: string | undefined = event.data.text?.body;
}

switch (event.type) {
  case 'message.received': {
    const from: string = event.data.from;
    break;
  }
  case 'message.status':
  case 'message.refused': {
    const status: string = event.data.status;
    break;
  }
  case 'channel.updated': {
    const status: string = event.data.status;
    break;
  }
  case 'webhook.test': {
    const message: string = event.data.message;
    break;
  }
  default: {
    const unknown = event as UnknownWebhookEvent;
    const type: string = unknown.type;
    const data: unknown = unknown.data;
  }
}
