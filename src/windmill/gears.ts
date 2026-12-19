import {type C, type Ink, TAU, oval, paint, spot, tint} from '../overture/paint.ts'
import {bellAt, drive, legal, ports, CUP, MILL} from './puzzle.ts'
import {bridge, center, plane} from './geometry.ts'
import type {Frame} from './replay.ts'

export const edge = '#382216'
const steel = '#36282a'
const quarter = Math.PI / 2
export const brass = (c: C, r: number) => tint(c,-r*.74,-r,.55*r,r,
  '#845028','#ffd57a','#fff3b0','#cb8034','#81451f','#f3b957')

export function line(c: C, p: Path2D, ink: Ink, w: number, y = 0) {
  c.save()
  c.translate(0,y)
  c.lineWidth = w
  c.lineCap = 'butt'
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.stroke(p)
  c.restore()
}
export function bolt(c: C, x: number, y: number, r = 1.9) {
  oval(c, x, y+.8, r, r, edge)
  oval(c, x, y, r, r, '#f7ce77', 0, .65, '#693615')
  const p = new Path2D()
  p.moveTo(x-r*.62, y+r*.42)
  p.lineTo(x+r*.62, y-r*.42)
  line(c,p,'#6e3713',r*.5)
}

function crown(r: number) {
  const ring = new Path2D()
  for (let i=0; i<28; i++) {
    for (const [dx, step] of [[0,0],[.11,0],[.2,1],[.55,1],[.65,0]]) {
      const a = (i + dx) * TAU / 28, d = r + step * 4
      ring.lineTo(d*Math.cos(a), d*Math.sin(a))
    }
  }
  ring.closePath()
  return ring
}
// Allocate the paths only when the box is first drawn. Loading the
// camera and timing modules also works without a browser canvas.
function paths(){
  const arm = new Path2D('M0 0 V-45')
  const lock = new Path2D()
  lock.moveTo(...bridge[0])
  lock.bezierCurveTo(...bridge[1],...bridge[2],...bridge[3])
  const approach = new Path2D()
  approach.moveTo(...center(CUP))
  approach.lineTo(...center(6))
  return {teeth:crown(38),clutch:crown(47.5),arm,lock,approach}
}
let parts:ReturnType<typeof paths>

function rails(c: C, path: Path2D, active = false) {
  line(c, path, '#331a1588', 21, 3.3)
  line(c, path, edge, 20, 1.6)
  line(c, path, '#985529', 18, 1.4)
  line(c, path, edge, 20)
  line(c, path, '#efb951', 17.4)
  line(c, path, '#fff2aa', 15.2)
  line(c, path, '#763a19', 11.8)
  line(c, path, active ? '#118991' : '#b96b2a', 9)
  line(c, path, active ? '#90fff0' : '#ffbc58', 6.8, .7)
  line(c, path, active ? '#faffdc' : '#ffe398', 3.4, .9)
}

export function socket(c: C, radius = 11.5, lit = false) {
  oval(c,0,0,radius,radius,brass(c,radius),0,1.4,edge)
  oval(c,0,0,radius-2.65,radius-2.65,lit ? '#c6fff1' : '#5c311c',0,1.1,steel)
  oval(c,.2,1.4,radius-4,radius-4,lit ? '#118780' : '#301f20',0,.75,lit ? '#fff' : '#f5ad53')
}

