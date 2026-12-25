import {type C,type Point,TAU,type,paint,oval,tint,pulse,ease,mix,spot} from '../overture/paint.ts'
import ink from '../../art/august/ink.json' with {type:'json'}
import {rand,sat} from '../stage/math.ts'
import {cues,leaves,spokenBound} from './timing.ts'
import {type Shot,alpha,amber,at,cream,edge,filament,flare,lens,mint,plane,plate,portrait,view,zoom} from './stage.ts'

const sockets:Point[]=[[715.4,210.7],[740.4,204.6],[766.1,197.3],[793.7,188.9]]
const stock=plane([675,239.6],[846,197.1],[845.5,456],[651,437])
type Surface=(u:number,v:number)=>Point
type Imprint={path:Path2D,color:string}[]
const cache=new Map<number,Imprint>()
const glyphs:Record<string,{width:number,paths:number[][][]}>=ink

// Carry the original Gotham curves onto the paper. A single contour
// crosses the whole leaf, including the portion starting to curl.
function lettering(word:string,baseline:number,em:number,map:Surface){
  const line=new Path2D()
  const run=Array.from(word,ch=>glyphs[ch])
  const width=run.reduce((s,g)=>s+g.width,0)
  const k=Math.min(em/1000,534/width)
  let x=320-k*width/2
  const onPaper=(u:number,v:number)=>map((x+k*u)/640,(baseline-k*v)/818)
  for(const glyph of run){
    for(const [start,...contour] of glyph.paths){
      line.moveTo(...onPaper(start[0],start[1]))
      for(const [a,b,d,e,f,g] of contour){
        if(d===undefined)line.lineTo(...onPaper(a,b))
        else line.bezierCurveTo(...onPaper(a,b),...onPaper(d,e),...onPaper(f,g))
      }
      line.closePath()
    }
    x+=glyph.width*k
  }
  return line
}

function imprint(day:number,map:Surface=stock){
  const hit=cache.get(day)
  if(hit&&map===stock)return hit
  const done=day===leaves.length
  const rule=new Path2D()
  rule.moveTo(...map(.13,.289));rule.lineTo(...map(.87,.289))
  rule.lineTo(...map(.87,.294));rule.lineTo(...map(.13,.294));rule.closePath()
  const lines:Imprint=[
    {path:lettering(!day?'Estimate':done?'With Codex':'Day',185,71,map),color:'#50362a'},
    {path:rule,color:'#bc854c'},
    {path:lettering(String(!day?5:done?2:day),day&&!done?606:558,350,map),color:done?'#105c58':'#88362b'}
  ]
  if(!day||done)lines.push({path:lettering(done?'weeks':'more years',693,110,map),color:'#50362a'})
  else for(let i=1;i<=14;i++){
    const path=new Path2D()
    path.arc(...map((92+35*(i-1))/640,.867),2.8,0,TAU)
    lines.push({path,color:i<=day?'#286465':'#cca577'})
  }
  if(map===stock)cache.set(day,lines)
  return lines
}

export function preparePaper(){
  imprint(0);imprint(leaves.length)
}
export function releasePaper(){cache.clear()}

// Roll the free edge over a cylinder. The distance around the fold
// comes out of the flat sheet. The back is blank and covers the ink.
// On an upright picture the words stand right above the calendar. There a leaf
// curls only halfway and tears off to the right, below them.
// A new leaf goes every .28 s. Seen flat, its back would light up the dark hall above
// the calendar as often. So it soon turns its edge to us, and its shadow is a light one.
export function leafAt(turn:number,aside=false){
  const radius=.13
  const arc=Math.PI*radius,fold=1-(aside?.62*ease(0,.7,turn):(1+arc)*ease(0,.85,turn))
  const release=ease(aside?.36:.54,1,turn)
  const edge=Math.max(0,Math.min(1,fold+arc/2))
  function bend(v:number):Point{
    const a=Math.PI*sat((v-fold)/arc)
    return [Math.min(v,fold)+radius*Math.sin(a)-Math.max(0,v-fold-arc),
      radius*(1-Math.cos(a))]
  }
  const [top,z0]=bend(0),flat=1-(aside?.3:.8)*ease(.2,.75,turn)
  const map:Surface=(u,v)=>{
    const [d,z]=bend(v)
    const [x,y]=stock(u,(d-top)*flat)
    if(aside)return [x-(z-z0)*171+release*(245+v*26),y-(z-z0)*63+release*(8+u*22)]
    return [x-(z-z0)*171-release*(121+v*71),y-(z-z0)*63-release*(72+u*103)]
  }
  return {edge,map:turn?map:stock}
}

