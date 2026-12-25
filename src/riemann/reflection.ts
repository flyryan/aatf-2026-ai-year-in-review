import {type C,ease,TAU,paint,pulse,tint,mix,oval,spot} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {dissolve,halo,line,sparkle,track} from './light.ts'
import {type Paper,type Pose,unit,fold} from './origami.ts'
import {whole} from '../stage/whole.ts'

export function eyes(t:number){
  // The closer eye leads the more distant one by just under two frames.
  const look=track(t,[[60.52,1],[61.34,-.066],[61.93,0],[62.77,.062],[63.29,-.07],[63.94,-.09],[64.62,.472],[66.3,.363]])
  const rise=track(t,[[60.62,-15],[61.34,4],[62.51,-27],[63.25,-14],[63.81,11],[64.42,-5],[65.61,-14],[66.72,-16]])
  const lid=pulse(t,61.74,.093)+pulse(t,63.97,.09)
  return {lid,look,rise,x:505+52*look,y:370+rise}
}
const field=Array.from({length:249},(_,i)=>({
  angle:i*TAU/249,r:.58+.2*rand(i+12),outer:.873+.06*rand(i*12),a:.19+.56*rand(i),
  width:.003+.012*rand(13*i),kind:rand(i*772)>.51?'#ffd479':'#371516'
}))
export function reflex(id:Paper,t:number):Pose{
  const a=(t-63.8)*1.67+(id===1?.2:3.341)
  const z=4.42-.35*Math.sin(a)
  const collapse=1-ease(66.85,68.84,t)
  const pos:[number,number,number]=[.481*Math.cos(a)*collapse,-.202*Math.sin(2*a+.81*id)*collapse,z]
  const heading=unit([-.481*Math.sin(a),-.404*Math.cos(2*a+.81*id),-.35*Math.cos(a)])
  return {at:pos,heading,roll:.26+.38*Math.cos(a*.887),size:(.319+.072*id)*collapse}
}
// Two trails, and the bird on each.
function mirrored(c:C,t:number,draw:()=>void){
  const inView=ease(63.48,65.85,t)
  if(inView<=.001)return
  c.scale(.0081,.0079)
  dissolve(c,inView,draw)
}
const reflected=([0,1] as const).flatMap(id=>[(c:C,t:number)=>mirrored(c,t,()=>{
  c.globalCompositeOperation='screen'
  for(let i=1;i<47;i++){
    const a=reflex(id,t-i*.019).at,b=reflex(id,t-(i-1)*.019).at
    dissolve(c,(1-i/47)*.81,()=>{
      const r=430/a[2],s=430/b[2]
      line(c,[a[0]*r,a[1]*r],[b[0]*s,b[1]*s],1.74,id?'#ffd893':'#ffface')
      halo(c,a[0]*r,a[1]*r,5.6,5.6,id?'rose':'gold')
    })
  }
}),(c:C,t:number)=>mirrored(c,t,()=>{
  const p=reflex(id,t)
  if(p.size>.001)fold(c,p,t*11+id,.43,id,107)
})])

// Work in units of one iris. This keeps the cornea, star field and the
// reflections sharp as they grow from a few pixels to a full frame.
function iris(c:C){
  const g=c.createRadialGradient(-.021,-.03,.1,0,0,.971)
  for(const [a,col] of [[0,'#191017'],[.49,'#1c0d14'],[.83,'#703218'],[.96,'#3e130b'],[1,'#130e0f']] as const)g.addColorStop(a,col)
  oval(c,0,0,1,1,g,0,.019,'#140e0c')
  const bull=c.createLinearGradient(0,-1,0,1)
  bull.addColorStop(0,'#520e0c00')
  bull.addColorStop(.64,'#e7791e1a')
  bull.addColorStop(.88,'#ff9e36ab')
  bull.addColorStop(1,'#f7c15a68')
  oval(c,0,0,.898,.9,bull)
}
// Fifty at a time: all of them together would fill more than one pass (see faceLight).
const rays=[0,50,100,150,200].map(from=>(c:C,t:number)=>{
  const air=ease(64.24,67.41,t)
  dissolve(c,.24+.56*air,()=>{
    for(const f of field.slice(from,from+50)){
      const x=Math.cos(f.angle),y=Math.sin(f.angle)
      dissolve(c,f.a,()=>line(c,[x*f.r,y*f.r],[x*f.outer,y*f.outer],f.width,f.kind))
    }
  })
})
function pupil(c:C,t:number){
  const air=ease(64.24,67.41,t),size=.573+air*.061-.043*pulse(t,67.5,.43)
  const dark=tint(c,0,-.9,0,.78,'#110c0d','#0a090c','#080810','#0d101a','#130d13')
  oval(c,-.046,-.026,size,size,dark,0,.015,'#100b0d')
  spot(c,.35,.619,.158,.233,'#fdcc7082','#ff91302d','#ff6d2000')
  oval(c,.33,.581,.095,.148,'#ffdf7155',.489)
}
function stars(c:C,t:number){
  const air=ease(64.24,67.41,t)
  c.globalCompositeOperation='screen'
  dissolve(c,.029+.392*air,()=>{
    halo(c,.052,.156,.785,.482,'cyan')
    halo(c,-.28,.12,.36,.231)
    for(let i=0;i<51;i++){
      const a=i*7.4+t*.05,r=.52*Math.sqrt(rand(i*51)),x=r*Math.sin(a),y=r*Math.cos(a)
      const s=.013+.052*rand(i*27)**5
      halo(c,x,y,s,s)
      if(i%3===0)sparkle(c,x,y,s)
    }
  })
}
function shine(c:C,t:number){
  const light=ease(64.24,67.41,t)+.105
  const shift=.074*Math.sin(t+.22)
  const glint=tint(c,0,-.86,0,.21,'#ffe5ba54','#ffe5ba1f','#fffcf000')
  oval(c,-.065+shift,-.37,.664,.467,glint,-.14)
  oval(c,-.362+shift,-.42,.193,.18,'#fffdf6',.018)
  oval(c,-.224+shift,-.551,.069,.064,'#fffef6')
  oval(c,.571,.434,.043,.062,'#ffeeaa97')
  c.globalCompositeOperation='screen'
  const gathering=pulse(t,68.63,.47)
  dissolve(c,.81*light,()=>{
    halo(c,.22,-.243,.224,.063,'white')
    sparkle(c,.22,-.243,.105,t*.06)
  })
  dissolve(c,gathering,()=>{
    halo(c,0,0,.81,.49)
    halo(c,0,0,.74,.026,'white')
    sparkle(c,0,0,.167)
  })
}

