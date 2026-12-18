import {type C,ease,mix,paint,oval,spot,tint,type,pulse,windowed} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens} from '../march/camera.ts'
import {worktop} from '../may/desk.ts'
import {dust,wide} from './camera.ts'
import type {JuneArt} from './art.ts'
import {bevel} from './train.ts'
import {cues} from './timing.ts'

const dark='#34231b'
const edge='M-267 -181H267L294 -154V154L267 181H-267L-294 154V-154Z'
const palette=['#3c677b','#d4d6ba','#6da4ad','#346076','#a6cecb','#476673','#1d3953','#e1d6b4']
function surface(c:C){
  c.fillStyle=tint(c,-104,-320,-40,370,'#79573d','#523825','#2e1c17')
  c.fillRect(-428,-330,856,660)
  c.fillStyle=tint(c,22,-323,37,321,'#415b64','#183646','#0e2b38')
  c.fillRect(-416,-319,832,638)
  c.save()
  for(let i=-18;i<=18;i++){
    const a=23*i,k=i%5===0
    const w=k?1.42:.76,ink=k?'#fff2bd50':'#f4e9cf33'
    if(i<14&&i> -14)paint(c,'M-416 '+a+'h832',null,w,ink)
    paint(c,'M'+a+' -319v638',null,w,ink)
  }
  c.restore()
  c.save();c.translate(-9,17);paint(c,edge,'#0b0e15ac',6,'#0b142055');c.restore()
  c.save();c.translate(-4,10);paint(c,edge,'#563623',2,dark);c.restore()
  paint(c,edge,tint(c,-143,-200,142,217,...bevel),2.3,dark)
  c.save();c.scale(.961,.945);paint(c,edge,tint(c,29,-183,99,168,'#213744','#396775','#4a7380','#284352'),2.42,'#422718')
  c.scale(.982,.971);paint(c,edge,null,1.6,'#e7cc864b');c.restore()
  for(const x of [-1,1])for(const y of [-1,1]){
    c.save();c.scale(x,y)
    const metal=tint(c,226,179,290,138,...bevel)
    paint(c,'M212 184V169Q251 171 259 144L262 131H273Q277 106 277 89H297V153L267 184Z',metal,2,dark)
    paint(c,'M219 174Q262 171 268 138Q282 137 285 98',null,1.59,'#fff2c2')
    for(const [x,y] of [[282,146],[261,168]]){
      oval(c,x,y,6.21,6.4,'#d59854',0,1.55,'#382114')
      paint(c,'M'+(x-3.5)+' '+(y+1.8)+'l7 -3.6',null,1.41,'#624020')
    }
    c.restore()
  }
  type(c,'Chromosome 22',0,-118,27,'#fff2cc','700 Gotham','center')
}

const marks=[-232,-220,-208,-187,-180,-160,-152,-138,-118,-108,-91,-83,-71,-62,-44,-28,-20,-9,4,18,39,54,70,84,92,105,122,131,143,155,178,194,215,232]
// A schematic pair aligned by band. One continuous reference and a
// separate, unfilled interval on the lower copy. No sequence data.
export const region=[-9,54] as const
function strip(c:C,y:number,begin:number,end:number,light:number){
  c.save();c.translate(0,y)
  const r=21
  const shape=new Path2D()
  shape.roundRect(begin,-r,end-begin,2*r,[begin===-232?r:4,end===232?r:4,end===232?r:4,begin===-232?r:4])
  c.save();c.translate(-2,6);paint(c,shape,'#0816218d');c.restore()
  paint(c,shape,'#152432',2.54,'#11202b')
  c.save();c.clip(shape)
  for(let j=1;j<marks.length;j++){
    const x=marks[j-1],w=marks[j]-x
    c.fillStyle=palette[Math.floor(rand(j*73)*palette.length)]
    c.fillRect(x,-r,w-.43,2*r)
    c.fillStyle='#d4ffff47';c.fillRect(x,-r,1.57,2*r)
  }
  if(light>0){
    c.save();c.globalAlpha=light
    c.fillStyle='#f0ae48';c.fillRect(region[0],-r,63,2*r)
    for(const x of [4,18,39]){
      c.fillStyle='#905621';c.fillRect(x,-r,1.96,2*r)
      c.fillStyle='#ffe1a4';c.fillRect(x+2,-r,1.4,2*r)
    }
    c.restore()
  }
  c.fillStyle=tint(c,0,-r,0,r,'#11243f6f','#fffce26a','#ffffffe0','#fffdeb43','#07344a1f','#092338b3','#192c46')
  c.fillRect(begin,-r,end-begin,2*r)
  c.restore()
  paint(c,shape,null,1.4,'#c9e3debd')
  c.restore()
}

