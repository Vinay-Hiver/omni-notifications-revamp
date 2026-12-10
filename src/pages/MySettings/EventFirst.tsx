// Approach 2: event first. One row per notification type; a Channels dropdown on each picks which inboxes it applies to.
// Option 1: grouped tables with In-app / Sound / Desktop checkbox columns.
// Option 2: a card per group; each row lists its channels as subtext, and an edit icon (on row hover) changes them.
import { useRef, useState, type RefObject } from 'react'
import { Table, type TableColumn } from '../../components/Table'
import { Checkbox } from '../../components/Checkbox'
import { Icon } from '../../icons'
import { Button } from '../../components/Button'
import { Popover } from '../../components/Popover'
import { Dropdown } from '../../components/Dropdown'
import { Tooltip } from '../../components/Tooltip'
import { CHANNEL_EVENTS, DELIVERY_METHODS, NOTIFICATION_EVENTS, getChannel, getChannelsForEvent, type ChannelId, type Delivery, type DeliveryMethod, type EventId } from './notificationsData'
import { SectionTitle, Tones, initialTones } from './NotificationParts'
import './EventFirst.css'

const GROUPS: { id: string; title: string; events: EventId[] }[] = [
  { id: 'conversations', title: 'Conversations', events: ['new-conversation', 'assigned-to-me', 'new-message-in-assigned'] },
  { id: 'alerts', title: 'Mentions and alerts', events: ['note-mention', 'sla-breach', 'pm-task-activity'] },
]

type Settings = Record<EventId, Delivery>
const initialSettings = (): Settings =>
  Object.fromEntries(Object.values(NOTIFICATION_EVENTS).map((e) => [e.id, { ...e.defaults }])) as Settings

const INTRO = 'Choose how each notification reaches you, and for which channels.'

type Channels = Record<EventId, ChannelId[]>
const initialChannels = (): Channels =>
  Object.fromEntries(Object.keys(NOTIFICATION_EVENTS).map((id) => [id, getChannelsForEvent(id as EventId)])) as Channels

/** Settings state shared by both options. */
function useEventSettings() {
  const [settings, setSettings] = useState<Settings>(initialSettings)
  const [channels, setChannels] = useState<Channels>(initialChannels)
  const set = (id: EventId, method: DeliveryMethod, on: boolean) =>
    setSettings((s) => ({ ...s, [id]: { ...s[id], [method]: on } }))
  const setEventChannels = (id: EventId, list: ChannelId[]) => setChannels((s) => ({ ...s, [id]: list }))
  return { settings, set, channels, setEventChannels }
}

const channelName = (id: ChannelId) => (getChannel(id)?.label ?? id).replace(/^For | Inbox$/g, '')

