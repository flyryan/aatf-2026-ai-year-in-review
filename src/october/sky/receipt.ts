import {type C,ease,oval,pulse,spot,tint,type as text,windowed} from '../../overture/paint.ts'
import {alpha,box,edge,flare} from '../../august/stage.ts'
import {rand,star} from '../../september/stage.ts'
import {costs} from './catalog.ts'

function ticket(c:C,t:number,i:number){
  const {time,label,amount}=costs[i]
  const next=costs[i+1]?.time??59
  const up=ease(time-.37,time,t)
  const advance=ease(next-.37,next,t)
  if(up<=0||advance>=1)return
  c.save()
  c.translate(0,101*(1-up-advance)+1.6*pulse(t,time+.033,.057))
  c.fillStyle=tint(c,0,-51,0,51,'#aa673d','#feebae','#ffe8b1','#f6cc8d','#ad703d')
  c.fillRect(-124,-51,248,102)
  for(let j=0;j<53;j++){
    const x=224*rand(j*56)-112,y=91*rand(j*12)-45
    edge(c,[x,y],[x+1+rand(4*j)*4,y-.53],.67,'#88573234')
  }
  for(const side of [-1,1]){
    const x=side*112
    edge(c,[x,-49],[x,48],.8,'#975f32')
    for(let y=-41;y<=49;y+=13)oval(c,side*118,y,2.47,2.47,'#64381e')
  }
  text(c,label,0,-15,18,'#5b341e','700 Gotham','center',196)
  text(c,amount,0,28,43,'#321e21','900 Gotham','center',204)
  c.restore()
}
export function counter(c:C,t:number){
  alpha(c,windowed(t,49.87,50.27,55.08,55.89),()=>{
    const slide=1-ease(49.87,50.36,t)+ease(54.97,55.85,t)
    c.translate(0,140+108*slide)
    const hit=costs.reduce((s,k)=>s+pulse(t,k.time,.125),0)
    c.translate(0,2*hit)
    spot(c,5,54,207,26,'#35181cce','#3615188f','#54231600')
    const iron=tint(c,0,-61,0,59,'#f9ca72','#7d4b34','#381c1d','#984e24','#49251e')
    const brass=tint(c,0,-52,0,57,'#fbb955','#974719','#fbd687','#632c15','#ffd587')
    box(c,-160,43,320,16,5,brass,2,'#361b18')
    box(c,-151,-52,302,104,14,iron,2.3,'#281719')
    for(const s of [-1,1]){
      const x=143*s
      oval(c,x,-2,18,40,brass,0,1.7,'#3d211d')
      const gear=tint(c,x-11,-33,x+9,33,'#823818','#f4b244','#904421','#e6c172','#4d281d')
      oval(c,x,-1,12,30,gear,0,1.4,'#37201f')
      for(let j=0;j<12;j++){
        const v=(j+.3+hit*.58)/12
        edge(c,[x-8,47*v-24],[x+7,47*v-25],1.57,'#48201aaa')
      }
    }
    box(c,-132,-50,264,100,6,brass,1.84,'#27151b')
    box(c,-126,-45,252,90,2,'#43231e',1.38,'#4c2618')
    c.save()
    const print=new Path2D()
    print.rect(-124,-45,248,90);c.clip(print)
    for(let i=0;i<costs.length;i++)ticket(c,t,i)
    c.restore()
    for(const y of [-49,49]){
      box(c,-128,y-3.5,256,7,3,tint(c,0,y-3,0,y+3,'#985322','#ffe798','#784124'),1.1,'#4b231c')
      for(const x of [-120,120])oval(c,x,y,1.79,1.79,'#633318')
    }
    star(c,123,-48,10*hit,.2)
    flare(c,-93,-47,23,'#ffd588',.76*hit)
  })
}
