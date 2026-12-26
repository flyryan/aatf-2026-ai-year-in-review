import {type C,type Point,ease,mix,pulse,spot,TAU,type} from '../overture/paint.ts'
import {drawFlare} from '../april/specimen.ts'
import {squareGrid,projected,count,type Pattern} from './pairs.ts'

// The same 385 dots twice. First Erdős's grid with every one-inch pair, then
// the grid from four dimensions with every one of its pairs. Seconds are
// those of the field scene.
export const beats={gather:.8,grid:1.28,release:3.44,turn:3.74,lock:5.46,woven:5.34,run:6.75,inward:8.48,clear:9.85} as const
// The square grid's light and its count are gone before the dots set off.
export const released=(t:number)=>ease(beats.release,beats.turn,t)
// Every pair is one shot of light, from the dot nearer the centre to the
// other. The light spreads in rings and takes `paces` seconds for an inch.
export const flight=.3
export const paces={square:.72,window:.62}
export type Shot={a:Point,b:Point,near:number,far:number,at:number,teal:boolean}

const span=(p:Point)=>Math.hypot(p[0],p[1])
const shots=(p:Pattern,from:number,pace:number):Shot[]=>p.pairs.flatMap((list,direction)=>list.map(([i,j])=>{
  const flip=span(p.at[i])>span(p.at[j])+1e-9
  const a=p.at[flip?j:i],b=p.at[flip?i:j]
  // Three of twelve directions, an even sixth of a turn apart, are teal.
  return {a,b,near:span(a),far:span(b),at:from+pace*span(a)+.05*(direction%4),teal:p.pairs.length===12&&direction%4===1}
}))

// The four-dimensional grid as it first comes into view, a good quarter of
// the way round. The other shadow is the depth we see: what comes towards us
// grows, spreads and brightens.
const aside=1.27
function shadow(woven:Pattern,j:number,theta:number){
  const [x,y]=woven.at[j],[u,v]=woven.hidden[j],co=Math.cos(theta),si=Math.sin(theta)
  return {x:x*co+u*si,y:y*co+v*si,near:(u*co-x*si)*si}
}
// Give every dot of the grid the nearest free place there. Both patterns look
// the same after a quarter turn, so one quarter decides for all four.
function* seats(grid:Pattern,woven:Pattern){
  const turn=([x,y]:Point,n:number):Point=>n===1?[-y,x]:n===2?[-x,-y]:n===3?[y,-x]:[x,y]
  const first=(p:Point)=>{const a=Math.atan2(p[1],p[0]);return span(p)>1e-9&&a>-1e-9&&a<TAU/4-1e-9}
  const seek=(p:Pattern,at:Point)=>p.at.findIndex(q=>Math.hypot(q[0]-at[0],q[1]-at[1])<1e-6)
  const from=grid.at.filter(first)
  const to=woven.at.flatMap((at,j)=>first(at)?[j]:[])
  // A quarter turn of the pattern turns this shadow by a quarter as well,
  // the same way round or the other. `sense` says which.
  const [one]=to,s=shadow(woven,one,TAU/4),r=shadow(woven,seek(woven,turn(woven.at[one],1)),TAU/4)
  const sense=Math.hypot(r.x+s.y,r.y-s.x)<1e-6?1:3
  const spots=to.map(j=>{const {x,y}=shadow(woven,j,aside);return [x,y] as Point})
  const cost=(i:number,m:number)=>{
    let best=[Infinity,0]
    for(let q=0;q<4;q++){
      const [x,y]=sense===1?turn(spots[m],q):spots[m]
      const d=(from[i][0]*1.42-x)**2+(from[i][1]*1.42-y)**2
      if(d<best[0])best=[d,q]
      if(sense!==1)break
    }
    return best
  }
  yield
  const order=from.map((_,i)=>i),price=from.map((_,i)=>to.map((_,m)=>cost(i,m)))
  yield
  // Start by distance from the centre, then swap while any swap helps.
  order.sort((p,q)=>span(from[p])-span(from[q]))
  const far=to.map((_,m)=>m).sort((p,q)=>span(spots[p])-span(spots[q]))
  const pick=new Array<number>(from.length)
  order.forEach((i,n)=>{pick[i]=far[n]})
  for(let better=true,round=0;better&&round<40;round++){
    better=false
    for(let i=0;i<pick.length;i++)for(let j=0;j<i;j++){
      if(price[i][pick[j]][0]+price[j][pick[i]][0]<price[i][pick[i]][0]+price[j][pick[j]][0]-1e-9){
        [pick[i],pick[j]]=[pick[j],pick[i]];better=true
      }
    }
  }
  yield
  const list=new Array<number>(grid.at.length)
  list[seek(grid,[0,0])]=seek(woven,[0,0])
  for(const [i,m] of pick.entries())for(let q=0;q<4;q++)
    list[seek(grid,turn(from[i],q))]=seek(woven,turn(woven.at[to[m]],(q+price[i][m][1])%4))
  return list
}

