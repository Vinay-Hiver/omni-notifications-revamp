// Shared by every approach: section heading and the Notification sound section (ported from omni-notifications 02.html).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Popover } from '../../components/Popover'
import { Radio, RadioGroup } from '../../components/Radio'
import { Icon } from '../../icons'
import { Tooltip } from '../../components/Tooltip'
import { TONES, getChannels, type ChannelId, type ToneId } from './notificationsData'
import { playTone } from './playTone'

const CHANNELS = getChannels()

export const initialTones = () => Object.fromEntries(CHANNELS.map((c) => [c.id, c.defaultTone])) as Record<ChannelId, ToneId>

export function SectionTitle({ title, text }: { title: string; text: ReactNode }) {
  return (
    <div>
      <h2 className="text-body-md-semibold my-settings__title">{title}</h2>
      <p className="text-body-md-regular my-settings__subtle">{text}</p>
    </div>
  )
}

/* ---------- Notification sound (own section in every version; layout from omni-notifications 02.html) ---------- */

export type ToneValue = ToneId | 'none'
const toneName = (v: ToneValue) => (v === 'none' ? 'No sound' : TONES.find((t) => t.id === v)?.label ?? 'Select tone')

/**
 * Tone picker: a button naming the tone, opening a list where each tone has a play button (preview) and a label (pick),
 * a tick on the picked one. HOT Dropdown has no per-row play button, so the list is built here.
 */
function ToneSelect({ value, onChange, disabled, label, placement = 'bottom-end' }: { value: ToneValue; onChange: (v: ToneValue) => void; disabled?: boolean; label: string; placement?: 'bottom-start' | 'bottom-end' }) {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState<ToneId | null>(null)
  const ref = useRef<HTMLSpanElement>(null)
  const preview = (id: ToneId) => {
    playTone(id)
    setPlaying(id)
    window.setTimeout(() => setPlaying((p) => (p === id ? null : p)), 800)
  }
  const pick = (v: ToneValue) => { onChange(v); setOpen(false) }
  return (
    <span ref={ref} className="notif__tone-select">
      <Button variant="secondary" size="sm" disabled={disabled} iconRight={<Icon name="chevrondown" size={16} />} aria-label={`${label}: ${toneName(value)}`} onClick={() => setOpen((o) => !o)}>
        {toneName(value)}
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement={placement}>
        <div className="notif__tone-menu" role="listbox" aria-label={label}>
          {TONES.map((t) => (
            <div key={t.id} className={value === t.id ? 'notif__tone-opt notif__tone-opt--on' : 'notif__tone-opt'} role="option" aria-selected={value === t.id}>
              <span className={playing === t.id ? 'notif__tone-play notif__tone-play--on' : 'notif__tone-play'}>
                <Button variant="ghost" size="xs" iconOnly aria-label={`Preview ${t.label}`} onClick={() => preview(t.id)}><Icon name="play" size={14} /></Button>
              </span>
              <button type="button" className="text-body-sm-regular notif__tone-label" onClick={() => pick(t.id)}>{t.label}</button>
              {value === t.id && <span className="notif__tone-check"><Icon name="tick" size={14} /></span>}
            </div>
          ))}
          {/* No "No sound" option: the Sound notifications switch turns sound off */}
        </div>
      </Popover>
    </span>
  )
}

const channelName = (c: (typeof CHANNELS)[number]) => c.label.replace(/^For | Inbox$/g, '')

/**
 * Sound 2 from the canvas: one sound for all notifications first; below it a switch for a sound per channel.
 * Switch on: the single picker is disabled and every channel gets its own picker, tagged when it differs from the rest.
 */
type SoundProps = {
  tones: Record<ChannelId, ToneId>
  onChange: (id: ChannelId, t: ToneId) => void
  /** Channels that currently play no sound, so callers can disable their Sound checkboxes */
  onSilentChange?: (silent: ChannelId[]) => void
}

/** The "Notification sound" section: title plus the sound settings card. */
export function Tones(props: SoundProps) {
  return (
    <section className="notif__section">
      <SectionTitle title="Notification sound" text="Choose the sound that plays when a notification arrives" />
      <SoundSettings {...props} />
    </section>
  )
}

/**
 * One sound for all notifications, or (switch on) a sound per channel.
 * plain: no card chrome, for use inside another container (Hybrid's Sound row).
 * onToneChange: the sound in use, or 'mixed' when channels differ.
 */
