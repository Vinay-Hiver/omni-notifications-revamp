// Hybrid A (/approach-4) and Hybrid B (/approach-5) notification types: Event first - A group cards, but each notification's settings are per channel.
// A row's checkboxes cover all its channels (dash when channels differ). Edit lists the channels, each with In-app / Sound / Desktop,
// in a modal with Cancel / Save (A), or inline as rows under the notification that apply straight away (B). Switched-off methods and No sound channels stay disabled.
import { useState } from 'react'
import { Table, type TableColumn } from '../../components/Table'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { DELIVERY_METHODS, NOTIFICATION_EVENTS, getChannelsForEvent, noInApp, type ChannelId, type Delivery, type DeliveryMethod, type EventId } from './notificationsData'
import { SectionTitle, RealtimeTip } from './NotificationParts'
import { EventName, GROUPS, INTRO, LABEL_ORDER, channelName, exceptionLabel, type DeliveryLock } from './EventFirst'
import './EventFirst.css'
import './Hybrid.css'

type PerChannel = Record<EventId, Partial<Record<ChannelId, Delivery>>>
const channelsOf = (id: EventId) => LABEL_ORDER.filter((c) => getChannelsForEvent(id).includes(c))
const initial = (): PerChannel =>
  Object.fromEntries(Object.values(NOTIFICATION_EVENTS).map((e) => [e.id, Object.fromEntries(channelsOf(e.id).map((c) => [c, { ...e.defaults, ...(noInApp(c, e.id) && { bell: false }) }]))])) as PerChannel

/** Row-level state of a method across an event's channels */
const across = (ev: Partial<Record<ChannelId, Delivery>>, channels: ChannelId[], m: DeliveryMethod) => {
  const on = channels.filter((c) => ev[c]?.[m]).length
  return { checked: on === channels.length && on > 0, mixed: on > 0 && on < channels.length }
}

type Row = { key: string; kind: 'event'; id: EventId }

/** inline (Hybrid B): Edit opens the channels as rows under the notification, in the same columns, instead of a modal.
    Changes there apply straight away (no Cancel / Save); Edit again closes them. */
