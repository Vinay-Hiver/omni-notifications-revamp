import type { ConversationCardSla, ConversationCardTag, ConversationChannel } from '../../components/ConversationCard'
import type { CustomFieldValue } from '../../patterns/RightPanel'

/**
 * THE DATA OF THE HOME PAGE. Change this file to change the prototype; the page itself (HomePage.tsx) does not need to change.
 *
 * - `inboxes`: the inboxes in the sidebar, in order. Delete one to remove it. A channel is one of chat, whatsapp, sms, slack, email, voice.
 *   A channel can have several inboxes: give each a unique `id` and its own `label` and conversations (unique conversation ids too).
 * - Each inbox has `conversations`. Every conversation has a customer `name`, a `date` for its card and its `messages`, oldest first.
 *   The card's second line always shows the latest message (a message you sent shows with the reply arrow).
 * - `customFields`: the fields in the "Custom fields" section of the right panel. A `kind` is text, number or date.
 *   Keep a date as "YYYY-MM-DD". Leave `value` out for an empty field.
 */

/** One message in a conversation. */
export type HomeMessage = {
  from: 'customer' | 'agent'
  text: string
  /** The time shown on the message, for example "Nov 12, 10:05 AM". */
  time: string
  /** WhatsApp only, on an agent message: sent, delivered or read (ticks). */
  status?: 'sent' | 'delivered' | 'read'
  /** Slack only: the reactions on the message, for example { '👍': 2 }. */
  reactions?: Record<string, number>
}

export type HomeConversation = {
  /** Unique across the whole page, for example "sms-1". */
  id: string
  /** The customer's name, on the card and the conversation. */
  name: string
  /** The date or time on the card, for example "Nov 12" or "09:20 AM". */
  date: string
  /** Oldest first. Voice conversations have no messages. */
  messages: HomeMessage[]
  /** Starts unread: a blue dot and a bolder card until it is opened. */
  unread?: boolean
  /** SLA pills on the card, for example [{ kind: 'frt', status: 'overdue' }]. */
  sla?: ConversationCardSla[]
  /** Tags on the card, for example [{ label: 'High', color: 'red' }]. */
  tags?: ConversationCardTag[]
  /** Where the conversation stands: open (default), pending or closed. */
  status?: 'open' | 'pending' | 'closed'
  /** How many more tags there are than shown ("+2"). */
  moreCount?: number
  /** Email only: the subject of the email conversation. */
  subject?: string
  /** Email only: the customer's address. */
  email?: string
  /** Slack only: the Slack channel the conversation is in, without the "#". */
  slackChannel?: string
  /** Voice only: whether the call was incoming or outgoing. */
  call?: 'incoming' | 'outgoing'
}

export type HomeInbox = {
  /** Only needed when a channel has several inboxes: a unique id for each, for example `email-2`. Leave out for the first or only one. */
  id?: string
  channel: ConversationChannel
  /** The name in the sidebar, for example "Website Chat". */
  label: string
  conversations: HomeConversation[]
}

export type HomeData = {
  inboxes: HomeInbox[]
  customFields: CustomFieldValue[]
}

const customer = (text: string, time: string): HomeMessage => ({ from: 'customer', text, time })
const agent = (text: string, time: string, status?: HomeMessage['status']): HomeMessage => ({ from: 'agent', text, time, status })
const frt: ConversationCardSla[] = [{ kind: 'frt', status: 'overdue' }]
const high: ConversationCardTag[] = [{ label: 'High', color: 'red' }, { label: 'Billing', color: 'lightBlue' }]
const low: ConversationCardTag[] = [{ label: 'Low', color: 'green' }]

/** The example data the starter page shows. */
export const homeData: HomeData = {
  inboxes: [
    {
      channel: 'email', label: 'Email',
      conversations: [
        { id: 'email-1', name: 'Kavya Reddy', date: 'Nov 12', subject: 'Charged twice for my renewal', email: 'kavya.reddy@example.com', sla: frt, tags: high, messages: [customer('Hi Support,\n\nI was charged twice for my annual renewal this month. Could you check invoice #4821 and refund the extra charge?\n\nThanks,\nKavya', 'Nov 12, 09:20 AM'), agent('Hello Kavya,\n\nThanks for flagging this. I can see the duplicate charge and have started a refund for it.\n\nBest,\nAarav', 'Nov 12, 09:45 AM'), customer('Thank you. How long will the refund take to show up?', 'Nov 12, 10:02 AM')] },
        { id: 'email-2', name: 'Noah Bennett', date: 'Nov 12', subject: 'Cannot reset my password', email: 'noah.bennett@example.com', unread: true, messages: [customer('Hello,\n\nThe password reset link I receive expires before I can use it. Could you help me get back into my account?\n\nNoah', 'Nov 12, 08:10 AM')] },
        { id: 'email-3', name: 'Grace Miller', date: 'Nov 11', subject: 'Adding seats to our plan', email: 'grace.miller@example.com', tags: low, status: 'pending', messages: [customer('Hi team,\n\nWe are growing and need five more seats. Can these be added to our current plan mid-cycle?\n\nGrace', 'Nov 11, 02:15 PM'), agent('Hi Grace,\n\nYes, seats can be added anytime and are billed pro rata. I have sent you a quote to confirm.\n\nBest,\nAarav', 'Nov 11, 03:00 PM')] },
      ],
    },
    {
      channel: 'chat', label: 'Website Chat',
      conversations: [
        { id: 'chat-1', name: 'Arjun Menon', date: 'Nov 12', sla: frt, tags: high, messages: [customer('My dashboard is showing the wrong numbers since this morning', 'Nov 12, 10:01 AM'), agent('Thanks for reaching out. Let me take a look at your account.', 'Nov 12, 10:03 AM')] },
        { id: 'chat-2', name: 'Olivia Hayes', date: 'Nov 12', unread: true, messages: [customer('Hi, how do I export my reports as CSV?', 'Nov 12, 09:40 AM')] },
        { id: 'chat-3', name: 'Ethan Cole', date: '09:20 AM', tags: low, messages: [customer('Is there a mobile app?', 'Nov 12, 09:18 AM'), agent('Yes! It is on both the App Store and Google Play.', 'Nov 12, 09:20 AM'), customer('Great, thanks!', 'Nov 12, 09:21 AM')] },
      ],
    },
  ],
  customFields: [],
}
