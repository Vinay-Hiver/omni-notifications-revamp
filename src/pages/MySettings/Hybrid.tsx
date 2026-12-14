// "Notification settings": Sound and Desktop switches, shown at the top of every approach (canvas "Desktop as designed, sounds in a modal").
// Sound's subtext links to a modal for one sound or a sound per channel; Desktop's links to a real test notification.
// On Hybrid (/approach-4) the switches also grey out their column in Notification types.
import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'
import { Checkbox } from '../../components/Checkbox'
import { Modal } from '../../components/Modal'
import { Switch } from '../../components/Switch'
import { Icon } from '../../icons'
import { SectionTitle, SoundSettings, initialTones, useSoundState, type SoundState } from './NotificationParts'
import { TONES, getChannels, type ChannelId } from './notificationsData'
import './Hybrid.css'

// Icons supplied by the user (the HOT set has no speaker or browser icon)
const SoundIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 8a5 5 0 0 1 0 8" />
    <path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5" />
  </svg>
)
const DesktopIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 8h16" />
    <path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12" />
    <path d="M8 4v4" />
  </svg>
)

type Perm = NotificationPermission | 'unsupported'
const readPerm = (): Perm => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)

// The browser, and its section of Hiver's help page on allowing notifications
const browser = (): { name: string; help: string } => {
  const ua = navigator.userAgent
  const name = /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? 'Safari' : 'Chrome'
  return { name, help: `https://help.hiverhq.com/desktop-notifications#${name.toLowerCase()}` }
}

export type Methods = { sound: boolean; desktop: boolean }