export function HybridEventCards({ off, silent, inline = false }: DeliveryLock & { inline?: boolean }) {
  const [data, setData] = useState<PerChannel>(initial)
  const [editing, setEditing] = useState<{ id: EventId; draft: Partial<Record<ChannelId, Delivery>> } | null>(null)
  const startEdit = (id: EventId) => setEditing(inline && editing?.id === id ? null : { id, draft: structuredClone(data[id]) })
  const save = () => { if (editing) setData((d) => ({ ...d, [editing.id]: editing.draft })); setEditing(null) }
  const setChannel = (id: EventId, c: ChannelId, m: DeliveryMethod, on: boolean) =>
    setData((d) => ({ ...d, [id]: { ...d[id], [c]: { ...d[id][c]!, [m]: on } } }))

  // Usable channels for a method: Sound skips channels set to No sound
  const usable = (id: EventId, channels: ChannelId[], m: DeliveryMethod) => (m === 'sound' ? channels.filter((c) => !silent.includes(c)) : m === 'bell' ? channels.filter((c) => !noInApp(c, id)) : channels)
  const setAll = (id: EventId, m: DeliveryMethod, on: boolean) => {
    const apply = (ev: Partial<Record<ChannelId, Delivery>>) => Object.fromEntries(channelsOf(id).map((c) => [c, { ...ev[c]!, [m]: usable(id, [c], m).length ? on : ev[c]![m] }]))
    setData((d) => ({ ...d, [id]: apply(d[id]) }))
  }

  return (
    <section className="notif__section ef__section ef__section--narrow ef__groupcards">
      <SectionTitle title="Notification types" text={INTRO} />
      {GROUPS.map((g) => {
        const rows: Row[] = g.events.map((id) => ({ key: id, kind: 'event' as const, id }))
        const columns: TableColumn<Row>[] = [
          {
            key: 'name',
            header: <span className="text-body-md-medium ef__title">{g.title}</span>,
            render: (r) => {
              const chans = channelsOf(r.id)
              const ev = data[r.id]
              const picked = chans.filter((c) => Object.values(ev[c] ?? {}).some(Boolean))
              const open = inline && editing?.id === r.id
              return (
                <span className="ef__stack">
                  <EventName id={r.id} regular />
                  <span className="ef__chanline">
                    <span className="text-body-sm-regular ef__desc">{exceptionLabel(chans, picked)}</span>
                    {chans.length > 1 && (
                      <>
                        <span className="text-body-sm-regular ef__desc ef__dot" aria-hidden>·</span>
                        {/* Shown on row hover or focus, like Event first - A (ef__edit / ef__dot); HOT has no link-style Button */}
                        <button type="button" className="text-body-sm-medium ef__link ef__edit" aria-expanded={inline ? open : undefined} aria-label={`Customize ${NOTIFICATION_EVENTS[r.id].name} per channel`} onClick={() => startEdit(r.id)}>Customize per channel</button>
                      </>
                    )}
                  </span>
                </span>
              )
            },
          },
          ...DELIVERY_METHODS.map((m) => ({
            key: m.id,
            width: 80,
            header: <span className={off[m.id] ? 'ef__col ef__col--off' : 'ef__col'} title={off[m.id] ? `${m.label} notifications are off` : undefined}>{m.label}</span>,
            render: (r: Row) => {
              const chans = usable(r.id, channelsOf(r.id), m.id)
              const st = across(data[r.id], chans, m.id)
              return (
                <span className="ef__cell">
                  <RealtimeTip show={m.id === 'bell' && channelsOf(r.id).length > 0 && usable(r.id, channelsOf(r.id), 'bell').length === 0}><Checkbox aria-label={`${m.label}: ${NOTIFICATION_EVENTS[r.id].when}`} checked={st.checked} indeterminate={st.mixed} disabled={!!off[m.id] || chans.length === 0} onChange={(e) => setAll(r.id, m.id, st.mixed ? true : e.target.checked)} /></RealtimeTip>
                </span>
              )
            },
          })),
        ]
        // key: the table keeps rows it has drawn, so it redraws when settings change
        const tkey = `${!!off.sound}-${!!off.desktop}-${silent.join()}-${JSON.stringify(data)}`
        const openAt = inline && editing ? rows.findIndex((r) => r.id === editing.id) : -1
        if (openAt < 0) return (
          <div key={g.id} className="ef__card-table">
            <Table key={tkey} aria-label={g.title} columns={columns} rows={rows} getRowId={(r) => r.key} />
          </div>
        )
        // Hybrid B, open: the table splits under the notification; its channels sit in their own container, then the rest of the table
        const id = rows[openAt].id
        const rest = rows.slice(openAt + 1)
        return (
          <div key={g.id} className="ef__card-table hy__split">
            <Table key={tkey} aria-label={g.title} columns={columns} rows={rows.slice(0, openAt + 1)} getRowId={(r) => r.key} />
            <div className="hy__panel" role="group" aria-label={`${NOTIFICATION_EVENTS[id].name} by channel`}>
              {channelsOf(id).map((c) => (
                <div key={c} className="hy__panel-row">
                  <span className="text-body-md-regular ef__title">{channelName(c)}</span>
                  {DELIVERY_METHODS.map((m) => (
                    <span key={m.id} className="ef__cell">
                      <RealtimeTip show={m.id === 'bell' && noInApp(c, id)}><Checkbox aria-label={`${m.label} on ${channelName(c)}`} checked={!!data[id][c]?.[m.id]} disabled={!!off[m.id] || (m.id === 'sound' && silent.includes(c)) || (m.id === 'bell' && noInApp(c, id))} onChange={(e) => setChannel(id, c, m.id, e.target.checked)} /></RealtimeTip>
                    </span>
                  ))}
                </div>
              ))}
            </div>
            {rest.length > 0 && (
              <div className="hy__rest">
                <Table key={`${tkey}-rest`} aria-label={`${g.title}, continued`} columns={columns} rows={rest} getRowId={(r) => r.key} />
              </div>
            )}
          </div>
        )
      })}
      {!inline && editing && (
        <EventModal
          id={editing.id}
          draft={editing.draft}
          off={off}
          silent={silent}
          onChange={(draft) => setEditing({ ...editing, draft })}
          onCancel={() => setEditing(null)}
          onSave={save}
        />
      )}
    </section>
  )
}