export function fixedRails(c: C, frame: Frame) {
  const {approach,lock} = parts
  const live = frame.state.at === CUP
  rails(c, approach, live)
  rails(c, lock, frame.state.bells === 3 && frame.arrival > .55)
  for (const i of [CUP, MILL]) {
    c.save()
    c.translate(...center(i))
    c.scale(1,.76)
    socket(c,18.2, i === MILL && frame.state.bells === 3)
    c.restore()
  }
}
function base(c: C, load: number, i: number, angle: number) {
  const [x,y] = center(i)
  spot(c,x+3,y+10,62,44,'#220f10e0','#1b121193','#1b121100')
  c.save()
  c.transform(...plane,x,y)
  c.rotate(angle + (i%2 ? TAU/56 : 0))
  const gear = load > 0 ? parts.clutch : parts.teeth
  if (load > 0) {
    const scale = .8+.2*load
    c.scale(scale,scale)
  }
  c.save()
  c.translate(2.9*Math.sin(angle), 4.5*Math.cos(angle))
  paint(c,gear,'#8d4423',2,edge)
  c.restore()
  paint(c,gear,brass(c,41),1.25,edge)
  c.restore()
}
function face(c: C, i: number, angle: number, seated: boolean, connected: number[], moving: boolean) {
  c.save()
  c.transform(...plane, ...center(i))
  // The lighting on the bevel stays fixed as the planks turn.
  oval(c,0,0,38.1,38.1,'#814724',0,2,edge)
  oval(c,0,-.7,37.4,37.4,brass(c,38),0,1.2,edge)
  oval(c,0,-.7,34.6,34.6,'#8a4e2c',0,1.1,'#fff3ba')
  const walnut = tint(c,10,-34,-12,34,'#5e3426','#994b27','#9c5b32','#54291f')
  const enamel = tint(c,-3,-32,1,31,'#112b38','#245052','#26403e','#172731')
  const wood = oval(c,0,-.7,32.2,32.2, bellAt(i) ? enamel : walnut,0,1.6,edge)
  c.save()
  c.clip(wood)
  c.rotate(angle)
  for (let j=0; j<7; j++) {
    const b = -31 + j*10.5
    c.fillStyle = '#220f1178'
    c.fillRect(b,-34,1.17,70)
    c.fillStyle = '#fff2ba61'
    c.fillRect(b+1.2,-34,.72,70)
    c.fillStyle = '#3c15162e'
    c.fillRect(b+6.8,-34,.7,70)
  }
  c.restore()
  c.save()
  c.rotate(angle)
  for (let k=0; k<4; k++) {
    c.rotate(quarter)
    bolt(c,25,25,1.58)
  }
  for (const k of ports(i,0)) {
    c.save()
    c.rotate(k*quarter)
    const d = (k + Math.round(angle / quarter) + 4) % 4
    rails(c,parts.arm,!moving && connected.includes(d))
    c.restore()
  }
  c.restore()
  socket(c,11.25,connected.length > 0 && !seated && !moving)
  if (seated && !moving) {
    // A short arrow around the seat shows the direction of a press.
    paint(c,'M-20 1 A20 20 0 0 1 16 -12',null,5.6,edge)
    paint(c,'M-20 1 A20 20 0 0 1 16 -12',null,3.1,'#fffbe0')
    paint(c,'M9 -11 L20 -6 L20 -19 Z','#fffbe0',1.25,edge)
  }
  c.restore()
}
export function gears(c: C, frame: Frame, aids: boolean, track?:number) {
  parts ??= paths()
  const {state, progress, move} = frame
  const turning = move === 'turn'
  const angles = state.wheels.map((n,i) => quarter*(n + (turning ? drive(state.at,i)*progress : 0)))
  const connected = state.wheels.map(() => [] as number[])
  const seated = state.at
  if (aids && move === undefined || track !== undefined) {
    for (const to of track === undefined ? legal(state) : [track]) {
      if (to === 'turn') continue
      if (seated === CUP) connected[6].push(3)
      else if (to === MILL) connected[2].push(1)
      else {
        const side = [-3,1,3,-1].indexOf(to - seated)
        connected[seated].push(side)
        connected[to].push((side+2)%4)
      }
    }
  }
  angles.forEach((a,i) => {
    const load = i === seated ? (turning || move === undefined ? 1 : Math.max(0,1-4*progress)) :
      i === frame.next.at ? Math.max(0,4*progress-3) : 0
    base(c,load,i,a)
  })
  fixedRails(c,frame)
  angles.forEach((a,i) => face(c,i,a,aids && i === seated,connected[i],move !== undefined && track === undefined))
}

export function light(c: C, x: number, y: number, size: number, ink = '#fffce0') {
  if (size <= .01) return
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  spot(c,0,0,17,17,'#ffc244bb','#ffd44300')
  paint(c,'M-10 0Q0 0 0 -14Q0 0 10 0Q0 0 0 14Q0 0 -10 0Z',ink)
  c.restore()
}
