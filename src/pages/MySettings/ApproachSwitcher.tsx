// Switcher top right of every Notifications Settings page: jump to any approach (/approach-1 … /approach-5).
import { Fragment, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Popover } from '../../components/Popover'
import { Icon } from '../../icons'
import type { Approach } from './NotificationSettings'

/** Groups are split by a divider in the menu. Only Channel first and Events first (built as Hybrid A) are shown. */
export const APPROACH_GROUPS: { value: Approach; label: string }[][] = [
  [{ value: 1, label: 'Channel first' }, { value: 4, label: 'Events first' }],
]
/** Hidden from the menu; their code stays and they still open by address (/approach-2, -3, -5). */
const HIDDEN: { value: Approach; label: string }[] = [
  { value: 2, label: 'Event first - A' },
  { value: 3, label: 'Event first - B' },
  { value: 5, label: 'Hybrid B' },
]
const ALL = [...APPROACH_GROUPS.flat(), ...HIDDEN]

export function ApproachSwitcher({ value, onChange }: { value: Approach; onChange: (a: Approach) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const label = ALL.find((a) => a.value === value)?.label ?? 'Approach'
  return (
    <span ref={ref} className="notif__switcher">
      <Button variant="secondary" size="sm" aria-haspopup="listbox" aria-expanded={open} iconRight={<Icon name="chevrondown" size={16} />} onClick={() => setOpen((o) => !o)}>{label}</Button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end">
        <div className="notif__tone-menu notif__switcher-menu" role="listbox" aria-label="Approach">
          {APPROACH_GROUPS.map((group, i) => (
            <Fragment key={i}>
              {i > 0 && <div className="notif__tone-divider" role="separator" />}
              {group.map((a) => (
                <div key={a.value} className={value === a.value ? 'notif__tone-opt notif__tone-opt--on' : 'notif__tone-opt'} role="option" aria-selected={value === a.value}>
                  <button type="button" className="text-body-md-regular notif__tone-label notif__tone-label--none" onClick={() => { onChange(a.value); setOpen(false) }}>{a.label}</button>
                  {value === a.value && <span className="notif__tone-check"><Icon name="tick" size={16} /></span>}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </Popover>
    </span>
  )
}