// Label rules from omni-notifications 02.html (channelLabel):
// - nothing picked: "Notifications off"
// - every channel picked, and the notification exists on every channel: "All channels"
// - otherwise spell the picked channels out in a fixed order: "Chat, Slack, SMS and WhatsApp"
//   (a notification limited to some channels always names them, even when all of them are picked)
const ALL = '__all'
const LABEL_ORDER: ChannelId[] = ['email', 'chat', 'slack', 'sms', 'voice', 'whatsapp']
function channelLabel(available: ChannelId[], picked: ChannelId[]) {
  if (picked.length === 0) return 'Notifications off'
  const unrestricted = LABEL_ORDER.every((c) => available.includes(c))
  if (unrestricted && picked.length === available.length) return 'All channels'
  const names = LABEL_ORDER.filter((c) => picked.includes(c)).map(channelName)
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Channel dropdown: a button naming the picked channels, opening a checkbox Dropdown (All channels, then each channel that has this event). */
function ChannelSelect({ event, value, onChange, buttonLabel, variant = 'secondary', editIcon = false, anchorRef }: {
  event: EventId; value: ChannelId[]; onChange: (v: ChannelId[]) => void
  /** Text on the button; defaults to the picked channels */
  buttonLabel?: string
  variant?: 'secondary' | 'ghost'
  /** An "Edit" text link instead of a labelled button (Event first - A) */
  editIcon?: boolean
  /** Element the menu opens under; defaults to the button. Pass a steady one so the menu doesn't move as the label changes. */
  anchorRef?: RefObject<HTMLElement | null>
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const available = getChannelsForEvent(event)
  const label = buttonLabel ?? channelLabel(available, value)
  const allOn = value.length === available.length
  const ordered = LABEL_ORDER.filter((c) => available.includes(c))
  return (
    <span ref={ref} className={editIcon ? `ef__edit${open ? ' ef__edit--open' : ''}` : 'my-settings__select ef__channels'}>
      {editIcon ? (
        // HOT has no link-style Button; a plain button styled with tokens stands in
        <button type="button" className="text-body-sm-medium ef__link" aria-haspopup="true" aria-expanded={open} aria-label={`Edit channels for ${NOTIFICATION_EVENTS[event].name}`} onClick={() => setOpen((o) => !o)}>Edit</button>
      ) : (
        <Button variant={variant} size="sm" iconRight={<Icon name="chevrondown" size={16} />} aria-label={`Channels for ${NOTIFICATION_EVENTS[event].name}: ${label}`} onClick={() => setOpen((o) => !o)}>{label}</Button>
      )}
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef ?? ref} placement={editIcon ? 'bottom-start' : 'bottom-end'}>
        {/* HOT Dropdown (checkbox). "All channels" is its first row; a divider follows it; the component has no dash state */}
        <div className={available.length > 1 ? 'ef__chan-menu ef__chan-menu--all' : 'ef__chan-menu'}>
        <Dropdown
          variant="checkbox"
          options={[
            ...(available.length > 1 ? [{ value: ALL, label: 'All channels' }] : []),
            ...ordered.map((c) => ({ value: c, label: channelName(c) })),
          ]}
          value={allOn ? [ALL, ...value] : value}
          onChange={(v) => {
            const next = (Array.isArray(v) ? v : [v]) as string[]
            const allTicked = next.includes(ALL)
            if (allTicked && !allOn) return onChange([...available])
            if (!allTicked && allOn) return onChange([])
            onChange(next.filter((x) => x !== ALL) as ChannelId[])
          }}
        />
        </div>
      </Popover>
    </span>
  )
}

/** Name only; notifications flagged with info in the data (PM tool task activity) explain themselves in a tooltip. */
function EventName({ id, regular = false }: { id: EventId; regular?: boolean }) {
  const e = NOTIFICATION_EVENTS[id]
  const info = CHANNEL_EVENTS.some((ce) => ce.event === id && ce.info)
  return (
    <span className="ef__name">
      <span className={`${regular ? 'text-body-md-regular' : 'text-body-md-medium'} ef__title`}>{e.name}</span>
      {info && (
        <Tooltip portal content={e.description}>
          <span className="notif__info"><Icon name="info" size={14} /></span>
        </Tooltip>
      )}
    </span>
  )
}

function TonesSection({ onSilentChange }: { onSilentChange: (silent: ChannelId[]) => void }) {
  const [tones, setTones] = useState(initialTones)
  return <Tones tones={tones} onChange={(id, t) => setTones((s) => ({ ...s, [id]: t }))} onSilentChange={onSilentChange} />
}

/* ---------- Option 1: grouped tables ---------- */

export function EventTables() {
  const { settings, set, channels, setEventChannels } = useEventSettings()
  // Sound checkbox is off-limits when every channel of the event plays no sound
  const [silent, setSilent] = useState<ChannelId[]>([])
  return (
    <>
      <section className="notif__section ef__section">
        <SectionTitle title="Notifications" text={INTRO} />
        {/* One sticky label row for every group (same column widths, so the labels sit over the checkboxes) */}
        <div className="notif__allrow ef__table">
          <Table
            aria-label="All notifications"
            rows={[] as { id: EventId }[]}
            columns={[
              { key: 'name', header: <span className="text-body-sm-medium ef__desc">All notifications</span> },
              { key: 'channels', width: 360, header: null },
              ...DELIVERY_METHODS.map((m) => ({ key: m.id, width: 70, header: <span className="ef__col">{m.label}</span> })),
            ]}
          />
        </div>
        {GROUPS.map((g) => {
          const columns: TableColumn<{ id: EventId }>[] = [
            { key: 'name', header: <span className="text-body-md-medium ef__title">{g.title}</span>, render: (r) => <EventName id={r.id} regular /> },
            {
              key: 'channels',
              // Wide enough for a spelled-out label like "Chat, Slack, SMS, Voice and WhatsApp"
              width: 360,
              header: null,
              render: (r) => <ChannelSelect event={r.id} value={channels[r.id]} onChange={(v) => setEventChannels(r.id, v)} />,
            },
            ...DELIVERY_METHODS.map((m) => ({
              key: m.id,
              width: 70,
              // Column names sit in the "All notifications" row at the top
              header: null,
              render: (r: { id: EventId }) => (
                <span className="ef__cell">
                  <Checkbox aria-label={`${m.label}: ${NOTIFICATION_EVENTS[r.id].name}`} checked={settings[r.id][m.id]} disabled={channels[r.id].length === 0 || (m.id === 'sound' && channels[r.id].every((c) => silent.includes(c)))} onChange={(e) => set(r.id, m.id, e.target.checked)} />
                </span>
              ),
            })),
          ]
          return (
            <div key={g.id} className="ef__table ef__group-table">
              <Table aria-label={g.title} columns={columns} rows={g.events.map((id) => ({ id }))} getRowId={(r) => r.id} />
            </div>
          )
        })}
      </section>
      <TonesSection onSilentChange={setSilent} />
    </>
  )
}

/* ---------- Channel subtext with a hover edit icon (used by Option 2) ---------- */

// Channel subtext, no "Channels:" label; the value says the scope ("name the exception"):
// none on → "Notifications off"; one on, or a one-channel notification → "Only Email";
// every channel it has → "All channels"; all but one → "All except WhatsApp"; otherwise → "Chat and Slack"
function exceptionLabel(available: ChannelId[], picked: ChannelId[]) {
  const names = (ids: ChannelId[]) => {
    const n = LABEL_ORDER.filter((c) => ids.includes(c)).map(channelName)
    return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`
  }
  const missing = available.filter((c) => !picked.includes(c))
  if (picked.length === 0) return 'Notifications off'
  if (available.length === 1 || picked.length === 1) return `Only ${names(picked)}`
  if (missing.length === 0) return 'All channels'
  if (missing.length === 1) return `All except ${channelName(missing[0])}`
  return names(picked)
}

/** The channel subtext, a dot, then the "Edit" link. The menu opens under the line's left edge, which stays put while the label changes. */
function ChannelLine({ id, value, delivery, onChange }: { id: EventId; value: ChannelId[]; delivery: Delivery; onChange: (v: ChannelId[]) => void }) {
  // Off when no channel is picked, or when In-app, Sound and Desktop are all unticked
  const off = value.length === 0 || !Object.values(delivery).some(Boolean)
  const lineRef = useRef<HTMLSpanElement>(null)
  return (
    <span ref={lineRef} className="ef__chanline">
      <span className="text-body-sm-regular ef__desc">{off ? 'Notifications off' : exceptionLabel(getChannelsForEvent(id), value)}</span>
      {/* A notification that only one channel has: nothing to choose, so no Edit */}
      {getChannelsForEvent(id).length > 1 && (
        <>
          <span className="text-body-sm-regular ef__desc ef__dot" aria-hidden>·</span>
          <ChannelSelect event={id} value={value} editIcon anchorRef={lineRef} onChange={onChange} />
        </>
      )}
    </span>
  )
}

/* ---------- Option 2: a card per group (canvas Look 2) ---------- */

// Each group is its own HOT Table, kept with its card chrome: grey header with the group name and In-app / Sound / Desktop,
// faint lines between rows. Group names use body/md/medium, notification names body/md/regular.
export function EventGroupCards() {
  const { settings, set, channels, setEventChannels } = useEventSettings()
  // Sound checkbox is off-limits when every channel of the event plays no sound
  const [silent, setSilent] = useState<ChannelId[]>([])
  return (
    <>
      <section className="notif__section ef__section ef__section--narrow ef__groupcards">
        <SectionTitle title="Notifications" text={INTRO} />
        {GROUPS.map((g) => {
          const columns: TableColumn<{ id: EventId }>[] = [
            {
              key: 'name',
              header: <span className="text-body-md-medium ef__title">{g.title}</span>,
              render: (r) => (
                <span className="ef__stack">
                  <EventName id={r.id} regular />
                  <ChannelLine id={r.id} value={channels[r.id]} delivery={settings[r.id]} onChange={(v) => setEventChannels(r.id, v)} />
                </span>
              ),
            },
            ...DELIVERY_METHODS.map((m) => ({
              key: m.id,
              width: 80,
              header: <span className="ef__col">{m.label}</span>,
              render: (r: { id: EventId }) => (
                <span className="ef__cell">
                  <Checkbox aria-label={`${m.label}: ${NOTIFICATION_EVENTS[r.id].name}`} checked={settings[r.id][m.id]} disabled={channels[r.id].length === 0 || (m.id === 'sound' && channels[r.id].every((c) => silent.includes(c)))} onChange={(e) => set(r.id, m.id, e.target.checked)} />
                </span>
              ),
            })),
          ]
          return (
            <div key={g.id} className="ef__card-table">
              <Table aria-label={g.title} columns={columns} rows={g.events.map((id) => ({ id }))} getRowId={(r) => r.id} />
            </div>
          )
        })}
      </section>
      <TonesSection onSilentChange={setSilent} />
    </>
  )
}
