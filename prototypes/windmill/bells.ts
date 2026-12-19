import {type C, type Point, ease, oval, paint, pulse, spot, tint} from '../../src/overture/paint.ts'
import {bellAt} from './puzzle.ts'
import {bells, center, crossing} from './geometry.ts'
import {bolt, brass, edge, light, line} from './gears.ts'
import type {Frame} from './replay.ts'

function latch(frame: Frame, index: number) {
  const bit = 1 << index, {state, arrival} = frame
  const on = !!(state.bells & bit)
  const age = on && bellAt(state.at) === bit ? arrival : Infinity
  return {on, age, open: on ? ease(.12, .61, age) : 0}
}

function wire(c: C, a: Point, b: Point, open: number) {
  const p = new Path2D()
  p.moveTo(...a)
  p.lineTo(...b)
  line(c,p,edge,10,1.3)
  line(c,p,'#995223',7)
  line(c,p,open === 1 ? '#fffbc4' : '#f3be64',3)
}
export function posts(c: C, frame: Frame) {
  bells.forEach((at,i) => {
    const {open} = latch(frame,i)
    wire(c,at,center(i ? 8 : 0),open)
    const [x,y] = at
    spot(c,x+6,y+3,38,16,'#230f1399','#230f1300')
  })
}

function bell(c: C, x: number, y: number, frame: Frame, index: number) {
  const {on, age, open} = latch(frame,index)
  const swing = age < 1.1 ? .49 * Math.sin(age*20) * (1-ease(.05,.89,age)) : 0
  c.save()
  c.translate(x,y)
  oval(c,0,2,23,8,'#814324',0,2,edge)
  oval(c,0,-.7,23,7,brass(c,20),0,1.4,edge)
  paint(c,'M-3 1 V-36 H3 V1 Z','#6e4024',1.6,edge)
  paint(c,'M-1.6 -4 V-36',null,1,'#fcc56a')
  const gem = open > .5 ? '#a4ffdc' : '#52372a'
  oval(c,0,1,10.5,4.1,gem,0,1,edge)
  if (on) {
    const glow = .6 + .4 * pulse(age,.19,.14)
    c.save()
    c.globalAlpha = glow
    spot(c,0,-19,51,52,'#fff68c','#ffe00e00')
    c.restore()
  }
  c.translate(0,-43)
  c.rotate(swing)
  oval(c,0,3,4.5,5.2,brass(c,4),0,1.4,edge)
  oval(c,0,3,1.9,2.3,edge)
  const gold = tint(c,-17,0,17,0,'#9c4b1c','#ffe7a0','#ffc23d','#ce7827','#ffc35d')
  const bright = tint(c,-18,0,18,0,'#db9c29','#fffce2','#fff595','#e9a132','#ffeb8a')
  paint(c,'M-17 29 C-16 25 -12 25 -12 18 C-11 4 11 4 12 18 C12 25 16 25 17 29 Q0 35 -17 29Z',
    on ? bright : gold,1.9,edge)
  paint(c,'M-8 19 Q-8 13 -3 12',null,2.2,'#fffae5')
  paint(c,'M-13 25 Q0 29 13 25',null,1.2,'#965222')
  paint(c,'M-14 26 Q0 30 14 26',null,.8,'#fffabc')
  oval(c,0,30,16.8,4.15,'#643216',0,1.55,edge)
  oval(c,-8*swing,31.5,4.25,4.15,brass(c,4),0,1.1,edge)
  if (on) {
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      paint(c,'M18 10 Q24 14 22 21 M22 5 Q30 11 28 21',null,4.1,'#693919')
      paint(c,'M18 10 Q24 14 22 21 M22 5 Q30 11 28 21',null,2.3,'#fff8bb')
      c.restore()
    }
    light(c,-8,12,pulse(age,.23,.13))
  }
  c.restore()
}

// Each bell folds one half of a red-and-ivory barrier out of the track.
export function mechanisms(c: C, frame: Frame) {
  bells.forEach(([x,y],i) => bell(c,x,y,frame,i))
  c.save()
  c.translate(...crossing(.545))
  c.rotate(.47)
  for (const i of [0,1]) {
    const {open,age} = latch(frame,i)
    c.save()
    c.scale(1,i ? -1 : 1)
    c.translate(0,-15.6)
    oval(c,0,2.2,6.9,6.1,'#743d1e',0,1.5,edge)
    oval(c,0,0,6.6,6.1,brass(c,7),0,1.2,edge)
    c.save()
    c.rotate(-open*Math.PI/2)
    paint(c,'M-3.4 0 V15.5 H3.4 V0 Z','#aa2d1c',1.5,edge)
    paint(c,'M-2.8 5 L2.8 2 V6 L-2.8 9 Z M-2.8 12 L2.8 9 V12.5 L-2.8 15 Z','#fffad3')
    c.restore()
    if (open > .5) oval(c,0,0,4.3,4.1,'#baffcc',0,1,edge)
    else bolt(c,0,0,3.2)
    light(c,0,0,.63*pulse(age,.55,.13))
    c.restore()
  }
  c.restore()
}