function result(c:C,t:number){
  const found=ease(cues.missing-.24,cues.missing+.25,t)
  const confirmed=ease(cues.confirmed-.13,cues.confirmed+.31,t)
  const top=-52,y=46
  strip(c,top,-232,232,found)
  const end=mix(-263,269,ease(59.21,61.52,t))
  // Alignment moves over the lower copy. Never animate the removal
  // of a piece from the child's chromosome.
  c.save();c.beginPath();c.rect(-277,12,277+end,65);c.clip()
  strip(c,y,-232,region[0],0)
  strip(c,y,region[1],232,0)
  c.restore()
  if(t<61.52){
    const a=windowed(t,59.16,59.51,61.15,61.54)
    c.save();c.globalAlpha*=a
    spot(c,end,y,42,113,'#99ffff96','#72e3ff00')
    paint(c,'M'+end+' -82V84',null,2.48,'#c7fff1')
    c.restore()
  }
  c.save();c.globalAlpha=found
  for(const x of region){
    c.save();c.setLineDash([5,5])
    paint(c,'M'+x+' -28V74',null,1.63,'#ffe4a8');c.restore()
  }
  c.save();c.setLineDash([5,4])
  const hole='M-7 25H52V67H-7Z'
  paint(c,hole,'#081b2c9c',1.63,'#e4d395')
  c.restore()
  const scan=pulse(t,60.58,.491)+.53*pulse(t,64.39,.432)
  spot(c,22,-52,82,65,'rgba(255,192,73,'+.63*scan+')','#ff9d2800')
  paint(c,'M-8 77V86H54V77 M23 86V98',null,2.04,'#f3cf87')
  if(confirmed>0){
    c.save();c.globalAlpha*=confirmed
    paint(c,hole,'#0d273f2b',2.19,'#ffd786');c.restore()
  }
  c.globalAlpha*=t<cues.confirmed?1-ease(cues.confirmed-.19,cues.confirmed,t):ease(cues.confirmed,cues.confirmed+.22,t)
  type(c,t<cues.confirmed?'Possible deletion':'Deletion confirmed',21,129,25.5,'#ffdd93','700 Gotham','center')
  c.restore()
  // A glancing reflection makes the cover read as glass.
  c.save();c.scale(.951,.918);c.clip(new Path2D(edge))
  const x=mix(-194,225,ease(58,67.64,t))
  c.fillStyle=tint(c,x-121,0,x+95,-96,'#bcf2ff00','#ebffff10','#fffffa27','#fffffa08','#c7f5ff00')
  c.fillRect(-325,-201,650,402);c.restore()
}

export function chart(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<64.30?62.98:66
  const move=ease(57.35,61.32,t),check=ease(63.61,65.91,t),sink=ease(66.53,68.61,t)
  const k=1.161-.087*move-.033*check+.012*sink
  const f=wide(w,h,690,276+27*sink,1088*k,686*k,.699,.524)
  if(!low)f.top+=f.width*h/w*.337*ease(66.81,68.92,t)
  c.save();lens(c,f)
  worktop(c,a.walnut,f)
  c.fillStyle='#03162457';c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  c.translate(686,276)
  c.rotate(-.334+.193*move+.067*check)
  c.transform(1,0,.165*(1-check),.696+.212*move+.07*check,0,0)
  c.save();c.translate(8,13)
  c.fillStyle='#281814a6';c.fillRect(-423,-326,850,657);c.restore()
  surface(c);result(c,t)
  c.restore()
  c.save();lens(c,f);dust(c,f,t,23);c.restore()
}
