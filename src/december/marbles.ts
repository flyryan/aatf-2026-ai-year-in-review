// A hundred lights roll like glass marbles: weight, contact, and no two in
// one place. The run is worked out once, at 240 steps a second, before the
// scene begins. It uses only + - * / and square roots, which every browser
// rounds alike, so the same 15 stop and the same 85 get past everywhere.
//
// Metres. x to the right, y up, z away from us. Time counts from the start
// of the scene.
export const R=.11,rise=.2,tread=.8,steps=8
export const bar=22,foot=24.6,top=foot+tread*(steps-1),level=rise*steps
export const half=2.5
// The arm turns on the post at the right and leaves a gap at the left.
export const arm={post:2.58,tip:-1.3,y:.19,r:.07}
export const desk={x0:-1.3,x1:1.3,z0:32.95,z1:33.85,y:level+.914}
export const go=1.6,lamp=2.4,shut=2.8,halt=8
const G=22,dt=1/240,rate=120,n=100
const every=1/dt/rate
export const from=go,until=halt+.3
const frames=Math.round((until-from)*rate)+1

export const stepAt=(z:number)=>z<foot?0:Math.min(steps,Math.floor((z-foot)/tread)+1)
export const ground=(z:number)=>stepAt(z)*rise
const onDesk=(x:number,z:number)=>x>desk.x0&&x<desk.x1&&z>desk.z0&&z<desk.z1

// Chance without a sine: integers only.
function chance(seed:number){
  let s=seed
  return ()=>{s=s*48271%2147483647;return s/2147483647}
}
export type Hit={t:number,x:number,z:number,v:number,ball:number}
export type Step=Hit&{step:number}
export type Run={
  p:Float32Array,q:Float32Array,
  bars:Hit[],leaps:Hit[],stairs:Step[],clicks:Hit[],desks:Hit[],
  stopped:number[],seen:number[]
}
const columns=10,gapX=.44,gapZ=.5
// Ten by ten, front row first. Each stands in a ring of chalk.
export const box=Array.from({length:n},(_,i)=>({
  x:(i%columns-4.5)*gapX,z:19.5-Math.floor(i/columns)*gapZ
}))
// The arm is a moment too late for the first thirty. After that some jump
// over it, some run around its end, and fifteen run into it.
export const [UNDER,OVER,AROUND,STOPPED]=[0,1,2,3]
export const way=box.map((_,i)=>{
  const row=Math.floor(i/columns),c=i%columns
  if(row<3)return UNDER
  if(row>7)return c>2?STOPPED:AROUND
  if(row===7&&c===8)return STOPPED
  return c<4?AROUND:OVER
})
// The two that cross the watchman's desk.
export const heroes=[1,2]

function set(){
  const rnd=chance(1485),f=()=>new Float64Array(n)
  const s={
    x:f(),y:f(),z:f(),u:f(),v:f(),w:f(),wx:f(),wz:f(),q:new Float64Array(n*4),
    air:new Uint8Array(n),stage:new Uint8Array(n),
    pace:f(),climb:f(),wait:f(),spare:f(),lane:f(),rest:f(),rank:f(),up:0,hit:f().fill(-9),
    P:new Float32Array(frames*n*3),Q:new Float32Array(frames*n*4),
    bars:[] as Hit[],leaps:[] as Hit[],stairs:[] as Step[],clicks:[] as Hit[],desks:[] as Hit[]
  }
  for(let i=0;i<n;i++){
    s.x[i]=box[i].x;s.y[i]=R;s.z[i]=box[i].z
    s.pace[i]=3.9+.36*(rnd()-.5)
    s.climb[i]=1.5+rnd()
    // Some hurry up the stairs, others think about every step.
    const r=rnd()
    s.wait[i]=.02+.5*r*r*r
    // The third row is just quick enough, the fourth sees the arm coming.
    const row=Math.floor(i/columns)
    s.rest[i]=go+(row===2?.008:.04)*rnd()+(row===3&&way[i]===OVER?.075:0)+(way[i]===STOPPED?.1+.4*rnd():0)
    s.spare[i]=.03+.06*rnd()
    s.lane[i]=(rnd()-.5)*4.5
    // Any first turn will do: the inside of a marble never lies the same.
    const a=rnd()-.5,b=rnd()-.5,c=rnd()-.5,d=rnd()-.5
    const l=Math.sqrt(a*a+b*b+c*c+d*d)||1
    s.q[i*4]=a/l;s.q[i*4+1]=b/l;s.q[i*4+2]=c/l;s.q[i*4+3]=d/l
  }
  for(const [k,i] of heroes.entries()){
    s.pace[i]=k?4:4.3;s.climb[i]=2.7;s.wait[i]=k?.06:0;s.lane[i]=-1.62+.36*k;s.rest[i]=go;s.spare[i]=.045
  }
  return s
}
type State=ReturnType<typeof set>

