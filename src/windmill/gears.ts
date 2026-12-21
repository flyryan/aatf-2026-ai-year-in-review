import {type C, type Point, type Ink, TAU, oval, paint, spot, tint} from '../overture/paint.ts'
import {bellAt, legal, ports, CUP, MILL} from './puzzle.ts'
import {center, channels, plane, rise, scale, sections, tilt, wheelPose} from './geometry.ts'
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

// Project the Blender extrusions at the film camera's zoom. Their top and
// bottom loops share the same XY transform. Height always projects upwards,
// including while a turntable is moving. No WebGL context or atlas to load.
type Part = {xy:number[][],bottom:number,top:number}
const paths = new Map<Part,Path2D>()
function path(part:Part) {
  let p=paths.get(part)
  if(!p){
    p=new Path2D()
    for(const [x,y] of part.xy)p.lineTo(x,y)
    p.closePath()
    paths.set(part,p)
  }
  return p
}

export function mount(c:C, at:Point, angle=0, z=0){
  c.transform(...plane,at[0],at[1]-z*rise)
  if(angle)c.rotate(angle)
}

// Local vector which becomes a vertical drop after projection. Only the
// near walls are visible. Batch them in one path per machined part.
const determinant=plane[0]*plane[3]-plane[1]*plane[2]
export function extrusion(c:C, part:Part, angle:number, top:Ink, side:Ink, width=1, depth?:Point){
  const k=(part.top-part.bottom)*rise/determinant
  const dx=depth?.[0]??k*(plane[0]*Math.sin(angle)-plane[2]*Math.cos(angle))
  const dy=depth?.[1]??k*(plane[0]*Math.cos(angle)+plane[2]*Math.sin(angle))
  const walls=new Path2D()
  let [x,y]=part.xy.at(-1)!
  for(const [u,v] of part.xy){
    if((u-x)*dy<(v-y)*dx){
      walls.moveTo(x,y)
      walls.lineTo(u,v)
      walls.lineTo(u+dx,v+dy)
      walls.lineTo(x+dx,y+dy)
      walls.closePath()
    }
    x=u;y=v
  }
  // The bottom silhouette closes the hairline between adjacent walls.
  c.save()
  c.translate(dx,dy)
  paint(c,path(part),side,width,edge)
  c.restore()
  paint(c,walls,side)
  paint(c,path(part),top,width,edge)
}

function gold(c:C,angle:number,r:number){
  // The warm window reflection is stationary while the teeth turn.
  const x=r*(.78*Math.cos(angle)+.62*Math.sin(angle))
  const y=r*(.62*Math.cos(angle)-.78*Math.sin(angle))
  return tint(c,-x,-y,x,y,'#925023','#ffcf72','#fff4bc','#c87e37','#85431e','#ffdc83')
}

// A turned brass skirt. Under this orthographic lens horizontal circles
// project to ellipses with horizontal major axes, regardless of rotation.
type Drum = {radius:number,bottom:number,top:number}
export function barrel(c:C,at:Point,p:Drum){
  const r=p.radius*scale, b=r*tilt, h=(p.top-p.bottom)*rise
  c.save()
  c.translate(at[0],at[1]-p.top*rise)
  const wall=new Path2D()
  wall.ellipse(0,h,r,b,0,0,Math.PI)
  wall.lineTo(-r,0)
  wall.ellipse(0,0,r,b,0,Math.PI,0,true)
  wall.closePath()
  const ink=tint(c,-r,0,r,0,'#431e17','#a35223','#e8a955','#965025','#6e321d','#412122','#a5652d')
  paint(c,wall,ink,1.1,edge)
  if(h>5){
    const ridge=new Path2D()
    ridge.ellipse(0,h-1.95,r,b,0,0,Math.PI)
    line(c,ridge,'#652f1a',1.8)
    line(c,ridge,'#ffdc81',.71,-1)
  }
  c.restore()
}

type Rail = {at:Point, angle:number, active:boolean, kind:'arm'|'bridge'|'launch'}
function bed(c:C, rail:Rail){
  const {at,angle,kind,active}=rail
  const p=sections[`${kind}Bed`]
  c.save()
  mount(c,at,angle,p.top)
  extrusion(c,p,angle,active?'#097e81':'#bf722e','#66361f',1.15)
  c.save()
  c.clip(path(p))
  const track=new Path2D()
  for(const [x,y] of channels[kind])track.lineTo(x,y)
  line(c,track,active?'#49eee2':'#ffbe54',8.2)
  line(c,track,active?'#cdfff4':'#ffec9f',4.1)
  c.restore()
  c.restore()
}

function lips(c:C,{at,angle,kind}:Rail){
  for(const side of ['Left','Right'] as const){
    const p=sections[`${kind}${side}`]
    c.save()
    mount(c,at,angle,p.top)
    const x=24*Math.cos(angle-.57), y=-24*Math.sin(angle-.57)
    const t=kind==='arm'?28:55
    const top=tint(c,t-x,-y,t+x,y,'#bd732f','#ffcf68','#fff5be','#f0b657','#bb6e2e')
    extrusion(c,p,angle,top,'#99552b',.8)
    c.clip(path(p))
    line(c,path(p),'#fff7bd',.95)
    c.restore()
  }
}

