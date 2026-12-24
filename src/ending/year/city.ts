import {cue} from './time.ts'
import {all as whole,each,ending,made,seconds} from './numbers.ts'
import book from '../../../art/ending/year/windows.json' with {type:'json'}

// The year as a city at night. Twelve streets run into one round square, a
// street for each month, December towards us. Every lit window is one daily
// cover. Later each cover breaks up into the seconds of film of its own month, and
// they leave for the towers of the eight days.
export const {days}=book
export {seconds}
// Film seconds where a new month begins, on the released film's clock. The
// opening belongs to January.
const begins=[0,124,163,201,270,406,530,612,705,905,1204,1572]
export const centre=-54,square=28
export const coverW=3.2,coverH=1.4
// How far a sheet on a roof is tipped back.
export const tip=-1.2
const slots=4,pitch=5.6,lane=2.3,deep=3.5
export const tau=2*Math.PI
// The six covers at the entrance, from the ground up, left and right in turn.
export const near=['12-16','12-07','12-10','12-12','12-08','12-14']
// Seen from above, clockwise. December's street points at the visitor.
export const heading=(month:number)=>tau*(.25+(month+1)/12)

export interface House{x:number,z:number,turn:number,h:number,month:number,w:number,d:number,order:number,empty:number}
export interface City{
  count:number
  // For each window: its cover, the part of the cover it carries, its place in
  // the city, and its place in the tower of the day when this second was done.
  ids:Float32Array      // second, cover, month, order in the film 0..1
  part:Float32Array     // u, v, width, height on the cover
  home:Float32Array     // x y z turn, as a piece of its cover
  slot:Float32Array     // day, window of the tower, 1 if its picture stays there, 1 if it is of the ending
  seed:Float32Array
  // When it lights up, when it leaves its house, its place among the six large covers or
  // -1, its place among December's covers or -1.
  when:Float32Array
  // The cover it turns over to while the address is read, and when.
  swap:Float32Array
  houses:House[]
  dark:House[]
}
export function random(seed:number){
  let s=seed>>>0
  return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
export function build():City{
  const rand=random(2026)
  const ids:number[]=[],part:number[]=[],home:number[]=[],places:number[]=[],seed:number[]=[],when:number[]=[],swap:number[]=[],houses:House[]=[]
  // What a day added to the film arrives while the red line passes that day.
  const flight=(second:number,p:number)=>{
    const day=made.lengths.findIndex(l=>second<l),from=day?made.lengths[day-1]:0
    return {day,leaves:cue.days[day]+cue.lands+cue.landing*(second-from)/(made.lengths[day]-from)+p*.1-cue.flies}
  }
  // How far along the red line each street lies, 0 to 1.
  const way=route(),far=[0];for(let i=1;i<way.points.length;i++)far.push(far[i-1]+Math.hypot(way.points[i][0]-way.points[i-1][0],way.points[i][1]-way.points[i-1][1]))
  for(let m=0;m<12;m++){
    const key=String(m+1).padStart(2,'0')
    const covers=days.flatMap((d,i)=>d.startsWith(key)?[i]:[])
    const from=begins[m],to=begins[m+1]??seconds,a=heading(m)
    // Out along one side of the street, back along the other.
    const sites=Array.from({length:slots*2},(_,i)=>i<slots?[i,1]:[2*slots-1-i,-1])
    const rx=Math.cos(a),rz=Math.sin(a),sx=-rz,sz=rx
    // The entrance of December's street shows six covers to whoever arrives.
    const front=m===11?near.map(d=>days.indexOf(d)).filter(i=>i>=0):[],rest=covers.filter(c=>!front.includes(c))
    let taken=0
    sites.forEach(([slot,side],s)=>{
      const door=m===11&&slot===slots-1
      const until=Math.round((s+1)*rest.length/sites.length),mine=rest.slice(taken,until)
      taken=until
      const r=square+slot*pitch+(slot&&m<11?rand()*.7:0),off=side*(lane+deep/2)
      const x=rx*r+sx*off,z=centre+rz*r+sz*off
      // Two faces carry windows: the ones that look most towards the visitor.
      // The face to the street wins when it can.
      const nx=-x,nz=8-z,n=Math.hypot(nx,nz)
      // When one of the four lights passes this house.
      let by=0,close=Infinity
      for(let i=m?way.ends[m-1]:way.first;i<=way.ends[m];i++){const d=Math.hypot(way.points[i][0]-x,way.points[i][1]-z);if(d<close){close=d;by=i}}
      const pass=cue.run+(far[by]/far[far.length-1]*4%1)*cue.runs
      let faces=[[-sx*side,-sz*side,.35],[sx*side,sz*side,0],[rx,rz,0],[-rx,-rz,0]]
        .map(([fx,fz,like])=>({fx,fz,k:(fx*nx+fz*nz)/n+like})).sort((p,q)=>q.k-p.k).slice(0,2)
      if(m===11)faces=[{fx:-sx*side,fz:-sz*side,k:1},{fx:rx,fz:rz,k:1}]
      const shares=m===11||faces[1].k>.12?2:1
      // On this side of the lake one sees the roofs, so one cover lies up there,
      // tipped towards the visitor.
      const roof=z>centre+6&&mine.length>(door?0:1)?1:0,best=[[sx,sz],[-sx,-sz],[rx,rz],[-rx,-rz]].reduce((p,q)=>q[1]>p[1]?q:p)
      faces=[...faces,{fx:best[0],fz:best[1],k:0}]
      const all=[...mine.map((cover,i)=>({cover,f:i<roof?2:m===11?0:(i-roof)%shares})),
        // From the roof down.
        ...door?front.filter((_,i)=>i%2===(side>0?0:1)).reverse().map(cover=>({cover,f:1})):[]]
        .map(({cover,f})=>{
          const c=covers.indexOf(cover),t0=from+Math.floor(c*(to-from)/covers.length),t1=from+Math.floor((c+1)*(to-from)/covers.length),k=t1-t0
          const cols=k<2?1:k<7?2:3
          return {cover,c,f,t0,k,rows:Math.ceil(k/cols)}
        })
      const h=Math.max(...[0,1].map(f=>all.filter(q=>q.f===f).length*(coverH+.22)))
      // Pictures hang from the roof down, what is dark is down in the street.
      const base=m===11?.42:.45+.8*rand()**2,down=[0,0,0],top=h+base
      let empty=0
      for(const {cover,c,f,t0,k,rows} of all){
        const {fx,fz}=faces[f],up=f===2,out=up?0:deep/2+.09,cx=x+fx*out,cz=z+fz*out,turn=Math.atan2(fx,fz),ux=Math.cos(turn),uz=-Math.sin(turn)
        // Which way is up on this sheet, and the middle of its first row.
        const [vx,vy,vz]=up?[Math.sin(tip)*Math.sin(turn),Math.cos(tip),Math.sin(tip)*Math.cos(turn)]:[0,1,0]
        const y1=up?top+.14+vy*coverH/2:top-.16-down[f]-coverH/2,large=near.indexOf(days[cover]),own=c*.61803398875%1
        // Within a street the covers trade places in a ring: each one stays on view
        // once. The six large ones stay where they are.
        const other=large>=0?cover:rest[(rest.indexOf(cover)+Math.floor(rest.length*.38))%rest.length]
        const lit=large>=0?cue.near+large*cue.beat:m===11?cue.near+2.2+(-9-z)*.05+own*.3:cue.light+m*cue.lightStep+own*.16
        let j=0
        for(let row=0;row<rows;row++){
          const here=Math.floor((row+1)*k/rows)-Math.floor(row*k/rows)
          for(let col=0;col<here;col++,j++){
            const u=(col+.5)/here-.5,v=(row+.5)/rows,film=t0+j,p=[rand(),rand(),rand(),rand()]
            ids.push(film,cover,m,film/whole)
            part.push(col/here,row/rows,1/here,1/rows)
            const lift=(.5-v)*coverH
            home.push(cx+ux*u*coverW+vx*lift,y1+vy*lift,cz+uz*u*coverW+vz*lift,turn+(up?20:0))
            seed.push(...p)
            const {day,leaves}=flight(film,p[0])
            places.push(day,Math.floor(film/each),film%each?0:1,0)
            empty=Math.max(empty,leaves)
            when.push(lit,leaves,large,m===11?c:-1)
            swap.push(other,large>=0?1e4:pass+own*.46+v*.10+(col/here)*.10,0,0)
          }
        }
        down[f]+=coverH+.22
      }
      houses.push({x,z,turn:Math.atan2(rx,rz),h:top,month:m,w:deep,d:deep,order:(m+s/8)/12,empty})
    })
  }
  // The ending has no news of its own and no house. Its pictures come past the
  // visitor's shoulder, out of the hall where he has just seen it.
  const other=random(1224)
  for(let j=0;j<ending;j++){
    const film=seconds+j,p=[other(),other(),other(),other()],{day,leaves}=flight(film,p[0])
    ids.push(film,0,11,film/whole);part.push(0,0,1,1)
    home.push(5+9*p[1],2+6*p[2],-14+10*p[3],0)
    seed.push(...p);places.push(day,Math.floor(film/each),film%each?0:1,1)
    when.push(1e4,leaves,-1,-1);swap.push(0,1e4,0,0)
  }
  // The rest of the city sleeps. It only catches the light of the others.
  const dark:House[]=[]
  for(let ring=0;ring<15;ring++){
    const r=square+5+ring*6.4,n=Math.floor(tau*r/6.6)
    for(let i=0;i<n;i++){
      const a=(i+rand()*.4)/n*tau,x=Math.cos(a)*r,z=centre+Math.sin(a)*r,w=2.8+rand()*2.2,d=2.8+rand()*2.2
      const near=Math.round(a/tau*12)/12*tau,across=Math.abs(Math.sin(a-near)*r),along=Math.cos(a-near)*r
      if(across<lane+deep+w/2+1.1&&along<square+slots*pitch+3)continue
      // The way in stays open, and nothing dark stands before what is lit.
      if(z>centre&&(Math.abs(x)<7.5||r<square+slots*pitch+5))continue
      const edge=Math.min(1,Math.max(0,(r-square)/60))
      // Between the lit streets they stay low, or they would stand there as black blocks.
      const h=Math.min((1.6+rand()**2*(3+5*edge))*(z>centre+20?.75:1),r<square+slots*pitch+4?1.9:99)
      dark.push({x,z,turn:Math.atan2(Math.cos(a),Math.sin(a)),h,month:-1,w,d,order:0,empty:0})
    }
  }
  const f=(a:number[])=>new Float32Array(a)
  return {count:ids.length/4,ids:f(ids),part:f(part),home:f(home),slot:f(places),seed:f(seed),when:f(when),swap:f(swap),houses,dark}
}
// The small lights of the two films light the six covers at the entrance:
// [x, y, z, second of `year`].
export function landings(){
  const {ids,part,home,when,count}=build(),spots=new Map<number,[number,number,number,number]>()
  for(let i=0;i<count;i++)if(when[4*i+2]>=0){
    const c=ids[4*i+1],a=home[4*i+3],du=(.5-part[4*i]-part[4*i+2]/2)*coverW,dv=(part[4*i+1]+part[4*i+3]/2-.5)*coverH
    if(!spots.has(c))spots.set(c,[home[4*i]+Math.cos(a)*du,home[4*i+1]+dv,home[4*i+2]-Math.sin(a)*du,when[4*i]])
  }
  return [...spots.values()].sort((a,b)=>a[3]-b[3])
}
// One line, out and back along every street and on around the square. The
// corners are round, as a pencil takes them. Also gives where each street ends.
export function route(){
  const p:[number,number][]=[],r0=square-4.5,r1=square+slots*pitch-1.5,half=.62,bow=1.7,ends:number[]=[]
  const add=(x:number,z:number)=>{p.push([x,z])}
  const q0=heading(-1),turn=(half+bow)/r0
  // In from the hall, down December's street, half way round the square.
  for(let i=0;i<=40;i++)add(-half,6-i/40*(6-(centre+r0+bow)))
  for(let m=0;m<12;m++){
    const a=heading(m),before=m?heading(m-1):q0,c=Math.cos(a),s=Math.sin(a)
    const put=(r:number,o:number)=>add(c*r-s*o,centre+s*r+c*o)
    // Out of the last street into the ring, along it, and into the next one.
    const bc=Math.cos(before),bs=Math.sin(before)
    const old=(r:number,o:number)=>add(bc*r-bs*o,centre+bs*r+bc*o)
    if(m)for(let i=1;i<=5;i++){const k=i/5*Math.PI/2;old(r0+bow-Math.sin(k)*bow,half+bow-Math.cos(k)*bow)}
    for(let i=1;i<=12;i++){const q=before+turn+(a-before-2*turn)*i/12;add(Math.cos(q)*r0,centre+Math.sin(q)*r0)}
    for(let i=1;i<=5;i++){const k=i/5*Math.PI/2;put(r0+bow-Math.cos(k)*bow,-half-bow+Math.sin(k)*bow)}
    for(let i=1;i<=18;i++)put(r0+bow+(r1-r0-bow)*i/18,-half)
    for(let i=1;i<=10;i++){const k=i/10*Math.PI;put(r1+Math.sin(k)*half,-Math.cos(k)*half)}
    for(let i=1;i<=18;i++)put(r1+(r0+bow-r1)*i/18,half)
    ends.push(p.length-1)
  }
  return {points:p,first:40,ends}
}
