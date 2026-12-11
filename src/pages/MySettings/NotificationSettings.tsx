// Notification settings: one page per approach (/approach-1 … -4). Top right: the approach switcher, plus Option tabs when an approach has more than one.
// 1 Channel first; 2 Event first - A (group cards); 3 Event first - B and 4 Hybrid (tables, ./EventFirst.tsx). Notification settings (./Hybrid.tsx) sits on top of all four and greys out switched-off columns.
// Data: ./notificationsData.ts. Each event only has In-app / Sound / Desktop checkboxes; tones are set in the Sound modal.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Tabs } from '../../components/Tabs'
import { Table, type TableColumn } from '../../components/Table'
import { Checkbox } from '../../components/Checkbox'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons'
import { PageBar } from '../SharedInboxes/SharedInboxesPage'
import {
  DELIVERY_METHODS, NOTIFICATION_EVENTS,
  getChannelEvents, getChannels,
  type ChannelId, type Delivery, type DeliveryMethod, type EventId,
} from './notificationsData'
import { SectionTitle } from './NotificationParts'
import { EventTables, EventGroupCards, type DeliveryLock } from './EventFirst'
import { ApproachSwitcher } from './ApproachSwitcher'
import { HybridSettings, type Methods } from './Hybrid'
import './NotificationSettings.css'

export type Approach = 1 | 2 | 3 | 4
type Key = `${ChannelId}:${EventId}`
type Settings = Record<Key, Delivery>

/** Options per approach; Option tabs show only when an approach has more than one. Hybrid (4): Event first - B tables, columns linked to the switches. */
const OPTIONS: Record<Approach, { value: string; label: string; render: (lock: DeliveryLock) => ReactNode }[]> = {
  1: [
    { value: '1', label: 'Option 1', render: (l) => <ChannelSummary {...l} /> },
  ],
  2: [{ value: '1', label: 'Option 1', render: (l) => <EventGroupCards {...l} /> }],
  3: [{ value: '1', label: 'Option 1', render: (l) => <EventTables {...l} /> }],
  4: [{ value: '1', label: 'Option 1', render: (l) => <EventTables {...l} /> }],
}

const CHANNELS = getChannels()
const ROWS = CHANNELS.flatMap((c) => getChannelEvents(c.id).map((ce) => ({ ...ce, key: `${c.id}:${ce.event}` as Key })))

const initialSettings = (): Settings =>
  Object.fromEntries(ROWS.map((r) => [r.key, { ...NOTIFICATION_EVENTS[r.event].defaults }])) as Settings

/** One page per approach (/approach-1, -2, -3); its options switch from the tabs top right, in the heading bar. */
export function NotificationSettings({ approach = 1, onApproachChange }: { approach?: Approach; onApproachChange?: (a: Approach) => void }) {
  const options = OPTIONS[approach]
  const [option, setOption] = useState(options[0].value)
  // A new approach starts on its first option
  useEffect(() => setOption(OPTIONS[approach][0].value), [approach])
  const current = options.find((o) => o.value === option) ?? options[0]
  // Notification settings drive every approach: switched-off methods grey out, No sound channels disable Sound
  const [methods, setMethods] = useState<Methods>({ sound: true, desktop: false })
  const [silent, setSilent] = useState<ChannelId[]>([])
  const lock: DeliveryLock = { off: { sound: !methods.sound, desktop: !methods.desktop }, silent }
  return (
    <div className="notif">
      {/* Same heading bar and spacing as Admin Panel › Shared Inboxes */}
      <PageBar
        title="Notifications Settings"
        // Switcher only when an approach has more than one option
        action={
          <span className="notif__bar-actions">
            {options.length > 1 && <Tabs tabs={options.map(({ value, label }) => ({ value, label }))} value={current.value} onChange={setOption} />}
            {onApproachChange && <ApproachSwitcher value={approach} onChange={onApproachChange} />}
          </span>
        }
      />
      {/* key: each option starts from its own fresh state */}
      <div className={`notif__body notif__body--a${approach}`} key={`${approach}-${current.value}`}><HybridSettings value={methods} onChange={setMethods} onSilentChange={setSilent} />{current.render(lock)}</div>
    </div>
  )
}

type Row = (typeof ROWS)[number]

/* ---------- Approach 1 › Option 1: one channel open at a time ---------- */

/** Only one channel opens at a time (Email to start) and only the open one shows checkboxes. */
/** The "Events | In-app | Sound | Desktop" label row at the top of an open card, drawn as the Table's first row. */
type LabelRow = { kind: 'labels'; key: string }
type SummaryRow = Row | LabelRow
const isLabelRow = (r: SummaryRow): r is LabelRow => 'kind' in r

