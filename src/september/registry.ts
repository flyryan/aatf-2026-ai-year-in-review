import {type C,type Point,type Ink,type as label,paint,tint,spot,oval,ease} from '../overture/paint.ts'
import {edge,at,set,alpha,flecks} from './stage.ts'
import type {Shot} from './art.ts'
import {filing,cabinet,readingDesk,target} from './file-motion.ts'

type State=ReturnType<typeof filing>
type Surface=(x:number,y:number,z?:number)=>Point
const outline='#14161d',umber='#4a2e21'
function panel(c:C,points:Point[],fill:Ink,weight=.91,stroke:Ink=outline){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(const pt of points.slice(1))p.lineTo(...pt)
  p.closePath()
  return paint(c,p,fill,weight,stroke)
}
function face(c:C,p:Surface,l:number,t:number,r:number,b:number,fill:Ink,w?:number,line?:Ink){
  return panel(c,[p(l,t),p(r,t),p(r,b),p(l,b)],fill,w,line)
}
function stud(c:C,[x,y]:Point,r:number,k=1){
  oval(c,x,y,r*k,r,tint(c,x,y-r,x+1,y+r,'#fbdb87','#8a5026','#e9a953'),0,r*.19,outline)
  oval(c,x-.19*r*k,y-.16*r,r*.39*k,.47*r,'#3d271e')
}

// The recess never moves. A pair of telescoping runners and a lower
// steel cheek hide the folder spines as the drawer extends.
function runner(c:C,state:State){
  const {run}=state
  const side=(z:number,y:number)=>cabinet(57,y,z)
  const back=(x:number,y:number)=>cabinet(x,y,0)
  if(run<.01)return
  const [x,y]=side(run,100)
  // The shade grows out of the crack with the drawer, and the file's with the file.
  alpha(c,ease(0,24,run),()=>spot(c,x+21,y-23,run+37,68,'#170f18ed','#0b0b167d','#13111e00'))
  if(state.rise>0){
    // The high window casts the shape of the lifted file back onto
    // the metal. Keep both the tab and the fork attached to this shadow.
    const p=state.sheet(target).point
    const [cx,cy]=p(0,39)
    alpha(c,ease(0,30,state.rise),()=>spot(c,cx+31,cy+12,162,138,'#151220c9','#16111d6c','#06071100'))
    for(let i=0;i<7;i++){
      const adjust=(a:number,b:number):Point=>{
        const [u,v]=p(a,b)
        return [u+26+.78*i,v+9+.71*i]
      }
      face(c,adjust,-52-i,-i,51+i,81+i,'#140f1d10',0)
      face(c,adjust,-46,-7-i,-16,3,'#140f1d0d',0)
    }
  }
  face(c,back,-59,0,59,105,tint(c,638,322,658,425,'#070910','#141318','#3f3333'),1.4)
  face(c,(z,h)=>cabinet(-57,h,z),0,50,run,100,'#181924')
  face(c,(z,u)=>cabinet(u,100,z),0,-57,run,57,'#221c24')
  for(let i=16;i>=0;i--){
    const {z,point}=state.sheet(i)
    if(z< -3)continue
    if(i===target)cradle(c,state,point)
    folder(c,state,i,point)
  }
  face(c,side,0,51,run,101,tint(c,635,366,648,463,'#47525a','#232b31','#181c25','#354048'),1.64)
  face(c,side,0,51,run,56,'#17242c',.92)
  edge(c,side(0,51),side(run,51),1.2,'#9e957a')
  for(let i=0;i<2;i++){
    const a=i?run*.43:0,b=i?run:run*.73
    face(c,side,a,79-i*2,b,94+i*2,tint(c,...side(a,78),...side(a,94),'#77838a','#35444e','#141722','#48525b'),1.09)
    edge(c,side(a,81-i),side(b,81-i),.83,'#9daca8')
    edge(c,side(a,89),side(b,89),1.4,'#10111a')
    if(b-a>17)stud(c,side(a+5,87),2.26,.84)
  }
  for(const z of [8,15,run-13])if(z>0&&z<run-3)stud(c,side(z,66),1.67)
}

