import {type C, oval, paint, pulse, tint, TAU} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {type Frame as View, lens, shot} from '../march/camera.ts'
import {model, atRest} from '../march/windmill.ts'
import {glass} from '../march/marble.ts'
import {type Frame} from './replay.ts'
import {CUP, MILL, legal} from './puzzle.ts'
import {center, marblePosition, marbleScale, tower} from './geometry.ts'
import {roll} from './rolling.ts'
import {whole} from '../stage/whole.ts'
import {gears, light, mount} from './gears.ts'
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

// Extend only bare wood at its painted scale. Stretching the last row
// would turn the shadow of the front corner into a vertical streak.
export function desktop(c:C,im:HTMLImageElement,f:View){
  const l=f.left-1,top=f.top-1,width=f.width+2,bot=f.top+f.width*f.h/f.w+1
  const end=562.5,shade='#160f17',sky='#091928'
  c.fillStyle=sky
  c.fillRect(l,top,width,bot-top)
  c.fillStyle=shade
  c.fillRect(l,end-1,width,Math.max(0,bot-end+1))
  function line(y:number,height:number,flip=false){
    c.save()
    if(flip){
      c.translate(0,y===0?0:2*end)
      c.scale(1,-1)
    }
    const sy=y*im.height/end,sh=height*im.height/end
    c.drawImage(im,0,sy,im.width,sh,0,y,1000,height)
    if(l+width>999)c.drawImage(im,im.width*.985,sy,im.width*.015,sh,999,y,l+width-999,height)
    c.restore()
  }
  line(0,end)
  if(top<47){
    if(top<0)line(0,53,true)
    c.fillStyle=tint(c,0,-54,0,47,sky,sky+'de',sky+'00')
    c.fillRect(l,-54,width,101)
  }
  if(bot>end-26){
    if(bot>end)line(end-26,26,true)
    c.fillStyle=tint(c,0,end-26,0,end+26,shade+'00',shade+'ad',shade)
    c.fillRect(l,end-26,width,53)
  }
}

export function render(c: C, f: View, art: Art, frame: Frame, aids = false,
  options: {surface?: () => void, hideMill?: boolean, track?:number} = {}) {
  const {time, state, move, finish} = frame
  c.save()
  lens(c,f)
  if (options.surface) {
    c.save()
    options.surface()
    c.restore()
  } else {
    desktop(c,art.board,f)
    whole(c)
  }
  ripples(c,time)
  posts(c,frame)
  gears(c,frame,aids,options.track)
  whole(c)
  mechanisms(c,frame)
  whole(c)
  const angle = atRest - 1.47 * (finish - .43 * (1 - Math.exp(-finish/.43)))
  if (!options.hideMill) {
    model(c,art.plaster,tower.x,tower.y,tower.k,angle)
    whole(c)
  }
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
      c.save()
      mount(c,center(i))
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
  glass(c,0,0,0,ctx=>roll(ctx,frame))
  c.restore()
  if (aids && state.at === CUP && move === undefined) {
    const t = time % 2.25
    c.globalAlpha *= .9*Math.sin(TAU*.5*t/2.25)**2
    oval(c,x,y-12,20+5*t,20+5*t,'transparent',0,2.3,'#fffbd6')
  }
  c.restore()
}
