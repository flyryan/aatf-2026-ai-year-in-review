// Standalone game only. The drawing code and film sampler are silent.
import {MILL} from './puzzle.ts'
import {sequence, type Step} from './replay.ts'

export const rate = 24000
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

export function samples(step: Step, immediate = false) {
  const length = immediate ? (step.move === MILL ? 2.63 : step.settle) : step.duration + step.settle
  const pcm = new Float32Array(Math.ceil(rate*length))
  if (!immediate && step.move !== 'turn') {
    let seed = 41, rough = 0, phase = 0
    for (let i=0; i<step.duration*rate; i++) {
      const u = i/(step.duration*rate), speed = 4*u*(1-u)
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
      rough = .76*rough + .24*(seed/2147483648 - 1)
      phase += tau * (169 + 98*speed) / rate
      const seam = 1 + .29*Math.sin(tau*4*u*u*(3-2*u))
      pcm[i] = (.023*rough + .004*Math.sin(phase))*speed*seam
    }
  }
  for (const cue of cues(step,immediate)) {
    const start = Math.round(cue.at*rate)
    for (let i=0; i<cue.duration*rate; i++) {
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
    const key = [step.duration, step.after.bells ^ step.before.bells, immediate].join('/')
    let buffer = this.cache.get(key)
    if (!buffer) {
      const pcm = samples(step,immediate)
      buffer = c.createBuffer(1,pcm.length,rate)
      buffer.getChannelData(0).set(pcm)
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