/** One notification: its channels as rows, In-app / Sound / Desktop as columns. Nothing changes until Save. */
function EventModal({ id, draft, off, silent, onChange, onCancel, onSave }: DeliveryLock & {
  id: EventId; draft: Partial<Record<ChannelId, Delivery>>
  onChange: (d: Partial<Record<ChannelId, Delivery>>) => void; onCancel: () => void; onSave: () => void
}) {
  const chans = channelsOf(id)
  const lockedFor = (c: ChannelId, m: DeliveryMethod) => !!off[m] || (m === 'sound' && silent.includes(c)) || (m === 'bell' && noInApp(c, id))
  const columns: TableColumn<{ id: ChannelId }>[] = [
    { key: 'name', header: <span className="text-body-sm-medium ef__desc">Channel</span>, render: (r) => <span className="text-body-md-regular ef__title">{channelName(r.id)}</span> },
    ...DELIVERY_METHODS.map((m) => ({
      key: m.id,
      width: 80,
      header: <span className={off[m.id] ? 'ef__col ef__col--off' : 'ef__col'} title={off[m.id] ? `${m.label} notifications are off` : undefined}>{m.label}</span>,
      render: (r: { id: ChannelId }) => (
        <span className="ef__cell">
          <RealtimeTip show={m.id === 'bell' && noInApp(r.id, id)}><Checkbox aria-label={`${m.label} on ${channelName(r.id)}`} checked={!!draft[r.id]?.[m.id]} disabled={lockedFor(r.id, m.id)} onChange={(e) => onChange({ ...draft, [r.id]: { ...draft[r.id]!, [m.id]: e.target.checked } })} /></RealtimeTip>
        </span>
      ),
    })),
  ]
  return (
    // HOT Modal is only the panel: same dimmed layer as the sound modal; clicking outside cancels
    <div className="hy__overlay" onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <Modal
        title="Customise by channel"
        width={500}
        onClose={onCancel}
        actions={<><Button variant="secondary" size="sm" onClick={onCancel}>Cancel</Button><Button variant="primary" size="sm" onClick={onSave}>Save</Button></>}
      >
        {/* One wrapper so the gap to the table is exactly 24px (not the Modal's own spacing) */}
        <div className="hy__event-body">
          {/* The notification's name sits here, not in the title, which long names would overflow */}
          <p className="text-body-md-regular hy__event-for">Settings for <strong className="text-body-md-medium hy__event-name">{NOTIFICATION_EVENTS[id].name}</strong>.</p>
          <div className="hy__event-table">
            <Table key={JSON.stringify(draft)} aria-label={`${NOTIFICATION_EVENTS[id].name} by channel`} columns={columns} rows={chans.map((c) => ({ id: c }))} getRowId={(r) => r.id} />
          </div>
        </div>
      </Modal>
    </div>
  )
}

/** Hybrid B: one In-app / Sound / Desktop header for the page, then a card per group with a row per notification.
    Edit opens that notification's channels inside its card; changes apply straight away, Edit again closes them. */