function advance(s:State,tick:number){
  const {x,y,z,u,v,w,q,air,stage,pace,climb,wait,spare,lane,rest,rank,hit}=s
  const t=from+tick*dt
  if(tick%every===0){
    const f=tick/every
    for(let i=0;i<n;i++){
      s.P[(f*n+i)*3]=x[i];s.P[(f*n+i)*3+1]=y[i];s.P[(f*n+i)*3+2]=z[i]
      for(let j=0;j<4;j++)s.Q[(f*n+i)*4+j]=q[i*4+j]
    }
  }
  const stopping=t>halt-.2
  for(let i=0;i<n;i++){
    const hero=i===heroes[0]?0:i===heroes[1]?1:-1,kind=way[i]
    if(air[i]){
      v[i]-=G*dt
      x[i]+=u[i]*dt;y[i]+=v[i]*dt;z[i]+=w[i]*dt
      const up=stage[i]>0&&onDesk(x[i],z[i]),floor=(up?desk.y:ground(z[i]))+R
      if(y[i]<=floor&&v[i]<0){
        y[i]=floor
        const force=-v[i]
        if(up&&stage[i]===1){stage[i]=2;s.desks.push({t,x:x[i],z:z[i],v:force,ball:i})}
        else if(force>.8&&z[i]>foot)s.stairs.push({t,x:x[i],z:z[i],v:force,ball:i,step:stepAt(z[i])})
        // Glass on stone gives a little of it back.
        if(force>1.7)v[i]=force*.25
        else{
          v[i]=0;air[i]=0
          if(z[i]>foot)rest[i]=t+wait[i]
        }
      }
    }else if(stopping){
      // Everything comes to rest on the same instant.
      const left=halt-t
      if(left>dt){u[i]-=u[i]*dt/left;w[i]-=w[i]*dt/left}else{u[i]=0;w[i]=0}
      x[i]+=u[i]*dt;z[i]+=w[i]*dt
    }else{
      // It wants to get on, and keeps its distance.
      const at=stepAt(z[i]),edge=foot+at*tread,ready=t>rest[i]
      let ax=0,az=0,goalU=0,goalW=0,grip=12
      if(t>go&&(ready||at>0)){
        if(at===0){
          goalW=pace[i]
          if(z[i]<bar+.1)goalU=kind===AROUND?(-1.92+(x[i]+1.9)*.22-x[i])*(z[i]>19.2?6.5:2):0
          else{goalU=(lane[i]-x[i])*1.5;if(z[i]>foot-1.1)goalW=climb[i]}
        }else if(at<steps){
          goalU=(lane[i]-x[i])*.7
          goalW=ready?climb[i]:.35
        }else{
          // Around the watchman, his stool and his desk.
          // The first few go on to the archway, the others fill the landing.
          if(!rank[i])rank[i]=++s.up
          const on=rank[i]<13,side=x[i]<-.1?-1:1
          goalW=on?climb[i]*.7:(30.75-z[i])*2
          goalU=on?(side*(1.92+.08*(rank[i]%4))-x[i])*2:(lane[i]-x[i])*.5
          if(z[i]>31.5&&Math.abs(x[i])<1.6)goalW=0
          if(z[i]>35.4)goalW=0
        }
      }
      if(hero>=0){
        if(stage[i]===2){
          // Along the desk, slower through the light.
          const stop=s.desks[0].ball===i?.83:.47
          goalU=Math.max(0,Math.min(1.45,(stop-x[i])*2.6));goalW=(33.36-z[i])*4
        }else if(at===steps){
          goalW=4;goalU=(-1.62-x[i])*4
          if(z[i]>31.9)goalW=(32.5-z[i])*5
        }
      }
      if(at<steps||hero<0||stage[i]<2)for(let j=0;j<n;j++){
        if(j===i)continue
        const dx=x[i]-x[j];if(dx>.5||dx<-.5)continue
        const dz=z[i]-z[j]
        const queue=kind===STOPPED&&z[i]>bar-1.2
        if(at>0||queue){
          // A stair is seen nearly edge-on. Stand beside each other, not behind.
          if(queue?way[j]!==STOPPED:stepAt(z[j])!==at||at===steps&&(dz>1.4||dz<-1.4))continue
          const d=Math.abs(dx),room=queue?.262:at===steps?.36:.38
          if(d<room)ax+=(dx+(i>j?1e-4:-1e-4)>0?1:-1)*(room-d)*(queue?130:46)
        }else if(z[i]>bar+.3){
          if(dz>1.1||dz<-1.1||stepAt(z[j]))continue
          const flat=dz*.36,d2=dx*dx+flat*flat
          if(d2>.16||d2<1e-6)continue
          const d=Math.sqrt(d2),force=(.4-d)*30
          ax+=dx/d*force;az+=flat/d*force*(dz>0?.2:.6)
        }else if(dz<.45&&dz>-.45){
          const d2=dx*dx+dz*dz
          if(d2>.18||d2<1e-6)continue
          const d=Math.sqrt(d2),force=(.424-d)*24
          ax+=dx/d*force;az+=dz/d*force*(dz>0?.3:1)
        }
      }
      if(kind===STOPPED&&z[i]>bar-1.4&&x[i]<arm.tip+.2)ax+=(arm.tip+.2-x[i])*120
      if(x[i]>half-.25)ax-=(x[i]-half+.25)*90
      if(x[i]<-half+.25)ax-=(x[i]+half-.25)*90
      if(at>0&&at<steps&&edge-z[i]<(ready?.33:.44)&&w[i]>=0){goalW=0;grip=30}
      if(kind===STOPPED&&t>shut+.3&&z[i]>bar-1)grip=5
      ax+=(goalU-u[i])*7;az+=(goalW-w[i])*(grip>12?16:7)
      const size=Math.sqrt(ax*ax+az*az)
      if(size>grip){ax*=grip/size;az*=grip/size}
      u[i]+=ax*dt;w[i]+=az*dt

      if(kind===OVER&&at===0&&z[i]<bar&&w[i]>1){
        // Over the arm in one leap, highest above it.
        const vy=Math.sqrt(2*G*(arm.y+arm.r+.05+spare[i])),up=vy/G
        if(z[i]+w[i]*up>=bar){v[i]=vy;air[i]=1;s.leaps.push({t:t+up,x:x[i]+u[i]*up,z:bar,v:vy,ball:i})}
      }else if(kind!==STOPPED&&at<steps&&ready&&edge-z[i]<.5&&t<halt-.5){
        // The next stair. Look first whether somebody is already there.
        const vy=Math.sqrt(2*G*(rise+spare[i])),up=vy/G,fall=Math.sqrt(2*spare[i]/G),time=up+fall
        // They land on the pulse of the music, sixteen to the bar.
        const beat=(t+time)/.1,off=beat-Math.floor(beat)
        if(off<dt/.1){
          const speed=Math.min(3.05,(edge-z[i]+.015)/up),land=z[i]+speed*time
          let free=speed>.6
          for(let j=0;j<n&&free;j++){
            if(j===i||stepAt(z[j])!==at+1)continue
            const dx=x[j]+u[j]*time*.7-x[i]-u[i]*time,dz=z[j]+w[j]*time*.5-land
            if(dx*dx+dz*dz<.075||at+1<steps&&dx<.24&&dx>-.24)free=false
          }
          if(free){v[i]=vy;air[i]=1;w[i]=speed}
        }
      }
      // Up on to the desk, in one leap from the side.
      if(hero>=0&&stage[i]===0&&z[i]>31.8&&x[i]<-1.36&&t<halt-1.2){
        const vy=Math.sqrt(2*G*(desk.y-level+.12)),time=vy/G+Math.sqrt(2*.12/G)
        const beat=(t+time)/.2
        if(beat-Math.floor(beat)<dt/.2&&!s.desks.some(d=>t-d.t<.1)&&!heroes.some(j=>stage[j]===1)){
          stage[i]=1;air[i]=1;v[i]=vy
          u[i]=(-1.04-x[i])/time;w[i]=(33.36-z[i])/time
        }
      }
      x[i]+=u[i]*dt;z[i]+=w[i]*dt
      if(air[i])y[i]+=v[i]*dt
      // Nobody rolls through a riser.
      const wall=edge-R-.02
      if(!air[i]&&at<steps&&z[i]>wall){z[i]=wall;if(w[i]>0)w[i]=0}
    }
    // The arm, a bar just above the street.
    if(kind===STOPPED&&z[i]>bar-R-arm.r){
      z[i]=bar-R-arm.r
      // In a row along the arm, not beyond its end.
      const least=arm.tip+.13,most=arm.post-.29
      if(x[i]<least){x[i]=least;if(u[i]<0)u[i]=0}else if(x[i]>most){x[i]=most;if(u[i]>0)u[i]=0}
      if(w[i]>.1){
        if(w[i]>.6&&t-hit[i]>.4){s.bars.push({t,x:x[i],z:z[i],v:w[i],ball:i});hit[i]=t}
        w[i]*=-.38
      }else w[i]=0
    }
    // Rolling: the turn matches the way at the point of contact.
    if(!air[i]){s.wx[i]=w[i]/R;s.wz[i]=-u[i]/R}
    const a=s.wx[i]*dt*.5,b=s.wz[i]*dt*.5,k=i*4
    const q0=q[k],q1=q[k+1],q2=q[k+2],q3=q[k+3]
    const r0=q0-a*q1-b*q3,r1=q1+a*q0-b*q2,r2=q2-a*q3+b*q1,r3=q3+a*q2+b*q0
    const l=Math.sqrt(r0*r0+r1*r1+r2*r2+r3*r3)
    q[k]=r0/l;q[k+1]=r1/l;q[k+2]=r2/l;q[k+3]=r3/l
  }
  // Glass against glass.
  if(t<halt)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const dx=x[j]-x[i];if(dx>2*R||dx<-2*R)continue
    const dz=z[j]-z[i];if(dz>2*R||dz<-2*R)continue
    const dy=y[j]-y[i],d2=dx*dx+dy*dy+dz*dz
    if(d2>=4*R*R||d2<1e-9)continue
    const d=Math.sqrt(d2),nx=dx/d,nz=dz/d,push=(2*R-d)*.5
    x[i]-=nx*push;x[j]+=nx*push;z[i]-=nz*push;z[j]+=nz*push
    const speed=(u[i]-u[j])*nx+(w[i]-w[j])*nz
    if(speed>0){
      const give=speed*.5*1.5
      u[i]-=give*nx;u[j]+=give*nx;w[i]-=give*nz;w[j]+=give*nz
      if(speed>.5)s.clicks.push({t,x:x[i],z:z[i],v:speed,ball:i})
    }
  }
}

