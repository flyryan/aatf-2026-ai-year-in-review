// The orchestra fits in a few seconds of mono PCM. Everything, including the
// room and the paper foley, is made locally. No samples or network requests.
export const sampleRate = 24000
const tau = Math.PI * 2
const {sin, cos, exp, sqrt, min} = Math

function noise(seed: number) {
  let x = seed
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5
    return x / 2147483648
  }
}

export type Instrument = 'felt'|'glass'|'pluck'|'bow'|'bass'|'flute'|'reed'
export type Effect = 'key'|'paper'|'tear'|'clock'|'latch'|'clack'|'lock'|'press'|
  'hinge'|'servo'|'bounce'|'drum'|'brush'|'bird'|'air'|'rain'|'cup'|'drop'
export type Sound = Instrument | Effect
// MIDI note at natural speed, or zero for effects pitched relatively.
export const root = {felt:69, glass:81, pluck:69, bow:57, bass:33, flute:69, reed:57}
export const loops = new Set<Sound>(['bow','bass','flute','reed','rain','air'])

// A small detuned section. Every partial completes a whole number of cycles
// in two seconds. Shared, slightly wandering vibrato acts on the whole timbre.
function sustain(name: 'bow'|'bass'|'flute'|'reed') {
  const hz = 440 * 2 ** ((root[name]-69)/12)
  const harmonics = {
    bow:   [1,.51,.26,.18,.16,.1,.067,.048,.032,.022,.018,.01],
    bass:  [1,.47,.22,.11,.055,.02,.016],
    flute: [1,.16,.071,.044,.012,.02],
    reed:  [1,.115,.50,.05,.19,.065,.07,.035,.02]
  }[name]
  const wave = new Float32Array(4096)
  for (let h=0; h<harmonics.length; h++) {
    for (let i=0; i<wave.length; i++)
      wave[i] += harmonics[h] * sin(tau*i*(h+1)/wave.length + h*h*1.7)
  }
  const data = new Float32Array(sampleRate*2)
  const vibrato = {bow:.024, bass:.002, flute:.046, reed:.017}[name]
  const voice = (phase: number) => wave[(phase*4096)&4095]
  for (let i=0; i<data.length; i++) {
    const t = i / sampleRate
    const p = hz*t + vibrato*sin(tau*5*t + .4*sin(tau*t))*(.72-.28*cos(tau*1.5*t))
    let s = voice(p)
    if (name==='bow') {
      s = .47*s + .33*voice(p+t+.21) + .27*voice(p-1.5*t-.17) + .18*voice(p+.5*t-.38)
    }
    data[i] = s*(.92+.06*sin(tau*3*t)+.02*sin(tau*5*t))
  }
  return data
}

// Excite damped modes of wood, metal, ceramic and strings. Strike velocities
// live in the performance, while the same resonances carry between scenes.
function body(seconds: number) {
  const data = new Float32Array(Math.round(seconds*sampleRate))
  const random = noise(81721+data.length)
  function ring(hz: number, level: number, decay: number, at=0) {
    const w = hz*tau/sampleRate, d = exp(-1/(decay*sampleRate))
    const a = 2*cos(w)*d, b = d*d
    let x = 0, y = -level*sin(w)/d
    const start = Math.round(sampleRate*at)
    const end = min(data.length, start+Math.ceil(decay*sampleRate*9))
    for (let i=start; i<end; i++) {
      const v = a*x - b*y
      data[i] += x
      y=x; x=v
    }
  }
  // A short glissando, with either a swelling bow or a percussive attack.
  function glide(from: number, to: number, level: number, at: number, length: number, decay=0) {
    let phase = 0
    const n = Math.round(length*sampleRate), start = Math.round(at*sampleRate)
    for (let i=0; i<n && start+i<data.length; i++) {
      const t = i/n
      phase += tau/sampleRate * (to+(from-to)*(1-t)**(decay?6:2))
      const env = decay ? exp(-t*decay)*min(i/25,1) : sin(Math.PI*t)
      data[start+i] += level * sin(phase)*env
    }
  }
  // Bandpass noise. A zero decay makes a continuous bed or a layer for a swell.
  function rustle(hz: number, level: number, decay: number, at=0, attack=.0008) {
    const w=hz*tau/sampleRate, alpha=sin(w)*.62
    const a=2*cos(w)/(1+alpha), b=(1-alpha)/(1+alpha)
    const scale=level*sqrt(alpha)/(1+alpha)
    const d=decay ? exp(-1/(decay*sampleRate)) : 1
    let x=0, y=0, u=0, v=0, env=1
    const start=Math.round(at*sampleRate)
    const end=decay?min(data.length,start+Math.ceil(decay*sampleRate*8)):data.length
    for(let i=start; i<end; i++){
      const white=random()
      const z=scale*(white-v)+a*x-b*y
      data[i] += z * env * min(1,(i-start)/(attack*sampleRate))
      y=x; x=z; v=u; u=white; env*=d
    }
  }
  return {data,ring,glide,rustle}
}

