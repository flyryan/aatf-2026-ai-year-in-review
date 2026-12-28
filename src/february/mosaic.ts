// Original rotational puzzle for the music box. These shapes illustrate a
// rule, not a benchmark example. Times are seconds after the music's last E.
import {type C, type Point, ease, mix, oval, paint, pulse, spot, tint} from '../overture/paint.ts'
import {emptied} from '../overture/kept.ts'

export const cols=13,rows=9
export const turns=[2.38,3.63,4.13,6.38] as const
export const lock=7.25
// One lacquered sail, starting at the hub and widening towards the tip.
const blade=[
  [0,-1,1],[1,-1,3],[0,-2,1],[1,-2,2],[2,-2,4],
  [0,-3,3],[1,-3,1],[2,-3,2],[3,-3,4],[1,-4,4],[2,-4,2]
] as const
type Enamel=0|1|2|3|4|5
type Piece={x:number,y:number,face:Enamel,turn:number,reveal:number,show:number}

export function rotate(x:number,y:number,k:number):Point{
  for(let i=0;i<k;i++) [x,y]=[-y,x]
  return [x,y]
}
function layout(){
  const plan:Piece[]=[]
  for(let y=-4;y<=4;y++)for(let x=-6;x<=6;x++){
    // The postcard separates along the socket lines from lower left to upper right.
    const reveal=.69+(x+6)*.057+(4-y)*.069
    const center=x===0&&y===0
    plan.push({x,y,face:center?5:0,turn:-1,reveal,show:center?2.01:Infinity})
  }
  for(const [k,at] of turns.entries()){
    for(const [dx,dy,face] of blade){
      const [x,y]=rotate(dx,dy,k)
      const tile=plan.find(p=>p.x===x && p.y===y)!
      tile.face=face
      tile.turn=k
      // Gemini 3 Pro fills 18 of the 45 coloured positions, including
      // the hub. The outer two sectors wait for the second score.
      const radius=Math.hypot(x,y)
      const held=(k===1||k===2)&&radius>2
      tile.show=held?5.54+(k-1)*.38+.133*(radius-Math.sqrt(5)):at+.106*(radius-1)
    }
  }
  return plan
}
export const pieces=layout()
export const flipTime=.344

// Projection of the recessed display in the existing 820-unit case drawing.
// Keep the horizontal tile bearings parallel to the grain of the lid. The
// near edge is slightly taller than the far edge in this three-quarter view.
export const socket=(u:number,v:number):Point=>[
  mix(139+24*v,477+24*v,u),mix(157+253*v,133+229*v,u)
]
const p=socket
const cut=(inset:number)=>{
  const path=new Path2D()
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
    path.lineTo(...p(x?(1-inset/cols):inset/cols,y?(1-inset/rows):inset/rows))
  }
  path.closePath()
  return path
}
const edge='#301c14'
const colors=[
  ['#566071','#343e50','#202a3b','#131c2c'],
  ['#ff9b62','#e74f31','#b82e22','#731a1b'],
  ['#fffeda','#fff1bb','#efc986','#b68542'],
  ['#fff8a3','#f4b148','#dc7c27','#97551d'],
  ['#91ecda','#4ab8ac','#24837d','#10515a'],
  ['#f9dc86','#bd7d34','#724122','#532d1c']
]
const res=112
let faces:HTMLCanvasElement[]|undefined
emptied(()=>{faces=undefined;cards=new WeakMap()},'february')
function enamel(i:number){
  const el=document.createElement('canvas')
  el.width=el.height=res
  const c=el.getContext('2d',{willReadFrequently:true})!
  c.scale(res/100,res/100)
  const [shine,top,body,shade]=colors[i]
  paint(c,'M4 12Q4 4 13 4H87Q96 4 96 12V88Q96 96 87 96H13Q4 96 4 88Z',shade,5,'#130e13')
  paint(c,'M5 12Q5 5 13 5H87L94 10L89 85L10 88Z',tint(c,15,0,23,87,shine,body,shade))
  paint(c,'M10 17Q10 10 16 10H83Q88 10 88 17V78Q88 84 82 84H16Q10 84 10 78Z',
    tint(c,60,5,19,84,top,body,body))
  paint(c,'M11 18Q10 11 18 11H85Q69 16 46 16Q19 16 11 27Z','#ffffd859')
  paint(c,'M90 12 L94 11 V85L88 90Z','#fff3ba33')
  paint(c,'M8 76L11 83H83L87 81L84 87H16Q8 87 8 76','#fff8bc39')
  if(i===5){
    oval(c,50,51,46,46,'#2d1712',0,3,'#281514')
    oval(c,50,48,43,43,tint(c,30,8,58,86,'#fff2a1','#da9140','#805029'))
    oval(c,50,48,34,34,'#63371a',0,2,'#ffe9a1')
    oval(c,50,47,29,29,tint(c,27,21,71,61,'#fff5ad','#f4b749','#aa5b22'),0,2,'#723d26')
    paint(c,'M29 46Q34 23 56 24Q40 25 29 46','#fff8c4')
  }
  return el
}
export function prepareTiles(){return faces??=colors.map((_,i)=>enamel(i))}