// All paths below are in the full-resolution painting, relative to the
// upper-left corner of the paired eyes. The ink on the lower cheek is
// retained, and the moving lids meet it along a single line.
export function faceLight(c:C,t:number){
  const {x,y,lid,look,rise}=eyes(t)
  c.save()
  c.scale(801/1750,801/1750)
  c.translate(350,450)
  for(const near of [false,true]){
    const mask=near?
      'M489 453C434 429 433 318 465 257C492 207 528 199 571 207C632 220 676 317 632 397Q553 414 489 453Z':
      'M86 407C53 311 84 210 136 229C178 244 196 387 151 436Q111 420 86 407Z'
    const path=new Path2D(mask)
    c.save();c.clip(path)
    c.fillStyle=near?tint(c,507,210,525,426,'#b4bbc5','#faf8f4','#fffcef','#fffef6'):
      tint(c,105,225,106,380,'#c7c1bf','#fff8ec','#fffdf8')
    c.fillRect(0,0,750,500);c.restore()
    const cx=near?x:114+24*look,cy=near?y:356+.91*rise
    // On a graphics card his eye takes several passes, and each would leave its edge as a thin
    // line. So every part gets the clip for itself, and between them the pass is made whole.
    for(const part of [iris,...rays,pupil,stars,...near?reflected:[],shine]){
      c.save();c.clip(path);c.lineCap=c.lineJoin='round'
      c.translate(cx,cy);c.scale(near?68:45.5,near?91:77.5)
      part(c,t);c.restore()
      whole(c)
    }
    if(lid<.006)continue
    const close=ease(.015,.77,lid)
    const face=new Path2D(near?
      'M399 197Q543 85 703 188L710 368Q702 395 634 402Q559 421 481 459Q422 440 399 380Z':
      'M43 189Q115 95 191 167Q220 265 192 398Q171 441 149 447Q103 425 53 399Q36 308 43 189Z')
    const top=near?[463,347,459,228,550,148,649,211,675,296,637,398]:[79,378,52,266,94,154,161,217,188,296,181,383]
    const bottom=near?[462,451,492,453,529,426,564,411,616,399,654,395]:[63,398,92,410,119,427,145,441,162,444,186,443]
    const d=top.map((a,i)=>mix(a,bottom[i],close))
    const lidLine=new Path2D()
    lidLine.moveTo(d[0],d[1])
    lidLine.bezierCurveTo(d[2],d[3],d[4],d[5],(d[4]+d[6])/2,(d[5]+d[7])/2)
    lidLine.bezierCurveTo(d[6],d[7],d[8],d[9],d[10],d[11])
    const lidCover=new Path2D(lidLine)
    lidCover.lineTo(d[10]+142,d[11]-29);lidCover.lineTo(d[10]+142,80)
    lidCover.lineTo(d[0]-211,81);lidCover.lineTo(d[0]-211,d[1]+83);lidCover.closePath()
    c.save();c.clip(face)
    dissolve(c,ease(.01,.165,lid),()=>{
      const wash=tint(c,0,166,0,455,'#f8eed6','#faf3df','#ede0c0')
      paint(c,lidCover,wash)
      if(close>.786){
        dissolve(c,ease(.786,.91,close),()=>paint(c,face,wash))
      }
      paint(c,lidLine,null,15,'#18120f')
      c.save();c.translate(0,-38)
      dissolve(c,close*.39,()=>paint(c,lidLine,null,2.6,'#734931'))
      c.restore()
    })
    c.restore()
  }
  c.restore()
}