export function render(name: Sound): Float32Array {
  if(name==='bow'||name==='bass'||name==='flute'||name==='reed') return sustain(name)
  const length = {
    felt:3.3,glass:3.2,pluck:1.18,key:.34,paper:.43,tear:.76,clock:.061,latch:.29,
    clack:.21,lock:1.1,press:.19,hinge:1.08,servo:.61,bounce:.35,drum:.69,
    brush:1.5,bird:.7,air:3.6,rain:4.7,cup:1.1,drop:1.55
  }[name]
  const {data,ring,glide,rustle} = body(length)
  switch (name) {
    case 'felt':
      ring(440,.61,.69); ring(440.9,.37,.54); ring(880.3,.42,.38)
      ring(1321.6,.18,.24); ring(1765,.061,.14); ring(2649,.055,.054)
      rustle(1400,.083,.012); ring(297,.072,.016)
      break
    case 'glass':
      ring(880,.85,.69); ring(881.4,.24,.41); ring(2363,.26,.27)
      ring(4103,.12,.099); ring(5291,.052,.055); rustle(5700,.14,.007)
      break
    case 'pluck':
      ring(440,.81,.137); ring(880,.24,.075); ring(1320,.39,.104)
      ring(1760,.19,.033); ring(2204,.12,.048); rustle(2010,.27,.009)
      break
    case 'key':
      rustle(3300,.64,.012); ring(1130,.28,.011); ring(493,.32,.024)
      rustle(610,.68,.029,.029); glide(216,83,.89,.03,.25,5.7)
      ring(262,.35,.039,.031); rustle(3050,.4,.012,.106); ring(920,.16,.014,.11)
      break
    case 'paper':
      rustle(2080,.62,.084,0,.036); rustle(5910,.4,.055,.052,.025)
      rustle(630,.42,.058,.096); ring(172,.37,.023,.097)
      break
    case 'tear':
      for(let i=0;i<24;i++) rustle(1500+2700*Math.abs(sin(i*5)),.39,.016,.021*i+.006*sin(i))
      rustle(910,.51,.1,.451,.059); rustle(3500,.31,.09,.48,.031)
      break
    case 'clock':
      ring(1440,.38,.006); ring(2880,.22,.004); rustle(4150,.41,.004)
      ring(1950,.28,.005,.011); rustle(2300,.35,.004,.011)
      break
    case 'latch':
      ring(608,.53,.015); ring(3035,.23,.02); rustle(2660,.71,.015)
      ring(366,.45,.031,.033); ring(184,.48,.027,.033); rustle(1060,.46,.02,.033)
      break
    case 'clack':
      ring(507,.72,.014); ring(1120,.36,.016); ring(2532,.18,.008)
      rustle(1950,.57,.011); rustle(406,.24,.021,.012)
      break
    case 'lock':
      rustle(317,.8,.2); rustle(2740,.27,.21)
      ring(112,.92,.23); ring(285,.46,.13); ring(431,.3,.18); ring(1596,.11,.26)
      glide(150,48,1,.007,.94,5.3)
      break
    case 'press':
      rustle(1410,.29,.046,0,.021); ring(197,.58,.031,.035)
      rustle(673,.57,.015,.035); ring(560,.3,.019,.035)
      ring(1539,.21,.034,.037); ring(3170,.095,.016,.037)
      rustle(2846,.32,.021,.104); ring(1101,.23,.01,.104)
      break
    case 'hinge':
      for(let i=0;i<3;i++) {
        glide(226+225*i,139+139*i,.27/(1+i),i*.012,.83)
        glide(129+130*i,168+170*i,.19/(1+i),.58,.49)
      }
      for(let i=0;i<19;i++) rustle(636,.24,.027,.046*i+.011*sin(4*i))
      break
    case 'servo':
      glide(180,441,.22,0,.45); glide(383,884,.079,0,.45)
      glide(446,275,.165,.33,.27); rustle(870,.16,.2,0,.15)
      break
    case 'bounce':
      glide(455,118,.83,0,.265,6.7); glide(919,447,.28,0,.116,5.2)
      rustle(1580,.4,.014); ring(174,.31,.049)
      break
    case 'drum':
      glide(140,51,1,0,.29,2.5); ring(52,.5,.12,.05); rustle(440,.33,.025)
      break
    case 'brush':
      rustle(346,.71,0); rustle(2280,.17,0)
      for(let i=0;i<data.length;i++) data[i]*=sin(Math.PI*i/data.length)**2
      break
    case 'bird':
      glide(2090,3320,.43,0,.09); glide(3500,2630,.35,.094,.104)
      glide(3240,2540,.24,.22,.085); glide(2700,3490,.29,.46,.145)
      break
    case 'air':
      rustle(225,.68,0); rustle(740,.17,0); rustle(2150,.06,0)
      for(let i=0;i<data.length;i++) data[i]*=.78+.22*sin(tau*i/data.length)
      break
    case 'rain': {
      rustle(850,.32,0); rustle(4100,.27,0)
      const rand = noise(27414)
      for(let i=0;i<480;i++) {
        const t=(rand()+1)*length*.5
        rustle(3450+rand()*2000,.18+.12*rand(),.007,t)
        if(i%5===0) ring(1770+rand()*1120,.12,.012,t)
      }
      break
    }
    case 'cup':
      rustle(2030,.62,.018); glide(1970,850,.4,0,.023,5)
      glide(893,1330,.7,.018,.033); glide(1440,1740,.34,.064,.025)
      ring(1510,.31,.237,.02); ring(3157,.093,.151,.019)
      ring(519,.3,.021); rustle(3920,.26,.019,.077)
      break
    case 'drop':
      rustle(2930,.47,.03,.047); glide(196,382,.51,.068,.109)
      glide(235,62,.9,.055,.77,6); rustle(645,.49,.23,.05); rustle(3400,.32,.105,.053)
      for(let i=0;i<7;i++)glide(510+i*50,639+i*103,.25-i*.019,.13+.034*i,.047)
      break
  }
  // Fade the edges, including the wrap of the two independent ambience loops.
  const edge = loops.has(name)?360:36
  for(let i=0;i<edge;i++){
    data[i]*=i/edge
    data[data.length-1-i]*=i/edge
  }
  return data
}

// A short stereo scoring room. Early reflections followed by a darker tail.
export function room(data: Float32Array, side: number, rate: number) {
  const rand = noise(7831+side*19003)
  let tone = 0, env=.6
  const decay=exp(-5.4/rate)
  for(let i=Math.floor(rate*.043);i<data.length;i++) {
    tone += .41*(rand()-tone)
    data[i]=tone*env
    env*=decay
  }
  for(let i=0;i<5;i++) data[Math.floor(rate*(.021+.01*i+side*.003))]+=3.2-i*.42
}