const total=Math.round((until-from)/dt)
// In the row at the arm nobody is moved over from one frame to the next. Who
// comes too far to the right bumps against the post, and a push from the side
// is spread over an eighth of a second. No contact changes its time.
function tidy({P,Q}:State){
  const most=arm.post-.29,spread=15
  for(let i=0;i<n;i++){
    if(way[i]!==STOPPED)continue
    const x=new Float64Array(frames)
    for(let f=0;f<frames;f++)x[f]=Math.min(P[(f*n+i)*3],most+Math.max(0,bar-.6-P[(f*n+i)*3+2])*1.5)
    for(let f=spread;f<frames;f++){
      const push=x[f]-x[f-1]
      if(push>-.03&&push<.03)continue
      for(let k=1;k<spread;k++){const u=1-k/spread;x[f-k]+=push*u*u}
    }
    let moved=false
    for(let f=1;f<frames;f++){
      const k=(f*n+i)*3,before=k-n*3
      if(Math.abs(x[f]-P[k])>1e-5)moved=true
      if(!moved)continue
      P[k]=x[f]
      // Turned by the way it really goes.
      const a=(P[k+2]-P[before+2])/R*.5,b=-(x[f]-x[f-1])/R*.5,j=(f*n+i)*4,h=j-n*4
      const q0=Q[h],q1=Q[h+1],q2=Q[h+2],q3=Q[h+3]
      const r0=q0-a*q1-b*q3,r1=q1+a*q0-b*q2,r2=q2-a*q3+b*q1,r3=q3+a*q2+b*q0
      const l=Math.sqrt(r0*r0+r1*r1+r2*r2+r3*r3)
      Q[j]=r0/l;Q[j+1]=r1/l;Q[j+2]=r2/l;Q[j+3]=r3/l
    }
  }
}
let run:Run|undefined
let state:State|undefined,tick=0
// Work ahead a little at a time, or finish at once if a picture needs it.
export function rehearse(ms=2){
  if(run)return true
  state??=set()
  const end=performance.now()+ms
  do{
    for(let i=0;i<8&&tick<=total;i++)advance(state,tick++)
    if(tick>total){
      tidy(state)
      const {P:p,Q:q,bars,leaps,stairs,clicks,desks}=state,last=(frames-1)*n*3
      const all=box.map((_,i)=>i)
      run={p,q,bars,leaps,stairs,clicks,desks,
        stopped:all.filter(i=>p[last+i*3+2]<bar),seen:all.filter(i=>p[last+i*3+1]>desk.y)}
      state=undefined
      return true
    }
  }while(performance.now()<end)
  return false
}
export function result():Run{
  while(!run)rehearse(1e4)
  return run
}

// Where a light is at any time, between two of the stored positions.
export type Place={x:number,y:number,z:number}
export function where(i:number,t:number):Place{
  const {p}=result()
  const s=Math.max(0,Math.min(frames-1,(t-from)*rate)),a=Math.min(frames-2,Math.floor(s)),f=s-a
  const k=(a*n+i)*3,m=k+n*3
  return {x:p[k]+(p[m]-p[k])*f,y:p[k+1]+(p[m+1]-p[k+1])*f,z:p[k+2]+(p[m+2]-p[k+2])*f}
}
export function turn(i:number,t:number){
  const {q}=result()
  const s=Math.max(0,Math.min(frames-1,(t-from)*rate)),k=(Math.round(s)*n+i)*4
  return [q[k],q[k+1],q[k+2],q[k+3]] as const
}