/** The sound picker's own state, kept by a parent when the picker unmounts (Hybrid's modal). */
export function useSoundState(tones: Record<ChannelId, ToneId>) {
  const [perChannel, setPerChannel] = useState(false)
  const [single, setSingle] = useState<ToneValue>(() => tones[CHANNELS[0].id])
  // Per-channel picks may be "No sound"; the parent only stores real tones
  const [silent, setSilent] = useState<Partial<Record<ChannelId, boolean>>>({})
  return { perChannel, setPerChannel, single, setSingle, silent, setSilent }
}
export type SoundState = ReturnType<typeof useSoundState>

export function SoundSettings({ tones, onChange, onSilentChange, onToneChange, plain, sound }: SoundProps & { onToneChange?: (t: ToneValue | 'mixed') => void; plain?: boolean; sound?: SoundState }) {
  const own = useSoundState(tones)
  const { perChannel, setPerChannel, single, setSingle, silent, setSilent } = sound ?? own
  const channelValue = (id: ChannelId): ToneValue => (silent[id] ? 'none' : tones[id])

  // The sound most channels use; it becomes the single sound when per-channel is turned off
  const counts = new Map<ToneValue, number>()
  CHANNELS.forEach((c) => counts.set(channelValue(c.id), (counts.get(channelValue(c.id)) ?? 0) + 1))
  const main = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]

  const silentIds = CHANNELS.filter((c) => (perChannel ? channelValue(c.id) : single) === 'none').map((c) => c.id)
  const silentKey = silentIds.join(',')
  useEffect(() => { onSilentChange?.(silentKey ? (silentKey.split(',') as ChannelId[]) : []) }, [silentKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const inUse: ToneValue | 'mixed' = !perChannel ? single : counts.size > 1 ? 'mixed' : main
  useEffect(() => { onToneChange?.(inUse) }, [inUse]) // eslint-disable-line react-hooks/exhaustive-deps

  const setChannel = (id: ChannelId, v: ToneValue) => {
    setSilent((s) => ({ ...s, [id]: v === 'none' }))
    if (v !== 'none') onChange(id, v)
  }
  const togglePerChannel = (on: boolean) => {
    // On: every channel starts from the single sound. Off: the most used channel sound becomes the single sound.
    if (on) CHANNELS.forEach((c) => setChannel(c.id, single))
    else setSingle(main)
    setPerChannel(on)
  }

  const channelTable = (
    <div className="notif__sound-table" role="table" aria-label="Sound per channel">
      {CHANNELS.map((c) => (
        <div key={c.id} className="notif__sound-row notif__sound-channel" role="row">
          <span className="notif__sound-name" role="cell">
            <span className="text-body-md-regular notif__sound-title">{channelName(c)}</span>
          </span>
          <span role="cell"><ToneSelect label={`Sound for ${channelName(c)}`} value={channelValue(c.id)} onChange={(v) => setChannel(c.id, v)} /></span>
        </div>
      ))}
    </div>
  )
  // The selected option shows its own controls, the other stays a single line
  const pickMode = (v: unknown) => {
    const val = typeof v === 'string' ? v : (v as { target: { value: string } }).target.value
    if ((val === 'channel') !== perChannel) togglePerChannel(val === 'channel')
  }
  return (
    <div className={plain ? 'notif__sound notif__sound--radio notif__sound--plain' : 'notif__sound notif__sound--radio'}>
      <div className="notif__radio-opt">
        <RadioGroup name="sound-mode" value={perChannel ? 'channel' : 'single'} onChange={pickMode}>
          <Radio value="single" label="Use a single sound for all notifications" />
        </RadioGroup>
        <div className={perChannel ? 'notif__collapse' : 'notif__collapse notif__collapse--open'}><div className="notif__radio-body"><ToneSelect label="Notification sound" value={single} onChange={setSingle} placement="bottom-start" /></div></div>
      </div>
      <div className="notif__radio-opt">
        <RadioGroup name="sound-mode" value={perChannel ? 'channel' : 'single'} onChange={pickMode}>
          <Radio value="channel" label="Use different sounds per channel" />
        </RadioGroup>
        <div className={perChannel ? 'notif__collapse notif__collapse--open' : 'notif__collapse'}><div className="notif__radio-body">{channelTable}</div></div>
      </div>
    </div>
  )
}

/** Wraps a disabled In-app checkbox on a real-time channel with a short reason on hover. */
export function RealtimeTip({ show, children }: { show: boolean; children: ReactNode }) {
  return show ? <Tooltip portal content="Not available for real-time channels"><span>{children}</span></Tooltip> : <>{children}</>
}
