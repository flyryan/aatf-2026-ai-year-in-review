import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {alpha,brass,bone,camera,dust,edge,flare,gold,ink,jade,label,room,screw,steel,wire} from './stage.ts'
import {elbow,jaw,joint,link} from './linkage.ts'
import {hits} from './timing.ts'

const x0=616,y0=482,r=48
export const shoulder:Point=[830,414],upper=206,lower=208
export const marks=[hits.grasp,...hits.examples,hits.match]
export function practice(t:number){
  const n=hits.examples.filter(m=>t>=m).length
  let grip=0,lift=0,shift=0
  for(const [i,at] of marks.entries()){
    // Clamp before rising and set the cylinder back down before releasing.
    const dt=t-at
    grip=Math.max(grip,windowed(dt,-.168,0,.429,.581))
    if(i===0||i===marks.length-1)continue
    const k=windowed(dt,0,.194,.215,.424)
    lift+=k*(40+7*Math.cos(i*1.557))
    shift+=k*(i%2?-14:14)
  }
  const clearance=(1-grip)*(27+22*(1-ease(36,36.526,t)))
  const x=x0+shift,y=y0-lift
  const wrist:Point=[x,y-clearance-129]
  const bend=elbow(shoulder,wrist,upper,lower,1)
  return {n,grip,lift,gap:r+26*(1-grip),x,y,wrist,bend,clearance}
}

export function labView(w:number,h:number,t:number){
  const k=travel(t,[[36,0],[36.58,.935],[37.18,1],[39.94,.972],[41.17,.96]])
  const close=ease(41.427,42,t)
  const sw=mix(197,614,k),sh=mix(165,446,k)
  return camera(w,h,mix(x0-15*k,x0,close),mix(y0-37-102*k,y0-35,close),
    mix(sw,294,close),mix(sh,243,close))
}

// Keep the three reported settings distinct. During the intervening
// lifts only the demonstration count changes.
export function readings(t:number,n:number):[string,string,number][]{
  return [
    ['0 demos','40%',1],
    ['1 demo','71%',ease(hits.examples[0],hits.examples[0]+.08,t)],
    [n===5?'5 demos':n+' of 5 demos',n===5?'95%':'',ease(hits.examples[1],hits.examples[1]+.13,t)]
  ]
}

function score(c:C,t:number,n:number){
  c.save();c.translate(406,406);c.transform(1,.039,.027,1,0,0)
  spot(c,11,103,152,24,'#301819e2','#412a1a00')
  for(const x of [-75,76])box(c,x-9.5,91,20,16,4,'#19202a',1.9,ink)
  box(c,-104,-90,217,186,13,steel(c,88,0,113,0),2.2,ink)
  box(c,-107,-98,213,195,13,tint(c,-102,-89,76,72,'#56616a','#121f2f','#314c52'),2.71,ink)
  box(c,-101,-92,201,183,9,null,1.2,'#af8d63')
  for(const x of [-96,95])for(const y of [-86,85])screw(c,x,y,3.31,x+y)
  const on=windowed(t,36.425,36.592,41.427,41.604)
  alpha(c,on,()=>label(c,'50 tasks',0,-67,28.2,bone,'900 Gotham'))
  for(const [i,start] of hits.examples.entries()){
    const x=-62+31*i,y=-37
    oval(c,x,y,7.1,7.1,brass(c,x-6,y-7,x+7,y+9),0,1.31,ink)
    oval(c,x,y,5.35,5.35,'#18242e')
    alpha(c,on*ease(start-.07,start+.037,t),()=>{
      oval(c,x,y,5.1,5.1,gold)
      flare(c,x,y,17.3,'#ffcd78',.38+.62*pulse(t,start,.154))
    })
  }
  edge(c,[-82,-22],[82,-22],.9,'#cdaa77')
  readings(t,n).forEach(([title,value,opacity],j)=>{
    const y=-2+j*32
    const goal=j===2&&n===5
    alpha(c,on*opacity,()=>{
      label(c,title,-86,y,19.7,goal||!value?gold:bone,'700 Gotham',value?97:171,'left')
      if(value)label(c,value,85,y,24.3,goal?gold:j===1?jade:bone,'900 Gotham',73,'right')
      if(goal)alpha(c,pulse(t,40.81,.16),()=>spot(c,52,y,53,18,'#ffcf723f','#f7a92200'))
    })
  })
  c.restore()
}

function cylinder(c:C){
  paint(c,'M-48 -31H48V31C48 55 -48 55 -48 31Z',
    tint(c,-48,0,48,0,'#92342c','#e35938','#fd683e','#cb3227','#a22525','#7c2322'),1.83,ink)
  paint(c,'M-47 27C-45 50 42 49 47 26',null,2.85,'#fb8956')
  paint(c,'M-47 -27C-45 -4 42 -5 47 -28',null,2.14,'#9a2a25')
  oval(c,0,-31,r,18.7,tint(c,-47,-43,28,-18,'#ffb46d','#f65e36','#c63323'),0,1.67,ink)
  oval(c,0,-31,r-6,14,'#e44b30',0,1.07,'#ffbe77')
  paint(c,'M-42 -34Q-33 -47 4 -46Q-16 -44 -34 -35Z','#ffecaf91')
  edge(c,[-35,-16],[-35,31],1.2,'#fff4c847')
}

function mechanism(c:C,t:number,p:ReturnType<typeof practice>){
  const {wrist,bend,x,y,lift,gap,clearance}=p
  spot(c,830,490,108,21,'#291522f9','#25111900')
  oval(c,830,479,78,21,'#172532',0,2,ink)
  oval(c,830,471,78,21,steel(c,767,0,902,0),0,2,ink)
  paint(c,'M777 467L794 409H866L884 467Q843 492 777 467Z',steel(c,781,0,881,0),2.1,ink)
  wire(c,'M828 441Q941 245 '+bend.join(' ')+'Q'+(wrist[0]-63)+' '+(wrist[1]-70)+' '+wrist.join(' '),
    11,'#2d3e45','#58848b')
  link(c,shoulder,bend,34);link(c,bend,wrist,30)
  joint(c,shoulder,44,Math.atan2(bend[1]-414,bend[0]-830))
  joint(c,bend,39.5,Math.atan2(wrist[1]-bend[1],wrist[0]-bend[0]))
  c.save();c.translate(...wrist)
  box(c,-24,0,48,49,8,steel(c,-24,0,24,0),2,ink)
  joint(c,[0,0],31,t*.64)
  box(c,-52,37,104,31,9,steel(c,0,37,0,68),1.9,ink)
  box(c,-20,42,40,17,4,'#102530',1.28,ink)
  for(const x of [-11,0,11]){
    oval(c,x,50,3.35,3.35,p.grip>.96?jade:gold)
    flare(c,x,50,7.7,'#fff1a5',.48*p.grip)
  }
  c.restore()
  c.save();c.translate(x,y)
  alpha(c,1-lift/68,()=>spot(c,8,42+lift,89+lift,26,'#511a17e9','#36161700'))
  cylinder(c)
  c.translate(0,-clearance)
  for(const sign of [-1,1])jaw(c,sign,gap)
  c.restore()
}

export const laboratory:Shot=(c,w,h,t,a)=>{
  const p=practice(t)
  room(c,labView(w,h,t),a['test-cell'])
  score(c,t,p.n)
  mechanism(c,t,p)
  dust(c,t,452,325,617,439,69)
  c.restore()
}
