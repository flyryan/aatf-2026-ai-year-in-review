// Standalone game only. The drawing code and film sampler are silent.
import {center} from './geometry.ts'
import contacts from './contacts.json' with {type:'json'}
import {CUP, MILL, signature} from './puzzle.ts'
import {sequence, type Step} from './replay.ts'

export const rate = contacts.rate
const tau = 2 * Math.PI
export type Cue = {at: number, pitch: number, duration: number, gain: number}

export function cues(step: Step, immediate = false): Cue[] {
  const {move, before, after} = step
  const end = immediate ? 0 : step.duration
  const notes: Cue[] = []
  if (move === 'turn' && !immediate) {
    // Invert the eased quarter turn so every tooth makes contact on time.
    for (let i = 1; i <= 7; i++) notes.push({
      at: end * Math.acos(1-2*i/8) / Math.PI, pitch: 295 + i*6, duration: .046, gain: .016
    })
  }
  notes.push({at:end, pitch:move === 'turn' ? 473 : 318, duration:.095, gain:.028})
  if (before.bells !== after.bells) {
    notes.push({at:end, pitch:after.at === 0 ? 587.33 : 880, duration:.85, gain:.045})
    notes.push({at:end + .48, pitch:219, duration:.094, gain:.018})
  }
  // The five pitches of March's windmill phrase land on the high D.
  if (move === MILL) [293.66,329.63,369.99,440,587.33].forEach((pitch,i) => {
    const at = immediate ? i * .095 : end * [0,.4,.53,.8,1][i]
    notes.push({at, pitch, duration:i === 4 ? 2.17 : .84, gain:.037})
  })
  return notes
}

// The film's 24 moves, replayed at the interactive durations by
// tools/sound-options/windmill_bank.py. The samples are embedded so even
// the first tap works offline, without waiting for an audio decoder.
const keyOf = (s: Step) => signature(s.before) + '/' + s.move
const printed = new Map(sequence.map((s, i) => [keyOf(s), i]))
const turns = sequence.flatMap((s,i) => s.move === 'turn' ? [i] : [])
const rolls = sequence.flatMap((s,i) => s.move !== 'turn' && s.before.bells === s.after.bells &&
  s.before.at !== CUP && s.move !== MILL ? [i] : [])

export function contactIndex(step: Step) {
  const exact = printed.get(keyOf(step))
  if (exact !== undefined) return exact
  // Free play can take other paths, visit a bell twice, or ring the
  // lower bell first. A latched bell is a socket on every later visit.
  if (step.before.at === CUP) return 0
  if (step.move === MILL) return sequence.length - 1
  if (step.before.bells !== step.after.bells) return step.after.at === 0 ? 10 : 16
  const choices = step.move === 'turn' ? turns : rolls
  return choices[(step.before.at * 7 + step.after.at + step.before.wheels[step.before.at]) % choices.length]
}

export function samples(step: Step, immediate = false) {
  const length = immediate ? (step.move === MILL ? 2.63 : step.settle) : step.duration + step.settle
  const pcm = new Float32Array(Math.ceil(rate*length))
  const bytes = atob(contacts.clips[contactIndex(step)])
  // In reduced motion, skip straight to the actual arrival transient.
  const first = immediate ? Math.round((step.duration - .014) * rate) : 0
  const n = Math.min(pcm.length, bytes.length / 2 - first)
  for (let i = 0; i < n; i++) {
    const j = (first + i) * 2
    const sample = (bytes.charCodeAt(j) | (bytes.charCodeAt(j+1) << 8)) << 16 >> 16
    pcm[i] = sample * contacts.level / 32768
    if (immediate) pcm[i] *= Math.min(1, i/48, (n-1-i)/192)
  }
  // Keep the game's own five-note victory phrase. All mechanical sounds,
  // including the two bells, are already in the recording.
  if (step.move !== MILL) return pcm
  for (const cue of cues(step,immediate).slice(-5)) {
    const start = Math.round(cue.at*rate)
    for (let i=0; i<cue.duration*rate && start+i<pcm.length; i++) {
      const t = i/rate, p = tau*t*cue.pitch
      const env = Math.min(1,t*750)*Math.exp(-7*t/cue.duration)
      pcm[start+i] += env*cue.gain*(Math.sin(p)+.36*Math.sin(2.01*p)+.19*Math.sin(4.18*p))
    }
  }
  return pcm
}

export class Sound {
  enabled = true
  private context?: AudioContext
  private cache = new Map<string,AudioBuffer>()
  private voices = new Set<AudioBufferSourceNode>()

  clear() {
    for (const voice of this.voices) {
      voice.onended = null
      voice.stop()
      voice.disconnect()
    }
    this.voices.clear()
  }
  private buffer(c: AudioContext, step: Step, immediate: boolean) {
    const key = [contactIndex(step), step.before.at, step.after.at, immediate].join('/')
    let buffer = this.cache.get(key)
    if (!buffer) {
      const pcm = samples(step,immediate)
      buffer = c.createBuffer(2,pcm.length,rate)
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      // Follow the drawing in free play, which can traverse a rail backwards.
      // Use the same gain on all moves so the quieter pawls stay behind a bell.
      const pan = (i: number) => Math.max(-.69, Math.min(.69, (center(i)[0]-500)/620))
      const from = pan(step.before.at), to = pan(step.after.at)
      for (let i=0; i<pcm.length; i++) {
        const t = immediate ? 1 : Math.min(1, i/(rate * step.duration))
        const p = from + (to-from)*t*t*(3-2*t)
        const value = pcm[i]*4.9
        left[i] = value*Math.sqrt(1-p)
        right[i] = value*Math.sqrt(1+p)
      }
      this.cache.set(key,buffer)
    }
    return buffer
  }
  // Called synchronously by a click or keyboard action, never by a render,
  // seek, resize, autoplay callback or visibility change.
  private play(steps: (Step & {begin:number})[], from: number, until: number, immediate: boolean) {
    if (!this.enabled || document.hidden || !window.AudioContext) return
    try {
      const c = this.context ??= new AudioContext()
      if (c.state === 'suspended') void c.resume().catch(() => this.clear())
      const clips = steps.filter(s => s.begin < until && s.begin+s.duration+s.settle > from)
        .map(s => ({begin: s.begin, buffer: this.buffer(c,s,immediate)}))
      const zero = c.currentTime
      for (const {begin,buffer} of clips) {
        const offset = Math.max(0,from-begin)
        if (offset >= buffer.duration) continue
        const voice = c.createBufferSource()
        voice.buffer = buffer
        voice.connect(c.destination)
        this.voices.add(voice)
        voice.onended = () => {this.voices.delete(voice); voice.disconnect()}
        voice.start(zero + Math.max(0,begin-from), offset)
        if (begin + buffer.duration > until) voice.stop(zero + until-from)
      }
    } catch {
      // The puzzle remains playable if the browser blocks Web Audio.
      this.clear()
    }
  }
  action(step: Step, immediate: boolean) {
    if (immediate) this.clear()
    this.play([{...step,begin:0}],0,Infinity,immediate)
  }
  replay(from: number, until: number, steps = sequence) {
    this.clear()
    if (until > from) this.play(steps.filter(s => s.end > from),from,until,false)
  }
}
