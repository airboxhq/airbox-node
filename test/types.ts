import { verifyWebhook, type UnknownWebhookEvent, type WebhookMode } from '../index.js';

const event = await verifyWebhook('', {});
const mode: WebhookMode | undefined = event.mode;
const id: string = event.id;

if (event.type === 'message.received') {
  const from: string | null = event.data.from;
  const userId: string | null = event.data.user_id;
  const username: string | null = event.data.username;
  const body: string | undefined = event.data.text?.body;
  const tapped: string | undefined = event.data.button_reply?.id;
  const answers: string | null | undefined = event.data.list_reply?.reply_to;
  const latitude: number | undefined = event.data.location?.latitude;
  const filename: string | null | undefined = event.data.document?.filename;
}

switch (event.type) {
  case 'message.received': {
    const from: string | null = event.data.from;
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
    const unknownId: string = unknown.id;
    const live: boolean = unknown.mode === ('live' satisfies WebhookMode);
    const data: unknown = unknown.data;
  }
}
