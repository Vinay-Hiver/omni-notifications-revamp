import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Popover } from '../../components/Popover'
import { Dropdown } from '../../components/Dropdown'
import { Icon } from '../../icons'

/** A select field: a button showing the chosen option, opening a radio Dropdown under it. */
export function SelectButton({ options, value, onChange, disabled, wide }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean; wide?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const label = options.find((o) => o.value === value)?.label ?? 'Select'
  return (
    <span ref={ref} className={wide ? 'my-settings__select my-settings__select--wide' : 'my-settings__select'}>
      <Button variant="secondary" size="sm" disabled={disabled} iconRight={<Icon name="chevrondown" size={16} />} onClick={() => setOpen((o) => !o)}>{label}</Button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end" matchAnchorWidth>
        <Dropdown variant="radio" options={options} value={value} onChange={(v) => { onChange(v as string); setOpen(false) }} />
      </Popover>
    </span>
  )
}
