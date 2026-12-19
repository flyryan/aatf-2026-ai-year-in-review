import {type C, oval, paint, pulse, TAU} from '../../src/overture/paint.ts'
import {rand} from '../../src/stage/math.ts'
import {type Frame as View, lens, plate, shot} from '../../src/march/camera.ts'
import {model, atRest} from '../../src/march/windmill.ts'
import {glass} from '../../src/march/marble.ts'
import {type Frame} from './replay.ts'
import {CUP, MILL, legal} from './puzzle.ts'
import {center, marblePosition, marbleRadius, marbleScale, tower} from './geometry.ts'
import {gears, light} from './gears.ts'
import {posts, mechanisms} from './bells.ts'

export type Art = {board: HTMLImageElement, plaster: HTMLImageElement}
export {marblePosition, marbleLens} from './geometry.ts'
export function view(w: number, h: number, stacked: boolean) {
  if (stacked) {
    // Reserve the upper title and lower controls as the phone approaches
    // square. Keep the two bells and all four vane tips between them.
    const width = Math.max(521, 701*w/h)
    return shot(w,h,680,224,width,.5,.436 + .043*Math.min(1,Math.max(0,h/w-1.34)))
  }
  return shot(w,h,680,246,Math.max(932, 530*w/h),.683,.46)
}

function ripples(c: C, t: number) {
  for (const [x,y] of [[652,171],[705,182],[617,230],[579,253],[647,273],[583,290],
    [746,313],[808,333],[794,349],[651,369],[704,392],[625,357]]) {
    const phase = (t * .38 + rand(x*2)) % 1
    c.save()
    c.translate(x-3*phase,y+3*phase)
    c.globalAlpha *= .78 * Math.sin(phase * Math.PI)**2
    paint(c,'M-12 2 Q-7 1 -4 -1 Q1 1 11 -1 Q6 2 -3 1 Q-6 3 -12 2','#fff0cc')
    paint(c,'M3 4 L6 3',null,.81,'#fff5dd')
    c.restore()
  }
}

export function render(c: C, f: View, art: Art, frame: Frame, aids = false,
  options: {surface?: () => void, hideMill?: boolean} = {}) {
  const {time, state, progress, move, finish} = frame
  c.save()
  lens(c,f)
  if (options.surface) {
    c.save()
    options.surface()
    c.restore()
  } else plate(c,art.board,f)
  ripples(c,time)
  posts(c,frame)
  gears(c,frame,aids)
  mechanisms(c,frame)
  const angle = atRest - 1.47 * (finish - .43 * (1 - Math.exp(-finish/.43)))
  if (!options.hideMill) model(c,art.plaster,tower.x,tower.y,tower.k,angle)
  if (finish > 0) {
    light(c,tower.x,tower.y-82,pulse(finish,.16,.13))
    for (let j=0; j<11; j++) {
      const x = 572 + rand(j+356)*232, y = (j%2 ? 145 : 349) + rand(j+183)*46
      light(c,x,y,(.49+.23*rand(j+7))*pulse(finish,.23+j*.115,.17))
    }
  }
  if (aids && move === undefined) {
    for (const i of legal(state)) {
      if (i === 'turn') continue
      const [x,y] = center(i)
      c.save()
      c.translate(x,y)
      c.transform(1,.2,-.45,.74,0,0)
      const r = (i === MILL ? 24 : 17) + Math.cos(time*3)*1.6
      oval(c,0,0,r,r,'transparent',0,5,'#123839')
      oval(c,0,0,r,r,'transparent',0,2.9,'#b9fff3')
      c.restore()
    }
  }
  const [x,y] = marblePosition(frame)
  const k = marbleScale
  c.save()
  c.translate(x,y)
  c.scale(k,k)
  // One revolution seats the inner strands in the same pose at both ends.
  glass(c,0,0,move === 'turn' ? 0 : progress*TAU*marbleRadius)
  c.restore()
  if (aids && state.at === CUP && move === undefined) {
    const t = time % 2.25
    c.globalAlpha *= .9*Math.sin(TAU*.5*t/2.25)**2
    oval(c,x,y-12,20+5*t,20+5*t,'transparent',0,2.3,'#fffbd6')
  }
  c.restore()
}
