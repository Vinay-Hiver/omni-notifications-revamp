// Prototype-only tone previews, made with the Web Audio API (no sound files).
import type { ToneId } from './notificationsData'

/** Each tone: notes as [frequency Hz, start s, length s], and the wave shape. */
const TONE_SHAPES: Record<ToneId, { wave: OscillatorType; notes: [number, number, number][] }> = {
  chime: { wave: 'sine',     notes: [[880, 0, 0.35], [1320, 0.12, 0.5]] },
  pop:   { wave: 'triangle', notes: [[600, 0, 0.08]] },
  ping:  { wave: 'sine',     notes: [[1760, 0, 0.25]] },
  bell:  { wave: 'sine',     notes: [[660, 0, 0.8], [990, 0, 0.6]] },
  knock: { wave: 'square',   notes: [[180, 0, 0.06], [180, 0.14, 0.06]] },
  tick:  { wave: 'square',   notes: [[2400, 0, 0.03]] },
}

let ctx: AudioContext | null = null

export function playTone(id: ToneId) {
  ctx ??= new AudioContext()
  const now = ctx.currentTime
  const { wave, notes } = TONE_SHAPES[id]
  for (const [freq, start, len] of notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = wave
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, now + start)
    gain.gain.exponentialRampToValueAtTime(0.2, now + start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + len)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + start)
    osc.stop(now + start + len + 0.05)
  }
}