export function HybridEventList({ off, silent }: DeliveryLock) {
  const [data, setData] = useState<PerChannel>(initial)
  const [open, setOpen] = useState<EventId | null>(null)
  const usable = (id: EventId, channels: ChannelId[], m: DeliveryMethod) => (m === 'sound' ? channels.filter((c) => !silent.includes(c)) : m === 'bell' ? channels.filter((c) => !noInApp(c, id)) : channels)
  const setChannel = (id: EventId, c: ChannelId, m: DeliveryMethod, on: boolean) =>
    setData((d) => ({ ...d, [id]: { ...d[id], [c]: { ...d[id][c]!, [m]: on } } }))
  const setAll = (id: EventId, m: DeliveryMethod, on: boolean) =>
    setData((d) => ({ ...d, [id]: Object.fromEntries(channelsOf(id).map((c) => [c, { ...d[id][c]!, [m]: usable(id, [c], m).length ? on : d[id][c]![m] }])) }))

  return (
    <section className="notif__section ef__section ef__section--narrow hyb">
      <SectionTitle title="Notification types" text={INTRO} />
      {/* One header for every card below; the cards' checkbox columns line up under it */}
      <div className="hyb__grid hyb__head" aria-hidden>
        <span className="text-body-sm-medium hyb__head-label">Notify me when</span>
        {DELIVERY_METHODS.map((m) => (
          <span key={m.id} className={off[m.id] ? 'text-body-sm-medium hyb__col hyb__col--off' : 'text-body-sm-medium hyb__col'} title={off[m.id] ? `${m.label} notifications are off` : undefined}>{m.label}</span>
        ))}
      </div>
      {GROUPS.map((g) => (
        <div key={g.id} className="hyb__group">
          <h3 className="text-body-md-medium hyb__group-title">{g.title}</h3>
          <div className="hyb__groupcard">
          {g.events.map((id) => {
            const chans = channelsOf(id)
            const picked = chans.filter((c) => Object.values(data[id][c] ?? {}).some(Boolean))
            const isOpen = open === id
            return (
              <div key={id} className={isOpen ? 'hyb__card hyb__card--open' : 'hyb__card'}>
                <div className="hyb__grid">
                  <span className="ef__stack">
                    <EventName id={id} regular when />
                    <span className="ef__chanline">
                      <span className="text-body-sm-regular ef__desc">{exceptionLabel(chans, picked)}</span>
                      {chans.length > 1 && (
                        <>
                          {/* Shown on hover of the row (and while open or focused); HOT has no link-style Button */}
                          <span className="hyb__reveal">
                            <span className="text-body-sm-regular ef__desc ef__dot" aria-hidden>·</span>
                            <button type="button" className="text-body-sm-medium ef__link" aria-expanded={isOpen} aria-label={isOpen ? `Close channels for ${NOTIFICATION_EVENTS[id].name}` : `Customize ${NOTIFICATION_EVENTS[id].name} per channel`} onClick={() => setOpen(isOpen ? null : id)}>{isOpen ? 'Close' : 'Customize per channel'}</button>
                          </span>
                        </>
                      )}
                    </span>
                  </span>
                  {DELIVERY_METHODS.map((m) => {
                    const st = across(data[id], usable(id, chans, m.id), m.id)
                    return (
                      <span key={m.id} className="ef__cell">
                        <RealtimeTip show={m.id === 'bell' && channelsOf(id).length > 0 && usable(id, channelsOf(id), 'bell').length === 0}><Checkbox aria-label={`${m.label}: ${NOTIFICATION_EVENTS[id].when}`} checked={st.checked} indeterminate={st.mixed} disabled={!!off[m.id] || usable(id, chans, m.id).length === 0} onChange={(e) => setAll(id, m.id, st.mixed ? true : e.target.checked)} /></RealtimeTip>
                      </span>
                    )
                  })}
                </div>
                {isOpen && (
                  <div className="hyb__chans" role="group" aria-label={`${NOTIFICATION_EVENTS[id].name} by channel`}>
                    {chans.map((c) => (
                      <div key={c} className="hyb__grid hyb__chan">
                        <span className="text-body-md-regular ef__title">{channelName(c)}</span>
                        {DELIVERY_METHODS.map((m) => (
                          <span key={m.id} className="ef__cell">
                            <RealtimeTip show={m.id === 'bell' && noInApp(c, id)}><Checkbox aria-label={`${m.label} on ${channelName(c)}`} checked={!!data[id][c]?.[m.id]} disabled={!!off[m.id] || (m.id === 'sound' && silent.includes(c)) || (m.id === 'bell' && noInApp(c, id))} onChange={(e) => setChannel(id, c, m.id, e.target.checked)} /></RealtimeTip>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          </div>
        </div>
      ))}
    </section>
  )
}
