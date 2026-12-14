/**
 * Notifications database for My Settings → Notification settings.
 *
 * Three tables:
 *   1. NOTIFICATION_CHANNELS – one row per inbox type (Email, Chat, ...).
 *   2. NOTIFICATION_EVENTS   – one row per event type, shared across channels.
 *   3. CHANNEL_EVENTS        – which event shows on which channel, its wording
 *                              there and its order. This is the table to edit.
 *
 * To add an event: add its id to EventId, add a row to NOTIFICATION_EVENTS,
 * then add a CHANNEL_EVENTS row for every channel it applies to.
 * To add a channel: add its id to ChannelId, add a row to
 * NOTIFICATION_CHANNELS, then add its CHANNEL_EVENTS rows.
 */

import type { IconName } from '../../icons';

export type ChannelId = 'email' | 'chat' | 'slack' | 'whatsapp' | 'sms' | 'voice';

export type EventId =
  | 'new-conversation'
  | 'assigned-to-me'
  | 'new-message-in-assigned'
  | 'note-mention'
  | 'sla-breach'
  | 'pm-task-activity';

export type EventCategory = 'inbound' | 'assignment' | 'collaboration' | 'sla' | 'integration';

export type ToneId = 'chime' | 'pop' | 'ping' | 'bell' | 'knock' | 'tick';

export interface Tone {
  id: ToneId;
  label: string;
}

/** The 6 tones from the PRD. Tones are set per channel, never per event. */
export const TONES: Tone[] = [
  { id: 'chime', label: 'Chime' },
  { id: 'pop',   label: 'Pop' },
  { id: 'ping',  label: 'Ping' },
  { id: 'bell',  label: 'Bell' },
  { id: 'knock', label: 'Knock' },
  { id: 'tick',  label: 'Tick' },
];

/** How a notification reaches the agent. Each is a checkbox per event. */
export type DeliveryMethod = 'bell' | 'sound' | 'desktop';

export const DELIVERY_METHODS: { id: DeliveryMethod; label: string }[] = [
  { id: 'bell',    label: 'In-app' },
  { id: 'sound',   label: 'Sound' },
  { id: 'desktop', label: 'Desktop' },
];

export type Delivery = Record<DeliveryMethod, boolean>;

export interface NotificationChannel {
  id: ChannelId;
  /** Section title, e.g. "For Email Inbox". */
  label: string;
  /** Name from ICONS.md. */
  icon: IconName;
  order: number;
  /** Shows an info icon next to the title. Tooltip text still to be written. */
  info?: string | true;
  /** Tone played by this channel until the user picks another. */
  defaultTone: ToneId;
  /** Real-time channel: its notifications never show in the In-app panel, so In-app is off and disabled. */
  realtime?: boolean;
}

export interface NotificationEvent {
  id: EventId;
  /** Unified name (PRD), used by the event-first versions. */
  name: string;
  /** Finishes "Notify me when …" (Event first - B). */
  when: string;
  category: EventCategory;
  description: string;
  /** Starting In-app/Sound/Desktop on every channel. */
  defaults: Delivery;
}

export interface ChannelEvent {
  channel: ChannelId;
  event: EventId;
  /** Wording shown on that channel (without the trailing colon). */
  label: string;
  /** Finishes "Notify me when …" (Channel first). */
  when: string;
  order: number;
  /** Shows an info icon next to the label. Tooltip text still to be written. */
  info?: string | true;
}

export const NOTIFICATION_CHANNELS: NotificationChannel[] = [
  { id: 'email',    label: 'For Email Inbox',    icon: 'emailinbox', order: 1, defaultTone: 'chime' },
  { id: 'chat',     label: 'For Chat Inbox',     icon: 'chatinbox',  order: 2, defaultTone: 'pop', realtime: true, info: true },
  { id: 'slack',    label: 'For Slack Inbox',    icon: 'slack',      order: 3, defaultTone: 'knock', realtime: true, info: true },
  { id: 'whatsapp', label: 'For WhatsApp Inbox', icon: 'whatsapp',   order: 4, defaultTone: 'ping', realtime: true, info: true },
  { id: 'sms',      label: 'For SMS Inbox',      icon: 'sms',        order: 5, defaultTone: 'tick', realtime: true, info: true },
  { id: 'voice',    label: 'For Voice Inbox',    icon: 'voice',      order: 6, defaultTone: 'bell' },
];

export const NOTIFICATION_EVENTS: Record<EventId, NotificationEvent> = {
  'new-conversation': {
    id: 'new-conversation',
    name: 'New conversation received',
    when: 'A new conversation is received',
    category: 'inbound',
    description: 'A new conversation arrives in the inbox.',
    defaults: { bell: true, sound: false, desktop: false },
  },
  'assigned-to-me': {
    id: 'assigned-to-me',
    name: 'Assigned to me',
    when: 'A conversation is assigned to me',
    category: 'assignment',
    description: 'A conversation is assigned to the current user.',
    defaults: { bell: true, sound: true, desktop: false },
  },
  'new-message-in-assigned': {
    id: 'new-message-in-assigned',
    name: 'New message in a conversation assigned to me',
    when: 'A new message arrives in a conversation already assigned to me',
    category: 'assignment',
    description: 'The customer replies in a conversation already assigned to the current user.',
    defaults: { bell: true, sound: true, desktop: false },
  },
  'note-mention': {
    id: 'note-mention',
    name: 'Notes mentioning me',
    when: 'Someone mentions me in a note',
    category: 'collaboration',
    description: 'A teammate @mentions the current user in a note.',
    defaults: { bell: true, sound: false, desktop: false },
  },
  'sla-breach': {
    id: 'sla-breach',
    name: 'SLA breaches',
    when: 'An SLA is breached',
    category: 'sla',
    description: 'A conversation breaches an SLA policy.',
    defaults: { bell: true, sound: false, desktop: false },
  },
  'pm-task-activity': {
    id: 'pm-task-activity',
    name: 'PM tool task activity',
    when: 'There is activity on a linked PM tool task',
    category: 'integration',
    description: 'Activity on a linked project-management tool task.',
    defaults: { bell: true, sound: false, desktop: false },
  },
};

