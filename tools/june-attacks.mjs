// June 22. Lay out where the red attacks on the globe come from and land.
// node --experimental-strip-types tools/june-attacks.mjs writes src/june/attacks.json
import {readFileSync,writeFileSync} from 'node:fs'
import {capitals,lean,letter,lift,nameplate,project,radius,spin} from '../src/june/earth.ts'
import {waves} from '../src/june/timing.ts'

const land=JSON.parse(readFileSync(new URL('../src/june/land.json',import.meta.url),'utf8'))
const rad=Math.PI/180,golden=137.507764
// Whether a place lies on land, by crossing the outlines in land.json.
export function onLand(lon,lat){
  const x=lon*100,y=lat*100
  let inside=false
  for(const ring of land)for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const [a,b,p,q]=[ring[i],ring[i+1],ring[j],ring[j+1]]
    if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)inside=!inside
  }
  return inside
}
export const vector=(lon,lat)=>[Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad),Math.cos(lat*rad)*Math.cos(lon*rad)]
export const place=([x,y,z])=>[Math.atan2(x,z)/rad,Math.asin(y)/rad]
export const apart=(a,b)=>Math.acos(Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))/rad
const inside=(lon,lat,a,b,c,d)=>lon>a&&lon<b&&lat>c&&lat<d
// Generous outlines of the three countries in view that give the warning.
export function country(lon,lat){
  if(inside(lon,lat,-5.6,1.6,50,58.8)||inside(lon,lat,-7.6,-5.4,54.2,55.3))return 'UK'
  if(inside(lon,lat,-138,-57,49.3,61))return 'CANADA'
  if(inside(lon,lat,-124,-71,32.7,48.6)||inside(lon,lat,-103,-94,28,32.7)||inside(lon,lat,-83,-80,26,32.7))return 'US'
}
// Open sea means no land within three degrees either, and no Arctic: an attack
// from there would seem to come from Russia.
export function openSea(lon,lat,room=3.2){
  const wide=room/Math.max(.2,Math.cos(lat*rad)),d=Math.SQRT1_2
  return lat<62&&![[0,0],[1,0],[-1,0],[0,1],[0,-1],[d,d],[d,-d],[-d,d],[-d,-d]].some(([a,b])=>onLand((lon+a*wide+540)%360-180,lat+b*room))
}
const five=capitals.map(([lon,lat])=>vector(lon,lat))
// How far a place on the picture lies from the nearest name, in its pixels.
export function fromName(lon,lat,t,except){
  const see=(a,b)=>project(a,b,spin(t),lift(t)),{x,y}=see(lon,lat)
  const u=x*Math.cos(lean)-y*Math.sin(lean),v=x*Math.sin(lean)+y*Math.cos(lean)
  return Math.min(...capitals.filter(([,,at,name])=>t>=at&&name!==except).map(([a,b,,name])=>{
    const c=see(a,b),p=nameplate(name,c.x,c.y,c.z*radius)
    if(p.alpha<.05)return Infinity
    const left=Math.min(p.u,p.u+p.side*p.wide),right=left+p.wide
    return Math.hypot(Math.max(0,left-u,u-right),Math.max(0,p.v-.76*letter-v,v-p.v))
  }))
}
const chance=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}

function routes(){
  const ground=[]
  for(let i=0;i<12000;i++){
    const lat=Math.asin(1-(2*i+1)/12000)/rad,lon=(i*golden+180)%360-180
    if(lat<-54||lat>61||lon<-10&&lon>-57&&lat>50||!onLand(lon,lat))continue
    // The five lights stay clear. The hits come down beside them.
    if(five.every(p=>apart(p,vector(lon,lat))>4.6))ground.push([lon,lat])
  }
  // The leaders who are warned are hit too, early and again and again.
  const home={2:'US',4:'UK',6:'CANADA'}
  const next=['US','CANADA','US','UK','CANADA']
  for(let i=9,k=0;i<waves.length;i+=4,k++)home[i]=next[k%next.length]
  const hits=[],quarters=[0,0,0,0]
  return waves.map(({at},i)=>{
    const last=at<83?at+.5:89.4
    let best,most=-Infinity
    for(const [j,[lon,lat]] of ground.entries()){
      if(home[i]&&country(lon,lat)!==home[i])continue
      const now=project(lon,lat,spin(at),lift(at)),then=project(lon,lat,spin(last),lift(last))
      const front=Math.min(now.z,then.z)
      if(front<.3||[at,85,86.5,88.5].some(s=>s>=at&&fromName(lon,lat,s)<7))continue
      // Spread them evenly over the picture that the climb ends in.
      const p=project(lon,lat,spin(88.5),lift(88.5))
      const near=p.z<0?1:Math.min(1,...hits.map(h=>Math.hypot(h.x-p.x,h.y-p.y)/radius))
      const score=near+.02*chance(i*31+j)+(i<3?1.2*front:0)
      if(score>most){most=score;best=[lon,lat]}
    }
    if(!best)throw Error('No place for attack '+i)
    const p=project(...best,spin(88.5),lift(88.5));if(p.z>0)hits.push(p)
    // The directions step round the compass by the golden angle. Of the ways
    // in that keep to the sea the longest, so that no trail seems to begin in
    // a country, take one from the quarter that has sent the fewest.
    const to=vector(...best),n=Math.hypot(to[2],to[0]),e=[to[2]/n,0,-to[0]/n]
    const north=[to[1]*e[2]-to[2]*e[1],to[2]*e[0]-to[0]*e[2],to[0]*e[1]-to[1]*e[0]]
    const ways=[]
    for(let k=0;k<240;k++){
      const course=(i*golden+k*24)*rad,far=.55+.85*chance(i*7.7+3+k*1.31)
      const start=to.map((x,q)=>x*Math.cos(far)+Math.sin(far)*(Math.cos(course)*north[q]+Math.sin(course)*e[q]))
      if(five.some(p=>apart(p,start)<14)||!openSea(...place(start),i<9?8:3.2))continue
      let cost=0
      for(let u=.06;u<.85;u+=.06){
        const v=start.map((x,q)=>(x*Math.sin((1-u)*far)+to[q]*Math.sin(u*far))/Math.sin(far))
        if(onLand(...place(v)))cost+=1-u
        // Nor may it pass over one of the five lights, as if it came from there.
        // The first nine are seen one by one: they keep further off, and off the names.
        if(five.some(p=>apart(p,v)<Math.min(i<9?17:9,apart(p,to))))cost+=5
        if(i<9&&fromName(...place(v),at-.3,country(...best))<9)cost+=5
      }
      const a=project(...place(start.map((x,q)=>x*.4+to[q]*.6)),spin(at),lift(at)),b=project(...best,spin(at),lift(at))
      ways.push({start,cost,quarter:(b.x>a.x)*2+(b.y>a.y)})
    }
    const least=Math.min(...ways.map(w=>w.cost))
    const {start:from,quarter}=ways.filter(w=>w.cost<=least+(i<9?.2:.9)).reduce((a,b)=>quarters[b.quarter]<quarters[a.quarter]?b:a)
    quarters[quarter]++
    return [...place(from),...best].map(x=>+x.toFixed(1))
  })
}
if(process.argv[1]?.endsWith('june-attacks.mjs')){
  const list=routes()
  writeFileSync(new URL('../src/june/attacks.json',import.meta.url),'[\n'+list.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n')
  for(const [i,r] of list.entries())console.log(i,waves[i].at.toFixed(2),r.join(' '),country(r[2],r[3])??'')
}