// Some 80 ms of arithmetic. The scene before this one asks for it, a step at a time.
function* make(){
  const grid=yield* squareGrid(),woven=yield* projected()
  yield
  const square=shots(grid,beats.grid,paces.square),window=shots(woven,beats.woven,paces.window)
  const landings=[square,window].map(set=>set.map(s=>s.at+flight).sort((a,b)=>a-b))
  yield
  return {grid,woven,square,window,landings,places:yield* seats(grid,woven),reach:Math.max(...woven.at.map(span)),
    // The moment the new pattern has as many pairs as the square grid ever had.
    level:landings[1][count(grid)-1],complete:landings.map(l=>l.at(-1)!)}
}
type Plan=ReturnType<typeof make> extends Generator<void,infer T>?T:never
let made:Plan|undefined
export function* planning(){
  if(made)return
  const plan=yield* make()
  made??=plan
}
export const plan=()=>{if(!made)for(const _ of planning());return made!}

export function tally(t:number){
  const list=plan().landings[Number(t>=beats.turn)]
  let a=0,b=list.length
  while(a<b){const m=(a+b)>>1;if(list[m]<=t)a=m+1;else b=m}
  return a
}

// Each dot leaves the board for its place in the turning grid. The depth is
// real: what comes towards us grows, spreads and brightens, what goes away
// shrinks and dims.
function flying(t:number,i:number){
  const {grid,woven,places}=plan(),from=grid.at[i]
  const theta=aside*(1-ease(beats.turn+.3,beats.lock,t))
  const late=.3*span(from)/1.37,k=ease(beats.turn+late,beats.turn+.78+late,t)
  const s=shadow(woven,places[i],theta)
  const near=k*s.near+.42*Math.sin(Math.PI*ease(beats.turn+late,beats.turn+1.1+late,t))
  const scale=1/(1-.3*Math.max(-1.6,Math.min(1.6,near)))
  return {at:[mix(from[0],s.x,k)*scale,mix(from[1],s.y,k)*scale] as Point,near}
}
export type Mote={x:number,y:number,size:number,light:number,from:Point}
export function dotsAt(t:number):Mote[]{
  if(t<beats.gather||t>beats.clear+.2)return []
  const {grid,woven,places}=plan(),move=t>beats.turn&&t<beats.lock+.2
  return grid.at.map((from,i)=>{
    const ring=span(from),at=beats.gather+.42*ring,lit=ease(at,at+.34,t)
    const home=t>beats.turn?woven.at[places[i]]:from
    // At the end the centre star draws them all in, the nearest first.
    const start=beats.inward+.12+.26*span(home),pull=(t:number)=>1-Math.max(0,Math.min(1,(t-start)/.76))**2.2
    const now=move?flying(t,i):{at:home,near:0},left=pull(t)
    const old=move?flying(t-.06,i).at:left<1?home.map(v=>v*pull(t-.09)) as Point:now.at
    const land=pulse(t,beats.woven+paces.window*span(now.at),.13)
    const {near}=now
    return {x:now.at[0]*left,y:now.at[1]*left,from:old,
      size:Math.max(.12,(.44+.42*pulse(t,at+.26,.16)+.16*land)*(1+.95*near)),
      // On the way in each dot melts into the star's glow. A stream of bright
      // points through one spot would flicker.
      light:lit*ease(.12,.8,left)*Math.max(.1,Math.min(1.1,.86+.6*near)+.25*land)}
  })
}