/** value/onChange: optional, for a page that needs the switches (Hybrid greys out table columns). */
export function HybridSettings({ value, onChange, onSilentChange }: { value?: Methods; onChange?: (m: Methods) => void; onSilentChange?: (silent: ChannelId[]) => void }) {
  const [own, setOwn] = useState<Methods>({ sound: true, desktop: false })
  const methods = value ?? own
  const set = (k: keyof Methods, on: boolean) => { const m = { ...methods, [k]: on }; setOwn(m); onChange?.(m) }

  // Sound: the picker's state lives here so it survives the modal closing; Cancel restores the snapshot
  const [tones, setTones] = useState(initialTones)
  const sound = useSoundState(tones)
  const [snap, setSnap] = useState<{ tones: typeof tones; perChannel: boolean; single: SoundState['single']; silent: SoundState['silent'] } | null>(null)
  // Channels set to No sound, reported up so their Sound checkboxes disable
  const silentIds = getChannels().filter((c) => (sound.perChannel ? !!sound.silent[c.id] : sound.single === 'none')).map((c) => c.id)
  const silentKey = silentIds.join(',')
  useEffect(() => { onSilentChange?.(silentKey ? (silentKey.split(',') as ChannelId[]) : []) }, [silentKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const openSounds = () => setSnap({ tones, perChannel: sound.perChannel, single: sound.single, silent: sound.silent })
  const cancelSounds = () => {
    if (snap) { setTones(snap.tones); sound.setPerChannel(snap.perChannel); sound.setSingle(snap.single); sound.setSilent(snap.silent) }
    setSnap(null)
  }

  // Desktop: turning it on shows the browser's permission prompt. Off: no link. Allowed: Send test notification.
  // Not allowed: "Notification permission denied" plus how to enable it (browser help, new tab)
  const [perm, setPerm] = useState<Perm>(readPerm)
  const [sent, setSent] = useState(false)
  // While the browser's prompt is open, keep the plain description; show a state only once they allow or block
  const [asking, setAsking] = useState(false)
  // The prompt closed without Allow (dismissed, or the browser answered for the user): show the denied state too
  const [refused, setRefused] = useState(false)
  const ask = async () => {
    if (perm !== 'default') return
    setAsking(true)
    const p = await Notification.requestPermission()
    setPerm(p)
    setRefused(p !== 'granted')
    setAsking(false)
  }
  // Blocked: a red banner above the card until closed; then the card carries the help link
  const [bannerClosed, setBannerClosed] = useState(false)
  // Privacy: whether desktop notifications carry the customer's message (off by default)
  const [showPreview, setShowPreview] = useState(false)
  const toggleDesktop = (on: boolean) => { set('desktop', on); if (on) { setBannerClosed(false); setRefused(false); ask() } }
  // Blocked in the browser: the switch turns off and is disabled (only browser settings can unblock it);
  // the denied line and banner show whatever the switch was. A dismissed prompt also shows them, but the switch stays usable to ask again.
  const blocked = perm === 'denied'
  const denied = (blocked || refused) && !asking
  useEffect(() => {
    if (methods.desktop && !asking && (perm === 'denied' || perm === 'default')) set('desktop', false)
  }, [perm, asking]) // eslint-disable-line react-hooks/exhaustive-deps
  const { name: browserName, help } = browser()
  const testDesktop = () => {
    new Notification('Hiver', { body: 'This is a test notification.' })
    setSent(true)
    window.setTimeout(() => setSent(false), 5000)
  }

  return (
    <section className="notif__section">
      <SectionTitle title="Notification methods" text="Choose how notifications reach you" />
      {/* HOT has no banner component: tokens + Icon + ghost Button */}
      {denied && !bannerClosed && (
        <div className="hy__banner" role="alert">
          <Icon name="alerttriangle" size={16} />
          <span className="text-body-sm-regular hy__banner-text">Your browser is blocking notifications for Hiver Omni.</span>
          <a className="hy__banner-link text-body-sm-medium" href={help} target="_blank" rel="noreferrer">How to allow notifications in {browserName} <Icon name="newtab" size={14} /></a>
          <Button variant="ghost" size="xs" iconOnly aria-label="Close" onClick={() => setBannerClosed(true)}><Icon name="close" size={16} /></Button>
        </div>
      )}
      <div className="hy__card">
        <div className="hy__row">
          <span className="hy__icon"><SoundIcon /></span>
          <span className="hy__text">
            <span className="text-body-md-medium hy__title">Sound notifications</span>
            <span className="text-body-sm-regular hy__sub">
              {/* Off: generic. On: says what plays, and the link opens the sounds modal.
                  HOT has no text-link component; a plain button styled with tokens */}
              {!methods.sound ? 'Play a sound when a notification arrives.'
                : sound.perChannel
                  ? <>Each channel plays its own sound. <button type="button" className="hy__link hy__link--quiet text-body-sm-regular" onClick={openSounds}>Edit sounds</button></>
                  : <>Plays {TONES.find((t) => t.id === sound.single)?.label} tone for new notifications. <button type="button" className="hy__link hy__link--quiet text-body-sm-regular" onClick={openSounds}>Change sound</button></>}
            </span>
          </span>
          <span className="hy__switch"><Switch aria-label="Sound notifications" checked={methods.sound} onChange={(e) => set('sound', e.target.checked)} /></span>
        </div>
        <div className="hy__row">
          <span className="hy__icon"><DesktopIcon /></span>
          <span className="hy__text">
            <span className="text-body-md-medium hy__title">Desktop notifications</span>
            <span className="text-body-sm-regular hy__sub">
              {/* Not allowed: the denied line replaces the description */}
              {!denied && !(methods.desktop && perm === 'granted' && sent) && 'Get notified, even when Hiver is in the background.'}
              {methods.desktop && perm === 'granted' && (sent
                ? (
                  // 5 seconds, then back to the link
                  <span role="status" className="hy__test-sent"><span className="hy__test-tick"><Icon name="tick" size={16} /></span>Test notification sent. Did not get it? <a className="hy__link text-body-sm-regular" href={help} target="_blank" rel="noreferrer">Troubleshoot notifications <Icon name="newtab" size={14} /></a></span>
                )
                : <> <button type="button" className="hy__link hy__link--quiet text-body-sm-regular" onClick={testDesktop}>Send test notification</button></>)}
              {denied && (bannerClosed
                ? <>Notification permission denied. <a className="hy__link text-body-sm-medium" href={help} target="_blank" rel="noreferrer">How to enable notifications <Icon name="newtab" size={14} /></a></>
                : 'Notification permission denied.')}
            </span>
            {/* While the browser's prompt is open. HOT has no banner component: tokens + Icon */}
            {asking && (
              <span className="hy__hint text-body-sm-regular" role="status">
                <Icon name="info" size={16} />
                <span>Choose <strong className="text-body-sm-medium">Allow</strong> in the browser prompt.</span>
              </span>
            )}
          </span>
          <span className="hy__switch"><Switch aria-label="Desktop notifications" checked={methods.desktop && !blocked} disabled={blocked} onChange={(e) => toggleDesktop(e.target.checked)} /></span>
        </div>
        {/* Message preview: part of Desktop notifications, shown while Desktop is on */}
        <div className={methods.desktop && !blocked ? 'notif__collapse notif__collapse--open' : 'notif__collapse'}>
          <div>
          <div className="hy__row hy__preview">
            <Checkbox
              checked={showPreview}
              onChange={(e) => setShowPreview(e.target.checked)}
              label={<span className="text-body-md-regular hy__title">Show customer message in notifications</span>}
            />
            <span className="text-body-sm-regular hy__sub hy__example">
              Example: New chat from Emma • {showPreview ? 'Hi, I need help with my account' : 'You have a new message'}
            </span>
          </div>
          </div>
        </div>
      </div>
      {/* HOT Modal is only the panel: this layer dims the page and centres it; clicking outside cancels */}
      {snap && (
        <div className="hy__overlay hy__overlay--sound" onClick={(e) => { if (e.target === e.currentTarget) cancelSounds() }} onKeyDown={(e) => { if (e.key === 'Escape') cancelSounds() }}>
        <Modal
          title="Notification sounds"
          width={500}
          onClose={cancelSounds}
          actions={<><Button variant="secondary" size="sm" onClick={cancelSounds}>Cancel</Button><Button variant="primary" size="sm" onClick={() => setSnap(null)}>Save</Button></>}
        >
          <SoundSettings plain sound={sound} tones={tones} onChange={(id, t) => setTones((s) => ({ ...s, [id]: t }))} />
        </Modal>
        </div>
      )}
    </section>
  )
}