// A telescoping retrieval fork carries the file by its folded edge.
// The fork turns with the folder. The post stays in the same slot.
function cradle(c:C,s:State,p:Surface){
  const [x,y]=p(0,81)
  if(s.rise<=6)return
  for(let i=2;i>=0;i--){
    const a=y+2+s.rise*.301*i,b=y+5+s.rise*.301*(i+1),r=3.7+i*1.38
    c.fillStyle=tint(c,x-r,y,x+r,y,'#4c3228','#f9d783','#a26731','#432827')
    c.strokeStyle=umber;c.lineWidth=1
    c.fillRect(x-r,a,r*2,b-a);c.strokeRect(x-r,a,r*2,b-a)
    edge(c,[x-r-1.34,a],[x+r+1.34,a],3.84,'#2b2325')
    edge(c,[x-r-1.34,a-.5],[x+r+1.34,a-.5],1.37,'#c59159')
  }
  panel(c,[p(-32,81,-4),p(32,81,-4),p(31,85,1),p(-31,85,1)],
    tint(c,x-32,y,x+29,y,'#583b26','#ffc868','#7b562c','#4d3220'),.98)
  stud(c,p(0,83),4)
}

function folder(c:C,s:State,i:number,p:Surface){
  const main=i===target
  const tab=main?-47:[-48,-20,11,-14,17][i%5]
  const [x,y]=p(0,0),sun=ease(0,57,s.run-11*i)
  const line=main?'#603316':'#543927'
  const angle=main?0:(i%3-1)*1.52
  const q=(a:number,b:number)=>p(a,b,2.15)
  panel(c,[p(-51,81,-2),p(-51,1,-2),p(tab-2,1,-2),p(tab,-7,-2),
    p(tab+29,-7,-2),p(tab+34,1,-2),p(51,1,-2),p(51,81,-2)],
    tint(c,x-41,y-3,x+16,y+60,main?'#f4bf66':'#dfbe82','#c18a4d','#704325'),1.08,line)
  if(main)panel(c,[p(tab-1,-3,-2),p(tab,-7,-2),p(tab+29,-7,-2),p(tab+32,-3,-2)],'#963827',.56,umber)
  for(const j of [-1,.15,1]){
    const z=1.5*j
    panel(c,[p(-49,2.5+angle+j,z),p(48,2+angle+j,z),p(48,78,z),p(-48,78,z)],
      tint(c,x,y,x+46,y+9,'#dec89b','#fff5ce','#ac8454'),.57,'#7c5837')
  }
  panel(c,[q(-51,80),q(-51,7),q(-49,5),q(49,5),q(51,7),q(51,80),q(50,81),q(-49,81)],
     tint(c,x-49,y,x+21,y+88,main?'#ffe399':'#edd0a0',main?'#f3bb66':'#c19762',main?'#cc8a48':'#694027'),.95,line)
  edge(c,q(-49,6),q(49,6),.81,'#ffe9ae')
  edge(c,q(-49,79),q(49,79),.57,'#9d5429')
  if(main)cover(c,s,p)
  else {
    face(c,q,-50,6,50,80,tint(c,x,y+3,x,y+49,'#5d3f2600','#36170c33','#201a1c75'),0)
    edge(c,p(49,7,2.32),p(49,76,2.32),.57,'#fde0ad80')
  }
  alpha(c,1-sun,()=>face(c,(a,b)=>p(a,b,2.39),-51,-.3,51,81,'#171221ce',0))
}

function cover(c:C,s:State,p:Surface){
  const q=(x:number,y:number)=>p(x,y,2.35)
  face(c,q,-45,10,45,75,tint(c,...q(-16,10),...q(28,75),'#ffe5a7','#fff5d9','#f2d29b'),.75,'#996539')
  edge(c,q(-37,43),q(37,43),.53,'#a3744c')
  function print(text:string,y:number,size:number,color:string,font='700 Gotham'){
    // Orient each baseline in the plane of the turning cover. No scaled
    // texture or horizontal slices through the glyphs.
    const [x0,y0]=q(0,y),[l,u]=q(-37,y),[r,v]=q(37,y),[x1,y1]=q(0,y-4)
    c.save()
    c.transform((r-l)/74,(v-u)/74,(x0-x1)/4,(y0-y1)/4,x0,y0)
    label(c,text,0,0,size,color,font,'center',77)
    c.restore()
  }
  print('Medicare',25,13.4,'#30272e')
  print('statistics',38.3,13.4,'#30272e')
  print('Access date',54,8.7,'#815530','600 Jet')
  print('June 18',69,13.3,'#983424')
  const [x,y]=q(0,80)
  for(const sign of [-1,1]){
    const q1=(a:number,b:number)=>p(27*sign+a,b,3.71)
    face(c,q1,-3.6,75,3.6,84,tint(c,x,y-7,x+3,y+9,'#fff2b2','#aa743e','#5a391f'),.82,umber)
    stud(c,q1(0,78.7),1.91)
  }
  alpha(c,1-ease(15,92,s.rise),()=>face(c,q,-50,5.7,50,80,'#30141bb5',0))
}