// The centre dot shows its own partners: the circle's stars.
export function partners(c:C,t:number,inch:number,k:number){
  const {grid,woven,reach}=plan(),second=t>=beats.turn
  const from=second?beats.woven:beats.grid,gone=second?0:released(t)
  const go=Math.min(1,Math.max(0,(t-from)/flight)),opacity=c.globalAlpha
  const start=beats.inward+.3*(reach-1),back=second?1-ease(start,start+.55,t):1
  const end=go*back
  if(end<=gone)return
  c.save();c.lineCap='round'
  for(const [n,[x,y]] of (second?woven:grid).spokes.entries()){
    c.globalAlpha=opacity*.6*(1-gone)
    c.beginPath();c.moveTo(0,0);c.lineTo(x*inch*end,y*inch*end)
    c.strokeStyle='#ffdf9e';c.lineWidth=k*.07;c.stroke()
    c.globalAlpha=opacity*ease(.6,1,go)*(1-gone)*ease(.55,1,back)
    drawFlare(c,x*inch,y*inch,k*(.94+.17*Math.cos(3*t+1.7*n)+.36*pulse(t,from+flight,.17)))
  }
  c.restore()
}

export const number=(n:number)=>n<1000?String(n):Math.floor(n/1000)+','+String(n%1000).padStart(3,'0')
// Name the picture and count it. The gauge under the count keeps a mark
// where the square grid stopped. The new pattern runs past it.
export function labels(c:C,x:number,top:number,bottom:number,fs:number,t:number,alpha:number){
  const shown=alpha*ease(1.05,1.6,t)*(1-ease(7.9,8.35,t))
  if(shown<.002)return
  const {grid,woven,complete,level}=plan(),later=t>=beats.turn
  const first=1-released(t),second=ease(beats.lock-.4,beats.lock,t)*(1-ease(7.3,7.75,t))
  c.save()
  c.globalAlpha=shown
  c.globalAlpha=shown*Math.max(first,second)
  spot(c,x,top-.3*fs,fs*11,fs*1.8,'#081928f4','#081928c4','#07162500')
  c.globalAlpha=shown
  spot(c,x,bottom+.1*fs,fs*10.5,fs*2.5,'#081928f8','#081928d8','#07162500')
  c.globalAlpha=shown*first
  type(c,'Erdős’s square grid',x,top,fs,'#fff5d4','700 Gotham','center')
  c.globalAlpha=shown*second
  type(c,'Four-dimensional grid, projected flat',x,top,fs,'#fff5d4','700 Gotham','center')
  const size=1.13*fs,n=tally(t),total=count(woven),old=count(grid)
  const live=later?ease(beats.woven,beats.woven+.25,t):first
  c.globalAlpha=shown
  type(c,'385 dots',x-.55*size,bottom,size,'#fff5d4','700 Gotham','right')
  c.globalAlpha=shown*live
  type(c,'·',x,bottom,size,'#ffd98a','700 Gotham','center')
  type(c,number(n)+' pairs',x+.55*size,bottom,size,'#ffd98a','700 Gotham','left')
  const w=12.5*fs,left=x-w/2,y=bottom+.74*fs,mark=left+w*old/total,thick=.17*fs
  c.lineCap='round';c.lineWidth=thick
  c.globalAlpha=shown*.36
  c.strokeStyle='#8bcde3';c.beginPath();c.moveTo(left,y);c.lineTo(left+w,y);c.stroke()
  if(n&&live){
    c.globalAlpha=shown*live
    c.strokeStyle='#ffc766';c.beginPath();c.moveTo(left,y);c.lineTo(left+w*n/total,y);c.stroke()
  }
  const set=ease(complete[0]-.15,complete[0]+.15,t),hit=pulse(t,level,.16)
  if(set){
    c.globalAlpha=shown*set
    c.strokeStyle='#fff5d4';c.lineWidth=.1*fs
    c.beginPath();c.moveTo(mark,y-.27*fs);c.lineTo(mark,y+.27*fs);c.stroke()
    if(later){
      c.globalAlpha=shown*ease(beats.turn,beats.turn+.4,t)
      type(c,'Square grid '+number(old),mark,y+.98*fs,.64*fs,'#fff5d4','600 Work','center')
    }
    if(hit>.02){
      c.globalAlpha=shown*hit
      c.globalCompositeOperation='screen'
      drawFlare(c,mark,y,.85*fs)
    }
  }
  c.restore()
}
