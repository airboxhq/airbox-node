import { Airbox, AirboxAccount, verifyWebhook, type UnknownWebhookEvent, type WebhookMode } from '../index.js';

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
  const storyId: string | undefined = event.data.reply_to?.id;
  const storyUrl: string | null | undefined = event.data.reply_to?.url;
  const editedAt: string | null = event.data.edited_at;
}

switch (event.type) {
  case 'message.received': {
    const from: string | null = event.data.from;
    break;
  }
  case 'message.reaction': {
    const messageId: string | null = event.data.message_id;
    const emoji: string = event.data.emoji;
    const action: 'added' | 'removed' = event.data.action;
    const reactedAt: string = event.data.reacted_at;
    break;
  }
  case 'message.edited': {
    const text: string = event.data.text;
    const count: number = event.data.edit_count;
    const editedAt: string = event.data.edited_at;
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

const client = new Airbox('abx_test_x');
const reacted = await client.test.inbound({ from: '+7701', type: 'reaction', reaction: { messageId: 'm1', emoji: '👍' } });
const reactedAction: 'added' | 'removed' | undefined = reacted.data?.action;
const edited = await client.test.inbound({ from: '+7701', type: 'edit', edit: { messageId: 'm1', text: 'New' } });
const editCount: number | undefined = edited.data?.edit_count;
const text = await client.test.inbound({ from: '+7701', text: { body: 'Hi' }, replyTo: { type: 'story', id: 's1' } });
const replyTo: 'story' | undefined = text.data?.reply_to?.type;

const created = await client.connectLink.create({ language: 'ru', phone: { displayName: 'Smile', category: 'HEALTH', description: 'Clinic' } }, { idempotencyKey: 'k' });
const linkUrl: string | undefined = created.data?.url;
const connected: Array<'whatsapp' | 'instagram'> | undefined = created.data?.connected_channels;
const current = await client.workspace.get();
const claimBy: string | null | undefined = current.data?.claim_by;
const stepDone: boolean | undefined = current.data?.to_go_live[0]?.done;

const account = new AirboxAccount('abx_acct_x');
const me = await account.get();
const workspaceCount: number | undefined = me.data?.workspaces;
const hook: string | null | undefined = me.data?.webhook.url;
const made = await account.workspaces.create('Smile', { idempotencyKey: 'k' });
const liveKey: string | undefined = made.data?.keys?.live.key;
const listed = await account.workspaces.list();
const live: boolean | undefined = listed.data?.[0]?.live;
const detail = await account.workspaces.get('w1');
const channelStatus: string | undefined = detail.data?.channels[0]?.status;
const accountLink = await account.connectLink.create('w1', { business: { id: '123456' } });
const accountLinkUrl: string | undefined = accountLink.data?.url;
const revoked = await account.connectLink.revoke('w1');
const nothing: null | undefined = revoked.data;
const channelList = await client.channels.list();
const freeReplies = channelList.data?.[0]?.health?.free_replies;
const freeUsed: number | undefined = freeReplies?.used;
const freeRunsOut: string | null | undefined = freeReplies?.runs_out_on;
const unverified: string | null | undefined = channelList.data?.[0]?.health?.reasons[0]?.cause;