function front(c:C,s:State,t:number){
  const p=(x:number,y:number,d=0)=>cabinet(x,y,s.run+d)
  const [x,y]=p(0,0)
  face(c,(z,h)=>p(58,h,z),-5,0,2,103,'#212935',1.35)
  face(c,p,-58,0,58,104,tint(c,x-42,y,x+62,y+122,
    '#61696a','#44505a','#343b41','#2c3238','#252a30'),1.8)
  edge(c,p(-57,2),p(57,2),1.53,'#9b967f')
  edge(c,p(-56,1),p(-56,101),1.42,'#7d8077')
  edge(c,p(56,2),p(56,103),1.34,'#141d28')
  face(c,p,-22,19,24,42,'#1e1b20',1.4)
  face(c,p,-23,18,23,40,tint(c,x-18,y+23,x+19,y+49,'#856e52','#ecd595','#795035'),1)
  face(c,p,-18,20,18,38,tint(c,x,y+17,x+21,y+43,'#d2bb92','#af9872'),.92,'#40291d')
  for(const sign of [-1,1])stud(c,p(20.5*sign,29),1.31,.72)
  const [u,v]=p(0,67)
  const lift=ease(160.45,160.65,t)*(1-ease(160.76,161.26,t))
  const z=8+3*lift
  const handle=(a:number)=>p(a,65.5-3.8*lift,z)
  edge(c,p(-22,74),p(20,74),9.4,'#18151e7d')
  for(const sign of [-1,1]){
    const base=p(21*sign,66)
    oval(c,...base,5.71,7.01,tint(c,u-23,v-5,u+13,v+16,'#e8c277','#694026','#ac784d'),-.02,1.28,outline)
    edge(c,base,handle(20*sign),6.98,outline)
    edge(c,base,handle(20*sign),4.54,'#c18749')
  }
  const p1=handle(-20),p2=handle(20)
  const pull=new Path2D()
  pull.moveTo(...p(-20,66,0))
  pull.quadraticCurveTo(...p1,...handle(-14))
  pull.lineTo(...handle(15))
  pull.quadraticCurveTo(...p2,...p(21,66,0))
  paint(c,pull,null,8.2,outline)
  paint(c,pull,null,5.9,tint(c,u,v-7-3*lift,u-.95,v+4-3*lift,'#86552d','#f0c780','#a57541','#462d26'))
  edge(c,p(-15,63.9-3.8*lift,z),p(13,63.9-3.8*lift,z),.95,'#f4d393')
  const [a,b]=s.led
  stud(c,s.led,5,.76)
  oval(c,a,b,2.82,3.51,'#6e2921')
  alpha(c,ease(160.5,160.675,t)*(1-ease(167.4,167.81,t)),()=>{
    c.globalCompositeOperation='screen'
    spot(c,a,b,29,33,'#ff5e35e8','#ff250061','#e4460a00')
    oval(c,a,b,2.43,2.93,'#ffcca0')
  })
}
export const notice=(w:number,h:number,t:number)=>at(readingDesk(w,h,t),...filing(t).led)
export const disclosure:Shot=(c,w,h,t,a)=>{
  set(c,readingDesk(w,h,t),a.registry)
  const state=filing(t)
  c.lineJoin='round';c.lineCap='round'
  runner(c,state)
  front(c,state,t)
  flecks(c,t,444,216,562,495,96,.64)
  c.restore()
}