export const CHANNEL_EVENTS: ChannelEvent[] = [
  // Email
  { channel: 'email', event: 'new-conversation', label: 'New conversation received', when: 'A new conversation is received', order: 1 },
  { channel: 'email', event: 'assigned-to-me',   label: 'Email assigned to me', when: 'An email is assigned to me',      order: 2 },
  { channel: 'email', event: 'note-mention',     label: 'Notes mentioning me', when: 'Someone mentions me in a note',       order: 3 },
  { channel: 'email', event: 'sla-breach',       label: 'SLA Breaches', when: 'An SLA is breached',              order: 4 },
  { channel: 'email', event: 'pm-task-activity', label: 'PM tool task activity', when: 'There is activity on a linked PM tool task',     order: 5, info: true },

  // Chat
  { channel: 'chat', event: 'new-conversation',        label: 'New chat received', when: 'A new chat is received',                     order: 1 },
  { channel: 'chat', event: 'assigned-to-me',          label: 'Chat assigned to me', when: 'A chat is assigned to me',                   order: 2 },
  { channel: 'chat', event: 'new-message-in-assigned', label: 'New message in a chat already assigned to me', when: 'A new message arrives in a chat assigned to me', order: 3 },
  { channel: 'chat', event: 'sla-breach',              label: 'SLA Breaches', when: 'An SLA is breached',                          order: 4 },

  // Slack
  { channel: 'slack', event: 'new-conversation',        label: 'New conversation created', when: 'A new conversation is created',                             order: 1 },
  { channel: 'slack', event: 'assigned-to-me',          label: 'Conversation assigned to me', when: 'A conversation is assigned to me',                          order: 2 },
  { channel: 'slack', event: 'new-message-in-assigned', label: 'New message in a conversation already assigned to me', when: 'A new message arrives in a conversation assigned to me', order: 3 },
  { channel: 'slack', event: 'sla-breach',              label: 'SLA breach', when: 'An SLA is breached',                                           order: 4 },

  // WhatsApp
  { channel: 'whatsapp', event: 'new-conversation',        label: 'New conversation created', when: 'A new conversation is created',                             order: 1 },
  { channel: 'whatsapp', event: 'assigned-to-me',          label: 'Conversation assigned to me', when: 'A conversation is assigned to me',                          order: 2 },
  { channel: 'whatsapp', event: 'new-message-in-assigned', label: 'New message in a conversation already assigned to me', when: 'A new message arrives in a conversation assigned to me', order: 3 },
  { channel: 'whatsapp', event: 'sla-breach',              label: 'SLA Breaches', when: 'An SLA is breached',                                         order: 4 },

  // SMS
  { channel: 'sms', event: 'new-conversation',        label: 'New conversation created', when: 'A new conversation is created',                             order: 1 },
  { channel: 'sms', event: 'assigned-to-me',          label: 'Conversation assigned to me', when: 'A conversation is assigned to me',                          order: 2 },
  { channel: 'sms', event: 'new-message-in-assigned', label: 'New message in a conversation already assigned to me', when: 'A new message arrives in a conversation assigned to me', order: 3 },
  { channel: 'sms', event: 'sla-breach',              label: 'SLA Breaches', when: 'An SLA is breached',                                         order: 4 },

  // Voice
  { channel: 'voice', event: 'note-mention', label: 'Notes mentioning me', when: 'Someone mentions me in a note', order: 1 },
  { channel: 'voice', event: 'sla-breach',   label: 'SLA Breaches', when: 'An SLA is breached',        order: 2 },
];

/* ---------- Queries ---------- */

export const getChannels = (): NotificationChannel[] =>
  [...NOTIFICATION_CHANNELS].sort((a, b) => a.order - b.order);

export const isRealtime = (id: ChannelId): boolean =>
  !!NOTIFICATION_CHANNELS.find((c) => c.id === id)?.realtime;

/** In-app is unavailable for real-time channels, except SLA breaches, which are always worth showing. */
export const noInApp = (channel: ChannelId, event: EventId): boolean =>
  isRealtime(channel) && event !== 'sla-breach';

export const getChannel = (id: ChannelId): NotificationChannel | undefined =>
  NOTIFICATION_CHANNELS.find((c) => c.id === id);

/** Events for one channel, in display order, joined with the shared event row. */
export const getChannelEvents = (channel: ChannelId) =>
  CHANNEL_EVENTS.filter((ce) => ce.channel === channel)
    .sort((a, b) => a.order - b.order)
    .map((ce) => ({ ...ce, definition: NOTIFICATION_EVENTS[ce.event] }));

/** Channels that support one event, e.g. every channel with SLA breach. */
export const getChannelsForEvent = (event: EventId): ChannelId[] =>
  CHANNEL_EVENTS.filter((ce) => ce.event === event).map((ce) => ce.channel);