// Positive depth is towards the lens. A tile turns about a horizontal
// pin, revealing a narrow brass edge when both broad faces are edge-on.
function spin(c:C,x:number,y:number,u:number,front:HTMLCanvasElement,back:HTMLCanvasElement,photo:boolean){
  const angle=Math.PI*ease(0,1,u)
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const f=Math.abs(cs)
  const vx=.194*sn, vy=.138*sn
  const thickness=.102*sn
  const turn=cs>=0?1:-1
  const ax=turn*vx,ay=f+turn*vy
  // All four visible corners and the lip share the same projected axis.
  const side=new Path2D()
  side.moveTo(-.486+vx*.49,.49*(cs+vy))
  side.lineTo(.486+vx*.49,.49*(cs+vy))
  side.lineTo(.47-vx*.49,-.49*(cs+vy)+thickness)
  side.lineTo(-.47-vx*.49,-.49*(cs+vy)+thickness)
  side.closePath()
  paint(c,side,tint(c,0,-.19,0,.17,'#562e16','#e8b95c','#ad6124','#4d2a17'),.035,edge)
  c.save()
  c.transform(1,0,ax,ay,.007*f,thickness*.47)
  if(cs>=0&&photo){
    const cw=front.width/cols,ch=front.height/rows
    c.drawImage(front,(x+6)*cw,(y+4)*ch,cw,ch,-.498,-.499,.996,.998)
  }else c.drawImage(cs>=0?front:back,-.5,-.5,1,1)
  c.fillStyle=cs>=0?'rgba(255,226,134,'+(.27*sn)+')':'rgba(31,10,3,'+(.54*sn)+')'
  c.fillRect(-.46,-.46,.92,.92)
  c.restore()
}

// The source is sampled from the exact postcard paint function. Precompute it
// only once, before playback, to avoid a framebuffer readback on the beat. The
// tiles are a step of their own, and so is each column of the postcard.
let cards=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
export function* prepareCard(im:HTMLImageElement,draw:(ctx:C)=>void){
  if(!faces){prepareTiles();yield}
  if(cards.has(im))return
  const el=document.createElement('canvas')
  el.width=cols*res;el.height=rows*res
  const c=el.getContext('2d',{willReadFrequently:true})!
  // Sample each column along its own bearing, compensating for the keystone.
  for(let x=0;x<cols;x++){
    const [ox,oy]=p((x+.5)/cols,0)
    const h=253-24*(x+.5)/cols
    c.save()
    c.beginPath();c.rect(x*res,0,res,el.height);c.clip()
    c.translate((x+.5)*res,0)
    const d=(338/cols)*(h/rows)+(24/cols)*(24/rows)
    c.transform(res*h/rows/d,res*24/cols/d,-res*24/rows/d,res*338/cols/d,0,0)
    c.translate(-ox,-oy)
    draw(c)
    c.restore()
    yield
  }
  cards.set(im,el)
}
function trim(c:C,f:number){
  const band=cut(-.075)
  const brass=tint(c,138,135,487,397,'#ba7e3e','#fff5b0','#9e5429','#c88436','#ffe3a2')
  c.save();c.globalAlpha*=f
  paint(c,band,null,7,edge)
  paint(c,band,null,4.6,brass)
  for(const [x,y,angle] of [[139,157,0],[477,133,Math.PI*.5],[501,362,Math.PI],[163,410,-Math.PI*.5]]){
    c.save();c.translate(x,y);c.rotate(angle-.09)
    paint(c,'M-4 -4H26Q17 2 13 11Q0 18 -4 26Z',brass,1.6,edge)
    oval(c,4,4,3.5,3.5,'#6a351c',0,1.25,'#fff2a6')
    paint(c,'M2 5L6 3',null,.9,'#cc9442')
    c.restore()
  }
  c.restore()
}

export function mosaic(c:C,t:number,image:HTMLImageElement){
  if(t<.64)return
  const deck=cards.get(image)
  if(!deck)return
  const tiles=prepareTiles()
  const ready=ease(.65,1.21,t)
  if(t>=2.27)paint(c,cut(0),'#190f12')
  for(const {x,y,reveal,show,face} of pieces){
    if(t<reveal)continue
    const u=(x+6.5)/cols,v=(y+4.5)/rows
    const [px,py]=p(u,v)
    const step=(253-24*u)/rows
    c.save()
    c.transform(338/cols,(-24-24*v)/cols,24/rows,step,px,py)
    c.fillStyle='#191016'
    c.fillRect(-.506,-.509,1.012,1.018)
    if(t<reveal+flipTime)spin(c,x,y,(t-reveal)/flipTime,deck,tiles[0],true)
    else if(t<show)c.drawImage(tiles[0],-.5,-.5,1,1)
    else if(t<show+flipTime)spin(c,x,y,(t-show)/flipTime,tiles[0],tiles[face],false)
    else c.drawImage(tiles[face],-.5,-.5,1,1)
    c.restore()
  }
  trim(c,ready)
  if(t<2.4)return
  c.save()
  c.clip(cut(.04))
  // A reflection from the desk lamp crosses the enamel as the last
  // sector clicks home. The disc itself never slides across the board.
  const k=ease(lock-.06,lock+1.29,t)
  if(k>0&&k<1){
    const x=35+625*k
    c.fillStyle=tint(c,x-106,238,x+59,300,'#ffe8a300','#ffefa33b','#ffebad0c','#ffebad00')
    c.fillRect(95,110,457,326)
  }
  spot(c,200,145,304,202,'#ffc16b20','#ffb65b00')
  c.restore()
  const [x,y]=p(.5,.5)
  const glint=pulse(t,lock,.194)+.55*pulse(t,2.341,.169)
  if(glint>.008){
    c.save();c.translate(x,y);c.globalAlpha*=glint
    spot(c,0,0,49,53,'#fff7aecc','#ffcd4c00')
    c.rotate(.15+glint*.28)
    c.scale(glint,glint)
    paint(c,'M-25 0Q-1 -1 0 -24Q2 -1 25 0Q1 1 0 24Q-1 1 -25 0Z','#fff9c8')
    c.restore()
  }
}
