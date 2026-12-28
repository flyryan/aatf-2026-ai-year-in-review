import {type Set,type C,cover,locate,oval,rect,text,dissolve,tint,spot,edge,pearl,gold,cyan} from './stage.ts'
import {enamel,brass,bolt,line,indicator,steel,paint,ease} from './stage.ts'
import {engine,carriage,rail,signal,signalMount,coupling} from '../june/train.ts'
import {descent,service,upper,coding,crossing,zoom as breathe} from './schedule.ts'

function arm(c:C,blade:number){
  c.save();c.translate(266,6)
  rect(c,-23,-73,46,95,7,enamel(c,-73,22),3,edge)
  rect(c,-16,-63,32,70,4,null,2,'#dcb069')
  c.translate(0,-53);c.rotate((1-blade)*Math.PI*.5)
  rect(c,-89,-9,102,18,4,brass(c,-9,9),2,edge)
  rect(c,-86,-6,90,11,2,'#ffedc2')
  for(let i=-75;i<0;i+=26)paint(c,'M'+i+' -6 h14 l-7 11 h-14Z','#b53b24')
  oval(c,0,0,21,21,brass(c,-20,20),0,2.5,edge)
  bolt(c,0,0,11,.9)
  c.restore()
}
function sleepers(c:C,l:number,r:number,scale:number,height:number){
  const left=Math.floor(l/155)*155
  for(let x=left;x<r;x+=155){
    rect(c,x,14,21,height,0,tint(c,x,0,x+21,0,'#0c1723','#384457','#20242b','#0a0f1c'),2,edge)
    line(c,[x+13,20],[x+13,height],1.4,'#b98b55')
    for(const side of [1,-1]){
      const end=x+10+side*69
      line(c,[x+10,107],[end,35],10,edge)
      line(c,[x+10,106],[end,34],6,'#4d5555')
    }
  }
  c.save();c.scale(scale,scale)
  rail(c,l/scale,r/scale,0,true)
  c.restore()
  rect(c,l,13,r-l,51,0,enamel(c,14,64),3,edge)
  rect(c,l,15,r-l,7,0,steel(c,15,23))
  rect(c,l,58,r-l,5,0,brass(c,58,63))
  for(let x=left;x<r;x+=155){
    rect(c,x-61,27,139,25,4,'#182631',1.7,'#889797')
    for(const b of [x-50,x+66])bolt(c,b,39,5,-1.13)
  }
}
function route(s:Set,y:number,l:number,r:number,label:string,free:boolean,pilot:boolean,trains:boolean,deeper=0){
  const {a,c,t}=s
  const {x,signal:stop,blade}=service(t,pilot)
  const nose=free?crossing(pilot?t-6.4:t):x,scale=coding.scale
  c.save();c.translate(0,y)
  sleepers(c,l,r,scale,free?(pilot?1240:575+deeper):205)
  signal(c,signalMount(280,0,scale,.57),free?0:stop)
  c.save();c.translate(nose,0);c.scale(scale,scale)
  const length=(nose-l)/scale
  if(trains)for(let i=Math.max(1,Math.floor((nose-r)/scale/coupling));i<=Math.ceil(length/coupling);i++){
    carriage(c,{coach:a.coach},-i*coupling)
  }
  if(trains&&length> -80&&nose<r+390){
    spot(c,-219,-5,347,38,'#150e0bd5','#20130900')
    engine(c,{engine:a.engine},nose/scale,free?0:stop,'Opus')
  }
  c.restore()
  if(!free)arm(c,blade)
  rect(c,-229,5,458,64,12,brass(c,5,69),3,edge)
  rect(c,-221,12,442,49,7,'#0e2231',2,edge)
  for(const b of [-203,203])indicator(c,b,36,8,1,free||stop<.5?cyan:'#ff7155')
  text(c,label,0,48,34,pearl,'700 Gotham','center',351)
  c.restore()
}
function register(c:C,day:number){
  rect(c,-324,-320,648,82,12,enamel(c,-320,-236),3,edge)
  rect(c,-317,-314,634,68,9,null,1.6,'#d4b076')
  text(c,'Day '+Math.floor(day+.0001),-296,-266,36,gold,'700 Jet','left',154)
  for(let i=0;i<14;i++){
    const left=-108+30.3*i,lit=ease(i+.28,i+1,day)
    rect(c,left,-300,23,41,5,'#071b2a',1.6,'#c69c5d')
    dissolve(c,lit,()=>{
      rect(c,left+3,-297,17,35,3,tint(c,0,-297,0,-262,'#ed9a42','#fffacc','#ffd66e'))
      spot(c,left+11,-280,25,44,'#ffdd7699','#ffca3400')
    })
  }
}
// How far the second level lies below the first. A tall phone sees further down, so there
// it lies deeper: the day board waits outside the picture until the camera goes down.
export const below=(s:Pick<Set,'h'|'y'|'k'>)=>Math.max(847,(s.h-s.y)/s.k/breathe(0)+330)
export function pretraining(s:Set,trains=true){
  const {c,w,h,k,t,a,x,y}=s
  const gap=below(s),p=descent(t),lift=p*(gap-29)
  const zoom=breathe(t)
  c.save();c.translate(w*.55,h*.5)
  c.scale(1.16,1.16);c.translate(-w*.55,-h*(.45+.097*p))
  cover(c,a.concourse,w,h,.62,.41);c.restore()
  c.fillStyle='#07162461';c.fillRect(0,0,w,h)
  locate(s,zoom,0,-lift*zoom)
  const l=-x/k/zoom-25,r=(w-x)/k/zoom+25
  const top=-y/k/zoom+lift,bottom=(h-y)/k/zoom+lift
  // Each policy occupies a separate level of the station. The public
  // pretraining gate never opens when the internal timer reaches day 14.
  for(let i=0;i<2;i++){
    const centre=i*gap
    if(centre+(i?1440:gap-83)<top||centre-365>bottom)continue
    dissolve(c,i?1:upper(t),()=>{
      c.save();c.translate(0,centre)
      if(i===1)register(c,service(t,true).day)
      route(s,-58,l,r,i?'Improving AI':'Pretraining',false,!!i,trains)
      route(s,coding.y,l,r,i?'Safety tests':'Coding',true,!!i,trains,gap-847)
      c.restore()
    })
  }
}
