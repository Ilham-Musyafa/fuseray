/**
 * Lightweight procedural Web Audio synthesizer for realistic electrical lab feedback.
 * Zero external audio files required — works offline in PWA mode.
 */

let sharedCtx: AudioContext | null = null

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  if (!sharedCtx) {
    sharedCtx = new Ctor()
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume()
  }
  return sharedCtx
}

/** Crisp mechanical rocker switch "ctek!" sound */
export function playSwitchClick(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(920, now)
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.032)

  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.04)
}

/** Heavier DIN-rail MCB breaker snap sound */
export function playMcbSnap(enabled: boolean, closing: boolean): void {
  if (!enabled) return
  const ctx = getAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(closing ? 340 : 240, now)
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.06)

  gain.gain.setValueAtTime(0.16, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.07)
}

/** Magnetic contactor KM1 pull-in metallic "klak!" */
export function playContactorClack(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(210, now)
  osc.frequency.exponentialRampToValueAtTime(65, now + 0.055)

  gain.gain.setValueAtTime(0.18, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.065)
}

/** Short-circuit electric arc crackle + instant MCB trip thump */
export function playShortCircuitZap(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime

  // White noise arc burst
  const bufferSize = Math.floor(ctx.sampleRate * 0.18)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35))
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1600, now)
  filter.Q.setValueAtTime(1.5, now)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.28, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  noise.start(now)

  // Low breaker trip thump
  const thump = ctx.createOscillator()
  const thumpGain = ctx.createGain()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(140, now + 0.05)
  thump.frequency.exponentialRampToValueAtTime(42, now + 0.17)
  thumpGain.gain.setValueAtTime(0.25, now + 0.05)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  thump.connect(thumpGain)
  thumpGain.connect(ctx.destination)
  thump.start(now + 0.05)
  thump.stop(now + 0.19)
}

/** Testpen 230V AC voltage probe alert beep */
export function playTestpenBeep(enabled: boolean, isLive: boolean): void {
  if (!enabled) return
  const ctx = getAudioCtx()
  if (!ctx) return
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(isLive ? 1760 : 520, now)

  gain.gain.setValueAtTime(isLive ? 0.13 : 0.07, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + (isLive ? 0.14 : 0.05))

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + (isLive ? 0.15 : 0.06))
}