function ChannelSummary({ off, silent }: DeliveryLock) {
  const [settings, setSettings] = useState<Settings>(initialSettings)
  const [open, setOpen] = useState<ChannelId | null>(null)

  const flip = (key: Key, method: DeliveryMethod, on: boolean) =>
    setSettings((s) => ({ ...s, [key]: { ...s[key], [method]: on } }))

  return (
    <>
      <section className="notif__section">
        <SectionTitle title="Notification types" text="Open a channel to choose In-app, Sound and Desktop for each notification." />
        <div className="notif__cards">
          {CHANNELS.map((c) => {
            const rows = ROWS.filter((r) => r.channel === c.id)
            const name = c.label.replace(/^For | Inbox$/g, '')
            const isOpen = open === c.id
            const toggle = () => setOpen(isOpen ? null : c.id)
            const enabled = rows.filter((r) => Object.values(settings[r.key]).some(Boolean)).length
            const tableRows: SummaryRow[] = [{ kind: 'labels', key: `${c.id}:labels` }, ...rows]
            const columns: TableColumn<SummaryRow>[] = [
              {
                key: 'label',
                header: null,
                render: (r) => isLabelRow(r) ? <span className="notif__event text-body-sm-medium notif__muted">Notify me when</span> : (
                  <span className="notif__event">
                    {r.when}
                    {r.info && (
                      // portal: the card clips its content (overflow hidden for the open/close animation)
                      <Tooltip portal content={NOTIFICATION_EVENTS[r.event].description}>
                        <span className="notif__info"><Icon name="info" size={14} /></span>
                      </Tooltip>
                    )}
                  </span>
                ),
              },
              ...DELIVERY_METHODS.map((m) => ({
                key: m.id,
                width: 96,
                header: null,
                // Column names sit in the Events row; the rest are checkboxes
                render: (r: SummaryRow) => isLabelRow(r) ? <span className={off[m.id] ? 'notif__col-head notif__col-head--off' : 'notif__col-head'} title={off[m.id] ? `${m.label} notifications are off` : undefined}>{m.label}</span> : (
                  <span className="notif__cell">
                    <Checkbox aria-label={`${m.label}: ${r.when}`} checked={settings[r.key][m.id]} disabled={!!off[m.id] || (m.id === 'sound' && silent.includes(c.id))} onChange={(e) => flip(r.key, m.id, e.target.checked)} />
                  </span>
                ),
              })),
            ]
            return (
              <SmoothCard
                key={c.id}
                open={isOpen}
                header={
                  <button type="button" className="notif__card-head" aria-expanded={isOpen} onClick={toggle}>
                    <Icon name={c.icon} size={16} />
                    <span className="text-body-md-medium notif__card-name">{name}</span>
                    <span className="text-body-sm-regular notif__muted">{enabled ? `${enabled} enabled` : 'Off'}</span>
                    <span className={isOpen ? 'notif__chevron notif__chevron--open' : 'notif__chevron'}><Icon name="chevronright" size={16} /></span>
                  </button>
                }
                render={(showRows) => (
                  <div className="notif__summary-table">
                    {/* key: the table keeps rows it has drawn, so it redraws when a method is switched on or off */}
                    <Table key={`${!!off.sound}-${!!off.desktop}-${silent.join()}`} aria-label={`${name} notifications`} columns={columns} rows={showRows ? tableRows : []} getRowId={(r) => r.key} />
                  </div>
                )}
              />
            )
          })}
        </div>
      </section>
    </>
  )
}

/**
 * A channel card whose height slides open and shut.
 * Opening: rows render at once and the height grows to fit them.
 * Closing: the height shrinks to the header first, then the rows are removed.
 */
function SmoothCard({ open, header, render }: { open: boolean; header: ReactNode; render: (showRows: boolean) => ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [showRows, setShowRows] = useState(open)
  const [measured, setMeasured] = useState<number>()
  const [closingTo, setClosingTo] = useState<number | null>(null)

  // Card height follows its content: measured now, and again whenever the content resizes (row heights, fonts, wrapping)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    setMeasured(el.offsetHeight)
    const ro = new ResizeObserver(() => setMeasured(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [showRows])

  useEffect(() => {
    if (open) { setClosingTo(null); setShowRows(true); return }
    if (!showRows) return
    const head = inner.current?.querySelector('.notif__card-head') as HTMLElement | null
    setClosingTo(head?.offsetHeight ?? 0)
    const t = setTimeout(() => { setShowRows(false); setClosingTo(null) }, 220)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const target = closingTo ?? measured
  return (
    <div
      className={showRows ? 'notif__card' : 'notif__card notif__closed'}
      style={{ height: target == null ? undefined : target + 2 /* card's 1px top + bottom border */ }}
    >
      <div ref={inner}>{header}{render(showRows)}</div>
    </div>
  )
}