function socket(c:C,i:number,lit:boolean){
  const fixed=i>=CUP, p=fixed?sections.cup:sections.hub
  const r=p.radius
  const at=center(i)
  c.save()
  mount(c,at,0,p.top)
  oval(c,0,0,r,r,brass(c,r),0,1.25,edge)
  oval(c,0,0,r-1.7,r-1.7,'transparent',0,.82,'#fff0ad')
  const seat=fixed?sections.cradle:sections.seat
  const s=seat.radius
  oval(c,0,0,s,s,lit?'#135453':'#562b1d',0,1.32,edge)
  c.restore()
  barrel(c,at,seat)
  c.save()
  mount(c,at,0,seat.top)
  oval(c,0,0,s,s,lit?'#c6fff1':brass(c,s),0,1.07,steel)
  oval(c,0,0,s-1.83,s-1.83,lit?'#117f79':'#301d21',0,.8,lit?'#fff':'#78401f')
  oval(c,.55,1.15,s-3.1,s-3.1,tint(c,0,-s,0,s,...(lit?
    ['#105457','#139b92','#49c7a4']:['#231721','#362023','#754025'])))
  c.restore()
}

function face(c:C,i:number,angle:number){
  c.save()
  mount(c,center(i),0,sections.rim.top)
  const r=sections.rim.radius
  oval(c,0,0,r,r,brass(c,r),0,1.3,edge)
  oval(c,0,0,r-1.35,r-1.35,'transparent',0,.87,'#fff0b9')
  oval(c,0,0,r-3.9,r-3.9,'#814224',0,.94,'#75361d')
  const walnut=tint(c,10,-34,-12,34,'#5e3426','#994b27','#9c5b32','#54291f')
  const enamel=tint(c,-3,-32,1,31,'#112b38','#245052','#26403e','#172731')
  const wood=oval(c,0,0,sections.deck.radius,sections.deck.radius,bellAt(i)?enamel:walnut,0,1.42,edge)
  c.save()
  c.clip(wood)
  c.rotate(angle)
  for(let j=0;j<7;j++){
    const b=-31+j*10.5
    c.fillStyle='#220f1178'
    c.fillRect(b,-34,1.17,70)
    c.fillStyle='#fff2ba61'
    c.fillRect(b+1.2,-34,.72,70)
    c.fillStyle='#3c15162e'
    c.fillRect(b+6.8,-34,.7,70)
  }
  c.restore()
  c.rotate(angle)
  for(let k=0;k<4;k++){
    c.rotate(quarter)
    bolt(c,25.25,25.25,1.55)
  }
  c.restore()
}

export function gears(c:C, frame:Frame, aids:boolean, track?:number){
  const {state,move}=frame
  if(track===undefined&&typeof move==='number'&&frame.progress>0)track=move
  const wheels=state.wheels.map((_,i)=>({...wheelPose(frame,i),i,at:center(i)}))
  const connected=state.wheels.map(()=>[] as number[])
  const seated=state.at
  if(aids && move===undefined || track!==undefined){
    for(const to of track===undefined?legal(state):[track]){
      if(to==='turn')continue
      if(seated===CUP)connected[6].push(3)
      else if(to===MILL)connected[2].push(1)
      else{
        const side=[-3,1,3,-1].indexOf(to-seated)
        connected[seated].push(side)
        connected[to].push((side+2)%4)
      }
    }
  }
  for(const {at:[x,y]} of wheels){
    spot(c,x+5,y+14,61,46,'#1e0e11ee','#1d0b119c','#1b121100')
  }
  for(const i of [CUP,MILL]){
    const [x,y]=center(i)
    spot(c,x+4,y+10,32,21,'#1d0d10e0','#20101000')
  }
  for(const {at,teeth,height} of [...wheels].sort((a,b)=>a.height-b.height)){
    c.save()
    mount(c,at,teeth,sections.crown.top+height)
    extrusion(c,sections.crown,teeth,gold(c,teeth,45),'#85411f',.97)
    c.restore()
  }
  for(const {at} of wheels)barrel(c,at,sections.rim)
  for(const i of [CUP,MILL])barrel(c,center(i),sections.cup)
  const moving=move!==undefined && track===undefined
  const rails:Rail[]=[
    {at:center(6),angle:Math.PI,kind:'launch',active:seated===CUP},
    {at:center(2),angle:0,kind:'bridge',active:track===MILL||connected[2].includes(1)}
  ]
  for(const {at,i,angle} of wheels){
    face(c,i,angle)
    for(const k of ports(i,0)){
      const d=(k+state.wheels[i])%4
      rails.push({at,angle:angle+(k-1)*quarter,kind:'arm',active:!moving&&connected[i].includes(d)})
    }
  }
  for(const rail of rails){
    c.save()
    c.translate(2.4,3.4)
    mount(c,rail.at,rail.angle)
    paint(c,path(sections[`${rail.kind}Bed`]),'#200e1166')
    c.restore()
  }
  rails.forEach(rail=>bed(c,rail))
  rails.forEach(rail=>lips(c,rail))
  for(const {i} of wheels){
    socket(c,i,connected[i].length>0 && i!==seated && !moving)
    if(aids&&i===seated&&!moving){
      c.save()
      mount(c,center(i),0,sections.seat.top)
      paint(c,'M-22 1 A22 22 0 0 1 18 -13',null,5.6,edge)
      paint(c,'M-22 1 A22 22 0 0 1 18 -13',null,3.15,'#fffbe0')
      paint(c,'M11 -12 L22 -7 L22 -20 Z','#fffbe0',1.25,edge)
      c.restore()
    }
  }
  socket(c,CUP,false)
  socket(c,MILL,state.bells===3)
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
