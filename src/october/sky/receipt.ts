import {type C,ease,oval,pulse,spot,tint,type as text,windowed} from '../../overture/paint.ts'
import {alpha,box,edge,flare} from '../../august/stage.ts'
import {rand,star} from '../../september/stage.ts'
import {costs,facts} from './catalog.ts'

const feed=(t:number,i:number)=>ease(costs[i].time-.46,costs[i].time,t)
const step=31
// Keep every price on the same roll. Each paper strike advances one row,
// leaving both the starting price and the intermediate comparison in view.
export function paperTop(t:number){
  return 151-37*feed(t,0)-step*costs.reduce((n,_,i)=>n+feed(t,i),0)
}

function ticket(c:C,t:number){
  const y=paperTop(t)
  if(y>=151)return
  c.save()
  const slot=new Path2D()
  slot.rect(-156,9,312,143);c.clip(slot)
  c.translate(0,y)
  const paper=new Path2D()
  paper.moveTo(-150,140)
  for(let j=0;j<=60;j++)paper.lineTo(5*j-150,3.1*(j%2))
  paper.lineTo(150,140)
  const cream=tint(c,-150,0,150,0,'#b06e3b','#ffdc99','#fff2d2','#ffebbe','#ffda96','#bd753c')
  c.fillStyle=cream;c.fill(paper)
  c.lineWidth=1.3;c.strokeStyle='#793d1e';c.stroke(paper)
  for(let j=0;j<103;j++){
    const x=269*rand(j*56)-135,v=128*rand(j*12)+5
    edge(c,[x,v],[x+1+rand(4*j)*4,v-.53],.59,'#88573234')
  }
  for(const side of [-1,1]){
    const x=side*136
    edge(c,[x,4],[x,140],.84,'#975f32')
    for(let v=10;v<=142;v+=13)oval(c,side*143,v,2.47,2.47,'#64381e')
  }
  text(c,'Est. AI cost per run',0,23,17.1,'#68361e','700 Gotham','center',246)
  edge(c,[-125,30],[125,30],1.04,'#9e5d34')
  for(const [i,{label,amount}] of costs.entries()){
    if(!feed(t,i))break
    const v=54+i*step,last=i===costs.length-1
    const ink=last?'#922b16':'#321e21'
    text(c,label,-122,v,18.8,ink,'700 Gotham','left',144)
    text(c,amount,122,v,last?27:22.4,ink,'900 Gotham','right',105)
    if(!last)for(let x=-123;x<124;x+=8)edge(c,[x,v+7],[x+4,v+7],.9,'#975d3d8e')
  }
  c.restore()
}

export function counter(c:C,t:number){
  alpha(c,windowed(t,53.27,53.94,60.81,61.53),()=>{
    const slide=1-ease(53.27,54.06,t)+ease(60.78,61.58,t)
    c.translate(0,95*slide)
    const hit=costs.reduce((s,k)=>s+pulse(t,k.time,.088),0)
    c.translate(0,1.8*hit)
    spot(c,5,185,207,22,'#35181cce','#3615188f','#54231600')
    const brass=tint(c,0,143,0,186,'#fbb955','#974719','#fbd687','#632c15','#ffd587')
    const iron=tint(c,0,137,0,183,'#f9ca72','#7d4b34','#381c1d','#984e24','#49251e')
    box(c,-166,139,332,41,9,iron,2.3,'#281719')
    ticket(c,t)
    box(c,-168,174,336,12,4,brass,1.9,'#301918')
    box(c,-161,148,322,32,6,brass,1.9,'#27151b')
    box(c,-147,151,294,26,3,iron,1.2,'#4c2618')
    text(c,facts+' facts per book',0,171,19,'#ffe7b9','700 Gotham','center')
    const rotation=paperTop(t)%4
    for(const s of [-1,1]){
      const x=165*s
      oval(c,x,162,13,20,brass,0,1.7,'#3d211d')
      const gear=tint(c,x-9,143,x+8,180,'#823818','#f4b244','#904421','#e6c172','#4d281d')
      oval(c,x,162,9,16,gear,0,1.4,'#37201f')
      for(let j=0;j<7;j++){
        const v=150+4*j+rotation
        edge(c,[x-6,v],[x+5,v-1],1.48,'#48201aaa')
      }
      oval(c,130*s,164,3.1,3.1,brass,0,1,'#2d191a')
    }
    star(c,158,150,9*hit,.2)
    flare(c,-134,148,23,'#ffd588',.76*hit)
  })
}
