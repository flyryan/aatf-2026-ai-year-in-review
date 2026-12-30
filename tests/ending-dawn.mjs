import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {createServer} from 'vite'

// New Year's morning, the last picture of the film, without a browser.
globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}ellipse(){}arc(){}rect(){}addPath(){}}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {make,framed,free,share,sunAt}=await load('/src/ending/dawn/index.ts'),place=await load('/src/ending/dawn/place.ts'),{today,pictures}=await load('/src/ending/dawn/edition.ts')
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

test('page, dots and pencil lie where the landing left them',async()=>{
  const night=await load('/src/ending/landing/space.ts'),{dots,size}=await load('/src/ending/landing/page.ts'),{lying}=await load('/src/ending/landing/hand.ts'),{onDesk}=await load('/src/ending/dawn/paint.ts')
  for(const phone of [false,true]){
    const theirs=night.board({...night.first,pitch:0},phone),[W,H]=size(phone),{x,y,angle,long}=lying(phone)
    for(const [name,X,Y] of [['corner',0,0],['corner',W,0],['corner',W,H],['corner',0,H],['corner of the leaf',-W,0],['corner of the leaf',-W,H],...dots(phone).map(([a,b])=>['dot',a,b]),['point of the pencil',x,y],['end of the pencil',x+long*Math.cos(angle),y+long*Math.sin(angle)]]){
      const a=night.to(theirs,X,Y),b=place.through(onDesk(phone),X,Y),off=Math.hypot(a[0]-b[0],a[1]-b[1])
      assert.ok(off<.5,(phone?'upright ':'wide ')+name+' is '+off.toFixed(2)+' off')
    }
  }
})

// 39:00 of the film, in a window a little wider than high: the page with its dots was left of the picture.
test('the three dots and the line above them are in the picture in every shape, and no shape jumps',async()=>{
  const {dots,dotSize,line}=await load('/src/ending/landing/page.ts'),{onDesk}=await load('/src/ending/dawn/paint.ts'),{upright}=await load('/src/ending/shape.ts')
  const cuts=[.74,1.01]
  let old
  for(let a=.42;a<4.2;a+=.004)for(const t of [cues.dots[0],40]){
    const w=a*1000,phone=upright(w,1000),[x,y,W,H]=framed(t,w,1000),r=dotSize(phone)/2,at=(X,Y)=>{const [u,v]=place.through(onDesk(phone),X,Y);return [(u-x)/W,(v-y)/H]}
    for(const [X,Y] of dots(phone))for(const [u,v] of [at(X-r,Y),at(X+r,Y),at(X,Y+r)])assert(u>.03&&u<.97&&v>.03&&v<.97,'a dot at '+u.toFixed(3)+', '+v.toFixed(3)+' in '+a.toFixed(3))
    if(a<1.333||a>1.34)assert(at(phone?33:48,line(phone).y)[0]>-.002,'the line begins outside in '+a.toFixed(3))
    if(!phone){const [l,t1,wide,high]=[563,197,257,190];assert(l>x&&l+wide<x+W&&t1+high<y+H,'his face in '+a.toFixed(3));if(a<3.7)assert(t1>y,'his hair in '+a.toFixed(3))}
    if(t===40){
      const now=[x,y,W,H]
      if(old&&!cuts.some(c=>old.a<c&&a>=c))now.forEach((v,i)=>assert(Math.abs(v-old.now[i])<18,'a step at '+a.toFixed(3)))
      old={a,now}
    }
  }
  // Where nothing was lost it stays the frame it was.
  for(const a of [4/3,1376/970,16/9,844/390,2520/1080])for(const t of [0,5,40]){
    const [x,,W]=framed(t,a*1000,1000);assert.equal(x,1172-W/2-W/2)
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
  // Snow and dust follow the same sun that Blender used.
  const {at}=play(1280,720),cot=d=>1/Math.tan(d*Math.PI/180),mix=(a,b,u)=>a+(b-a)*u
  for(const t of [2,7,40]){
    const u=share(t),a=mix(...room.sun.across,u)*Math.PI/180,[c,d]=room.sun.height.wide,[x,y]=at(t).ray
    assert(Math.abs(x-Math.tan(a))<1e-6,'direction at '+t);assert(Math.abs(y-1/mix(cot(c),cot(d),u)/Math.cos(a))<1e-6,'height at '+t)
    const {ofA,ofB}=at(t);assert(Math.abs([...ofA,...ofB].reduce((a,b)=>a+b)-1)<1e-9)
  }
})

test('the window of the shader is the one that Blender and the painter had',()=>{
  const {window:w,camera:c}=room,near=(a,b,what,e=1e-9)=>assert(Math.abs(a-b)<e,what+': '+a+' '+b)
  ;[w.to+w.frame,w.from-w.frame,w.sill+w.frame,w.top-w.frame].forEach((v,i)=>near(place.glass[i],v,'glass'))
  assert.deepEqual(place.bars.map(b=>[...b]),[...w.up.map(b=>[0,...b]),...w.across.map(b=>[1,...b])])
  near(place.seen.f,c.f,'f');near(place.seen.cx,c.cx,'cx');near(place.seen.horizon,c.horizon,'horizon');near(place.seen.eye[2],c.above,'eye')
  const T=c.turned*Math.PI/180;[[Math.cos(T),-Math.sin(T)],[Math.sin(T),Math.cos(T)]].forEach((v,i)=>v.forEach((x,k)=>near(place.seen[['right','ahead'][i]][k],x,'turned',1e-4)))
  // The painted desk ends where the wall with the window stands.
  const [x,y]=place.through(place.desk.clone().invert(),...room.back.at(-1));near(x,place.seen.wall,'wall',2e-3);near(y,0,'corner',2e-3);near(place.seen.pane-place.seen.wall,w.deep/2,'pane')
})

test('the shadow of the lower bar leaves each dot as its note sounds',async()=>{
  const {onDesk}=await load('/src/ending/dawn/paint.ts'),{dots}=await load('/src/ending/landing/page.ts')
  const [height,thick]=room.window.across[0],front=place.seen.pane+.004,inverse=place.desk.clone().invert()
  for(const phone of [false,true]){
    // How far a dot is from the shadow's edge, in metres on the desk: less than nothing is still behind the bar.
    const free=(t,i)=>{
      const [X,Y]=place.through(inverse,...place.through(onDesk(phone),...dots(phone)[i])),[a,e]=sunAt(share(t),phone),far=(front-X)/Math.cos(a)
      const side=Y+(front-X)*Math.tan(a);assert(room.window.up.every(([y])=>Math.abs(side-y)>.03)&&side<room.window.from-.05,'no post stands in the way: '+side)
      return (far-(height+thick/2)/Math.tan(e))*Math.cos(a)
    }
    cues.dots.forEach((t,i)=>{
      assert(free(t-1.2,i)<-.006,'dot '+i+' is still in the shadow before '+t);assert(free(t-1.2,i)>-thick*3.4,'dot '+i+' is behind the bar, not under it');assert(free(cues.sun[1],i)>.003,'dot '+i+' is free at the end')
      assert(Math.abs(free(t,i))<.0025,'dot '+i+': '+free(t,i))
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