function sheetAt(c:C,index:number,turn:number,aside=false){
  const {edge,map}=leafAt(turn,aside)
  function section(from:number,to:number){
    const p=new Path2D()
    const count=turn?36:1
    for(let j=0;j<=count;j++)p.lineTo(...map(0,mix(from,to,j/count)))
    for(let j=count;j>=0;j--)p.lineTo(...map(1,mix(from,to,j/count)))
    p.closePath()
    return p
  }
  if(edge>0){
    const page=section(0,edge)
    c.save()
    if(turn){
      c.save();c.translate(-3,5+14*turn)
      paint(c,page,'#43221545');c.restore()
    }
    paint(c,page,tint(c,689,226,822,459,'#fff6df','#fffbee','#fff0d0','#f8e2bc'),.86,'#866344')
    c.clip(page)
    for(const {path,color} of imprint(index,map))paint(c,path,color)
    if(turn){
      const [x,y]=map(.5,edge)
      c.fillStyle=tint(c,x,y-40,x,y,'#60351a00','#8a573b12','#5a2b1628')
      c.fillRect(380,-280,820,800)
    }
    c.restore()
  }
  if(edge<1){
    const [x,y]=map(.5,edge)
    paint(c,section(edge,1),tint(c,x,y-114,x+11,y,
      '#ffedca','#f6dbad','#fffbee','#cb9a6e'),.85,'#966844')
  }
}

export function calendarCam(w:number,h:number,t:number){
  const inHall=ease(11.16,13.77,t),out=ease(18.92,21.27,t)
  const f=view(w,h,747,313,751,362,.698,.509,.632)
  return zoom(f,753,320,.86+.18*inHall+.099*ease(13.6,19.1,t),w*((1-inHall)*.12-out*.487))
}
export const almanac:Shot=(c,w,h,t,a,low)=>{
  const f=calendarCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.calendar)
  for(const [i,[x,y]] of sockets.entries()){
    const on=low?1:ease(cues.workers[i]-.08,cues.workers[i]+.04,t)
    if(on===0)continue
    const key=['#ff7465','#ffca75','#ffed96','#77ffe9'][i]
    alpha(c,on,()=>{
      spot(c,x,y,19,21,key,key+'87',key+'00')
      oval(c,x,y,5,5.8,cream)
      flare(c,x,y,18+16*pulse(t,cues.workers[i],.11),key)
    })
  }
  const n=low?leaves.length:leaves.filter(time=>time<=t).length
  sheetAt(c,n,0)
  if(!low){
    for(let i=n-1;i>=Math.max(0,n-2);i--){
      const roll=sat((t-leaves[i])/.41)
      alpha(c,1-ease(.72,.99,roll),()=>sheetAt(c,i,roll,portrait(w,h)))
    }
    if(n===leaves.length)flare(c,803,403,72,cream,.68*pulse(t,18.08,.28))
  }
  c.restore()
}

function dialCam(w:number,h:number,t:number){
  const arrival=ease(18.82,21.52,t)
  const f=view(w,h,673.4,247,794,414,.693,.503,.633)
  return zoom(f,673.4,247,.885+.173*arrival+.075*ease(21.2,25.5,t)+1.43*ease(24.76,27.24,t),
    w*.464*(1-arrival))
}
const coord=(v:number,r=92):Point=>[r*Math.cos(2.39+4.645*v),r*Math.sin(2.39+4.645*v)]
export function pin(w:number,h:number,t:number){
  const [x,y]=coord(.672,100)
  return at(dialCam(w,h,t),673.4+x,247+y)
}

export const meridian:Shot=(c,w,h,t,a)=>{
  const f=dialCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.ring)
  c.translate(673.4,247)
  const n=spokenBound(t)
  const progress=n/100
  const k=ease(21.08,23.46,t)
  const color=mix(0,1,k)>.99?amber:cream
  oval(c,0,0,111,111,tint(c,-24,-93,30,104,'#102842','#0f1c2f','#090f22'))
  const tip=coord(progress)
  for(let i=0;i<68;i++){
    const ph=rand(i*7+13)
    const [x,y]=coord(ph,rand(i+138)*110)
    oval(c,x,y,.41,.6,'#caedf691')
  }
  c.save();c.lineCap='round'
  for(let i=0;i<=100;i++){
    edge(c,coord(i/100,i%10?99:97),coord(i/100,i%10?102:106),i%10?.7:1.5,
      i/100<=progress?amber:'#85accb8f')
  }
  c.beginPath();c.arc(0,0,92,2.39,7.035)
  c.lineWidth=5.8;c.strokeStyle='#586681';c.stroke()
  filament(c,v=>coord(v),0,progress,amber,3.2,98)
  oval(c,...tip,3.4,3.4,cream)
  flare(c,...tip,18+18*pulse(t,cues.starlight[1],.27)+68*ease(24.87,26.61,t),amber,.91)
  c.restore()
  const [x,y]=coord(.416)
  edge(c,coord(.416,85),coord(.416,105),1.66,cream)
  if(k>.29)alpha(c,ease(.29,.79,k),()=>oval(c,x,y,2.8,2.8,cream))
  alpha(c,1-ease(.01,.31,k),()=>type(c,'Previous bound',0,-25,13.7,mint,'700 Gotham','center',145))
  alpha(c,ease(.32,.78,k),()=>type(c,'Proven minimum',0,-25,13.7,mint,'700 Gotham','center',145))
  type(c,n.toFixed(1)+'%',0,19,41,color,'900 Gotham','center',158)
  edge(c,[-57,34],[57,34],.85,'#98ccb371')
  type(c,'Riemann predicted',0,54,12.3,cream,'600 Gotham','center',133)
  type(c,'100%',0,76,20.6,cream,'700 Gotham','center')
  c.restore()
}
