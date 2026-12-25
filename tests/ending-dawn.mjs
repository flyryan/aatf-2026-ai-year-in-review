import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {createServer} from 'vite'

// New Year's morning, the last picture of the film, without a browser.
globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}ellipse(){}arc(){}rect(){}addPath(){}}
globalThis.DOMMatrix??=class M{
  constructor([a,b,c,d,e,f]=[1,0,0,1,0,0]){Object.assign(this,{a,b,c,d,e,f})}
  inverse(){const {a,b,c,d,e,f}=this,k=a*d-b*c;return new M([d/k,-b/k,-c/k,a/k,(c*f-d*e)/k,(b*e-a*f)/k])}
  transformPoint({x,y}){return {x:this.a*x+this.c*y+this.e,y:this.b*x+this.d*y+this.f}}
}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {make,free,share}=await load('/src/ending/dawn/index.ts'),{today,pictures}=await load('/src/ending/dawn/edition.ts')
const json=f=>JSON.parse(readFileSync(f,'utf8')),cues=json('art/ending/dawn/dawn.json'),room=json('art/ending/dawn/room.json')
const read=v=>typeof v==='number'?[v]:Array.isArray(v)?v.flatMap(x=>x.toArray()):v?.toArray?.()??[]
const screens=[[1280,720],[2520,1080],[1844,1383],[590,1280],[1383,1844]]
const play=(w,h)=>{
  const station=make({}),{uniforms}=station.group.children[0].material
  return {station,uniforms,at:(t,low=false)=>{station.update({t,w,h,low,phone:w<h,lasts:16,time:t});return Object.fromEntries(Object.entries(uniforms).map(([k,u])=>[k,read(u.value)]))}}
}

test('the morning comes back to itself after every round, and its camera always knows where to look',()=>{
  for(const [w,h] of screens){
    const {station,at}=play(w,h)
    for(let t=cues.still+6;t<cues.still+cues.round;t+=.37){
      const a=at(t),b=at(t+cues.round)
      for(const k in a)a[k].forEach((x,j)=>assert(Math.abs(x-b[k][j])<1e-6,k+' at '+t))
    }
    const calm=at(cues.still+3,true)
    for(const k of ['breath','nod','tail','ear'])assert.equal(Math.abs(calm[k][0]),0,k)
    for(let t=-1.6;t<30;t+=.1){const v=station.view({t,w,h});assert([...v.position,...v.target,v.fov].every(Number.isFinite))}
    const places=free(w,h)
    assert(places.length>0)
    for(const p of places)assert(p.x>=0&&p.y>=0&&p.x+p.width<=1&&p.y+p.height<=1)
    station.dispose()
  }
})

test('there is one sun: it comes once, never turns back, and then it stands',()=>{
  assert.equal(share(cues.sun[0]),0)
  for(let t=0;t<cues.sun[1]+8;t+=1/60){
    const step=share(t+1/60)-share(t)
    assert(step>=0&&step<.0025,'at '+t.toFixed(2))
    if(t>=cues.sun[1])assert.equal(step,0)
  }
  assert(Math.abs(share(60)-1)<.01)
  // Snow and shadows of the page follow the same sun that Blender used.
  const {at}=play(1280,720),cot=d=>1/Math.tan(d*Math.PI/180),mix=(a,b,u)=>a+(b-a)*u
  for(const t of [2,7,40]){
    const u=share(t),C=-mix(cot(room.sun.across[0]),cot(room.sun.across[1]),u),H=mix(...room.sun.height,u)*Math.PI/180,[c,s]=at(t).ray
    assert(Math.abs(c-C)<2e-3,'direction at '+t);assert(Math.abs(s-Math.sqrt(1+C*C)*Math.tan(H))<2e-3,'height at '+t)
    const {ofA,ofB}=at(t);assert(Math.abs([...ofA,...ofB].reduce((a,b)=>a+b)-1)<1e-9)
  }
})

test('the shadow of the window post leaves each dot as its note sounds',async()=>{
  const {onDesk}=await load('/src/ending/dawn/paint.ts'),{dots}=await load('/src/ending/landing/page.ts')
  const second=room.windows.each[1],[x0,wide]=second.up[1],deep=room.windows.deep/2+.004
  for(const phone of [false,true]){
    const {uniforms}=play(...(phone?[590,1280]:[1280,720])),edge=(phone?room.upright.post:x0)-wide/2
    // Where the shadow's near edge is, beside a dot and in metres on the desk.
    const ahead=(t,i)=>{
      const [x,y]=dots(phone)[i],p=onDesk(phone).transformPoint({x,y}),e=uniforms.toDesk.value.elements
      const q=[0,1,2].map(k=>e[k]*p.x+e[k+3]*p.y+e[k+6]),X=q[0]/q[2],Y=q[1]/q[2]
      const cot=d=>1/Math.tan(-d*Math.PI/180),C=cot(room.sun.across[0])+(cot(room.sun.across[1])-cot(room.sun.across[0]))*share(t)
      return deep-(X-edge)/C-Y
    }
    cues.dots.forEach((t,i)=>{
      assert(ahead(t-1.2,i)<0,'dot '+i+' is still in the shadow before '+t);assert(ahead(t+1.2,i)>0,'dot '+i+' is free after '+t)
      // Less than half a dot off as it sounds.
      assert(Math.abs(ahead(t,i))<.0025,'dot '+i+': '+ahead(t,i))
    })
  }
})

test('the monitor shows either the test card or the real first edition of the year',()=>{
  assert.ok(['waiting','edition'].includes(today.shows))
  if(today.shows==='edition'){
    assert.equal(today.date,'January 1, 2027');assert.equal(today.cover,'ending/dawn/edition.webp');assert.ok(today.headline.trim().length>8)
  }else assert.deepEqual(Object.keys(today),['shows'])
  // Every picture is there, none is left over, and together they stay small.
  assert.deepEqual(readdirSync('public/ending/dawn').filter(f=>f!=='.DS_Store').map(f=>'ending/dawn/'+f).sort(),[...pictures].sort())
  assert(pictures.every(f=>existsSync('public/'+f)))
  assert(pictures.reduce((n,f)=>n+statSync('public/'+f).size,0)<1.5e6)
})
