import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'vite'
import {start,landing,duration,length,credits,stations,at,lasts,bar} from '../src/ending/timing.ts'
import {length as december} from '../src/december/timing.ts'

// The hall, the player and the opening of the credits, without a graphics card.
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8')
const cuts=[]
const canvas=()=>{
  const c={width:300,height:150},pen=new Proxy({canvas:c,measureText:s=>({width:s.length*50}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
    {get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,location:{search:''},Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} arcTo(){} rect(){} roundRect(){} addPath(){}},HTMLCanvasElement:class{},
  document:{baseURI:'http://film/',createElement:canvas,querySelector:()=>null,getElementById:()=>null,querySelectorAll:()=>[],fonts:{load:async()=>[]}},
  Image:class{naturalWidth=64;naturalHeight=32;decode(){return Promise.resolve()}},
  createImageBitmap:async(image,x,y,w,h)=>{const b={y,h,open:true,close(){this.open=false}};cuts.push(b);return b}})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const T=await load('three'),{air}=await load('/src/ending/world/air.ts'),{Lights}=await load('/src/ending/world/light.ts')
// All of them before the first test: the server closes after the last one that is known.
const {make,inside,when}=await load('/src/ending/open/index.ts')
const year=Object.assign({},...await Promise.all(['city','days','moves','time','count','numbers'].map(n=>load('/src/ending/year/'+n+'.ts'))))
const {line}=await load('/src/ending/world/line.ts'),{script,scripting}=await load('/src/ending/world/hand.ts'),{send}=await load('/src/ending/world/send.ts')
const {Credits}=await load('/src/ending/credits.ts'),{Ending}=await load('/src/ending/reel.ts'),{wants,linked,patient}=await load('/src/ending/join.ts')
// The rewind before the film, by which the player's clock is ahead. This page has none.
const ahead=start-wants(start,0)
const {moment}=await load('/src/ending/world/moment.ts')
const {fibres}=await load('/src/ending/open/fibres.ts'),{last}=await load('/src/ending/landing/macro.ts'),{dots,size:paper}=await load('/src/ending/landing/page.ts')
const pause=(ms=0)=>new Promise(go=>setTimeout(go,ms))
const sent=[]
// A renderer that keeps count and draws nothing.
const renderer=()=>({domElement:{width:1,height:1},state:{bindTexture(){}},properties:{get:()=>({})},info:{programs:[]},capabilities:{getMaxAnisotropy:()=>8},
  initTexture(){},setRenderTarget(){},compile(){},render(){},getContext:()=>new Proxy({isContextLost:()=>false},{get:(o,k)=>o[k]??(()=>0)})})
const kit=([w,h]=[1280,720])=>{
  function* send(){
    let there=false;setTimeout(()=>{there=true})
    while(!there)yield 'wait'
    const t=new T.DataTexture(new Uint8Array(4),1,1);sent.push(t);return t
  }
  const a=air();a.size.value.set(w,h)
  return {renderer:renderer(),camera:new T.PerspectiveCamera(),air:a,lights:new Lights(),mirror:{picture:null,depth:null,from:new T.Matrix4(),wanted:false},send,texture:send}
}
const run=async(steps,most=1e9)=>{let n=0;while(n<most){const next=steps.next();if(next.done)return {n,done:true,value:next.value};if(next.value==='wait')await pause();else n++}return {n,done:false}}
// Everything that is held on the graphics card, until it is given back.
const watch=held=>x=>{if(x&&!x.held){x.held=true;held.add(x);x.addEventListener('dispose',()=>held.delete(x))}}
const keep=(held,group)=>{const add=watch(held);sent.forEach(add);group.traverse(o=>{if(!o.isMesh)return;add(o.geometry);add(o.material);for(const u of Object.values(o.material.uniforms??{}))for(const v of [u.value].flat())if(v?.isTexture&&!v.isRenderTargetTexture)add(v)})}

test('the stations of the credits stand one behind the other on the bars of the score',()=>{
  assert.equal(start,december)
  let end=0
  for(const [id,bars] of stations){
    assert.ok(Math.abs(at[id]-end)<1e-6,id);assert.ok(Math.abs(lasts[id]-bars*bar)<1e-9,id);end=at[id]+lasts[id]
  }
  assert.ok(Math.abs(end-credits)<1e-6&&Math.abs(landing+credits-duration)<1e-9&&Math.abs(start+duration-length)<1e-9)
})
test('the released film takes one small file of the ending, which fetches the rest late',()=>{
  const files=(dir,out=[])=>{
    for(const e of readdirSync(new URL(dir,root),{withFileTypes:true}))e.isDirectory()?dir+e.name!=='src/ending'&&files(dir+e.name+'/',out):/\.(ts|css)$/.test(e.name)&&out.push(dir+e.name)
    return out
  }
  const pages=readdirSync(root).filter(f=>f.endsWith('.html')&&f!=='ending.html'&&!f.startsWith('AATF-')),code=files('src/')
  assert.ok(pages.length&&code.length>100)
  for(const f of pages)assert.doesNotMatch(read(f),/src\/ending|public\/ending/,f)
  const taken=(f,where)=>[...read(f).matchAll(/^(?:import|export)(?! type)(?:[^'"=]*\bfrom)?\s*['"]([^'"]+)['"]/gm)].map(m=>m[1]).filter(p=>where.test(p))
  for(const f of code)assert.deepEqual(taken(f,/\/ending\//),/^src\/december\/(player|months)\.ts$/.test(f)?['../ending/join.ts']:[],f)
  for(const f of code)assert.doesNotMatch(read(f),/import\(\s*['"][^'"]*\/ending\//,f)
  assert.deepEqual(taken('src/ending/join.ts',/^\.\//),['./timing.ts'])
})
test('the first paper of the credits is the last paper of the landing',()=>{
  const macro=read('src/ending/landing/macro.ts')
  const same=s=>s.replace(/\/\/.*$/gm,'').replace(/\b(hash|noise)1\b/g,'$1').replace(/\s+/g,'')
  const mine=same(fibres),there=same(macro)
  for(const [from,to] of [['floathash','vec3fibre'],['floate=max','returnc*']]){
    const a=mine.indexOf(from),part=mine.slice(a,mine.indexOf(to,a));assert.ok(part.length>200)
    assert.ok(there.includes(part),'the two have changed apart: '+from)
  }
})

// ——— The opening ———
const shapes=[[1753,1315],[1920,1080],[603,1311],[1032,1376]]
const build=async size=>{
  const k=kit(size),s=make(k),update=s.update;await run(s.prepare())
  // As the player does it: last frame's small lights go out first.
  return Object.assign(s,{lamps:()=>k.lights.uniforms.lampInk.value.flatMap((c,i)=>c.lengthSq()?[c.toArray(),k.lights.uniforms.lampAt.value[i].toArray()]:[]),update(f){k.lights.clear();update.call(s,f)}})
}
const frame=(t,[w,h],low=false)=>({t,lasts:lasts.open,time:t,w,h,phone:w<h,low})
const plain=v=>v?.isTexture||v===null?null:v?.toArray?v.toArray():Array.isArray(v)||ArrayBuffer.isView(v)?[...v].map(plain):typeof v==='object'?null:v
function state(s,t,size){
  s.group.updateMatrixWorld(true);const all=[s.view(frame(t,size)),s.lamps()]
  const walk=o=>{if(!o.visible)return;if(o.material)all.push([o.matrixWorld.toArray(),Object.entries(o.material.uniforms??{}).filter(([k])=>!/^(now|size|lamp.*|panel.*)$/.test(k)).map(([k,u])=>[k,plain(u.value)])]);o.children.forEach(walk)}
  walk(s.group)
  return JSON.stringify(all,(_,v)=>typeof v==='number'?Math.round(v*1e5)/1e5+0:v)
}
test('open says who did what, in these words, and shows them in the pictures without motion',async()=>{
  const s=await build(shapes[0])
  assert.deepEqual(s.says.slice(1).map(([,text])=>text),['How this film was made.','The stories came from AI News Daily. One person directed. AI painted, coded and composed.',
    'No scene is generated video. Code draws each one while you watch.'])
  s.says.forEach(([t],i)=>assert.ok(t>=0&&t<lasts.open&&(!i||t>s.says[i-1][0])))
  s.stills.forEach(([from,shows],i)=>assert.ok(shows>=from&&shows<(s.stills[i+1]?.[0]??lasts.open)+.5))
  // Every still has its whole statement lit, and only that one.
  for(const size of [shapes[0],shapes[2]]){
    const one=await build(size)
    for(const [n,[,t]] of s.stills.entries()){
      one.update(frame(t,size));const lit=[]
      one.group.traverseVisible(o=>{const u=o.material?.uniforms;if(u?.ink1&&u.show.value*u.bright.value>.98)lit.push(o)})
      assert.equal(lit.length,(size[0]>size[1]?[1,5,3]:[3,5,4])[n],`${size} at ${t}`)
    }
    one.dispose()
  }
  s.dispose()
})
test('open: a jump shows the same picture as playing there, also after a turn',async()=>{
  for(const size of [shapes[1],shapes[2]]){
    const other=size===shapes[2]?shapes[1]:shapes[2],s=await build(size),played=new Map(),stops=[0,.6,1.9,2.4,4.8,7.2,8.3,9.4,10.9,12.15,13.3,14.6,15.9,17.2]
    for(let i=0,k=0;i<stops.length;k++)if(k/30>=stops[i]){s.update(frame(stops[i],size));played.set(stops[i],state(s,stops[i],size));i++}else s.update(frame(k/30,size))
    // The first turn has to fetch the other pictures. The film goes on meanwhile.
    for(let i=0;i<400;i++){s.update(frame(3,other));if(i%4===0)await pause()}
    for(const t of [...stops].reverse()){s.update(frame(16-t,other));s.update(frame(t,size));assert.equal(state(s,t,size),played.get(t),`${size} at ${t}`)}
    s.dispose()
  }
})
test('open begins on the very scale and place of the landing’s last picture',async()=>{
  for(const [w,h] of shapes){
    const s=await build([w,h]),f=frame(0,[w,h]);s.update(f);s.group.updateMatrixWorld(true)
    const v=s.view(f),c=new T.PerspectiveCamera(v.fov,w/h,.001,100);c.position.set(...v.position);c.lookAt(...v.target);c.updateMatrixWorld()
    const shape=JSON.parse(read('src/ending/open/shape.json'))[w<h?'tall':'wide'],{x,y,scale}=last(w,h)
    let page;s.group.traverse(o=>{if(o.isMesh&&o.renderOrder===3&&!o.matrixAutoUpdate)page=o});assert.ok(page)
    const seen=(px,py)=>{const p=new T.Vector3(px,py,0).applyMatrix4(page.matrixWorld).project(c);return [(p.x+1)*w/2,(1-p.y)*h/2]}
    assert.deepEqual([shape.dots,shape.size],[dots(w<h),paper(w<h)],'the landing’s page has changed: run bake.mjs and cut.py of art/ending/open again')
    const [dx,dy]=shape.dots[2],a=seen(dx,dy),b=seen(dx+10,dy),d=seen(dx,dy+10)
    assert.ok(Math.hypot(a[0]-x,a[1]-y)<.02,`${w}x${h}: dot at ${a}, landing at ${[x,y]}`)
    assert.ok(Math.abs(b[0]-a[0]-10*scale)<.02&&Math.abs(b[1]-a[1])<.02&&Math.abs(d[1]-a[1]-10*scale)<.02&&Math.abs(d[0]-a[0])<.02,`${w}x${h} is turned or of another size`)
    s.dispose()
  }
})
test('open gives everything back, also when somebody jumps on while it is being built',async()=>{
  const {n}=await run(make(kit()).prepare())
  for(let stop=1;stop<=n+1;stop+=stop>n-30?1:7){
    sent.length=0;const s=make(kit()),steps=s.prepare(),held=new Set()
    for(let i=0;i<stop;i++){const r=await run(steps,1);keep(held,s.group);if(r.done)break}
    if(stop>n)for(const size of [shapes[0],shapes[2]])for(let i=0;i<200;i++){s.update(frame(i/12,size));keep(held,s.group);if(i%4===0)await pause()}
    assert.ok(held.size);steps.return();s.dispose()
    assert.equal(held.size,0,`stopped after ${stop} of ${n} steps`)
  }
})
test('open and dawn stop a load for a turned screen when somebody jumps on in the middle of it',async()=>{
  const dawn=(await load('/src/ending/dawn/index.ts')).make
  globalThis.ImageData??=class{constructor(data,width,height){Object.assign(this,typeof data==='number'?{data:new Uint8ClampedArray(data*width*4),width:data,height:width}:{data,width,height})}}
  globalThis.DOMMatrix??=class{constructor(){return new Proxy(this,{get:(o,k)=>typeof k==='string'&&/^[a-f]$/.test(k)?0:()=>new DOMMatrix})}}
  for(const [name,make1] of [['open',make],['dawn',dawn]]){
    const k=Object.assign(kit(shapes[1]),{picture:async()=>new Image()});k.renderer.domElement={width:1920,height:1080};const s=make1(k);await run(s.prepare())
    // From now on no picture ever comes through.
    let held=0;k.send=k.texture=function*(){held++;try{for(;;)yield 'wait'}finally{held--}}
    s.update(frame(3,shapes[2]));assert.equal(held,1,name+' loads for the other shape')
    s.dispose();assert.equal(held,0,name+' leaves its load half done')
  }
})
test('open: the camera flows, no picture stands still between two that move',async()=>{
  for(const size of [shapes[0],shapes[2]]){
    const s=await build(size),way=[]
    for(let i=0;i<17*60;i++){const {position:p,target:q}=s.view(frame(i/60,size));way.push([...p,...q])}
    // How far it goes from one picture to the next, measured by how far away it looks.
    const far=way.slice(1).map((p,i)=>Math.hypot(...p.map((x,k)=>x-way[i][k]))/Math.hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5]))
    for(let i=1;i<far.length-1;i++)assert.ok(Math.abs(far[i]-(far[i-1]+far[i+1])/2)<.0015,`${size.join('x')}: jerks at ${(i/60).toFixed(2)}`)
    s.dispose()
  }
})
test('open: the paper lies on its desk while the painting comes apart, and the line hangs from there under all other glass',async()=>{
  for(const size of shapes){
    const s=await build(size),paper=[],sheets=[],ink=[],lines=[]
    s.group.traverse(o=>{const u=o.material?.uniforms;if(!u)return
      if(u.dot1)paper.push(o);else if(u.on&&o.layers.isEnabled(1))sheets.push(o.parent);else if(u.carried)lines.push(o);else if(u.drawn)ink.push(o)})
    assert.deepEqual([paper.length,sheets.length,ink.length,lines.length],[2,6,2,2])
    // The sheets in their order from the back: wall, desk, lamp and so on.
    const [,desk,...others]=sheets,place=o=>o.getWorldPosition(new T.Vector3()),vertex=(o,name,i)=>new T.Vector3().fromBufferAttribute(o.geometry.getAttribute(name),i)
    const start=(o,i)=>vertex(o,'position',i).add(vertex(o,'off',i).multiply(new T.Vector3(...o.material.uniforms.carried.value)))
    const page=paper[0].parent,line=lines[0],lead=ink[0],last=lead.geometry.getAttribute('position').count-1
    for(let t=3;t<lasts.open;t+=1/30){
      s.update(frame(t,size));s.group.updateMatrixWorld(true)
      if(t<=when.open)assert.ok([...page.position.toArray(),...line.material.uniforms.carried.value].every(v=>v===0),'something has moved at '+t)
      const a=page.position,b=desk.position,gap=a.z-b.z
      assert.ok(Math.abs(a.x-b.x)<1e-9&&gap>.0015&&gap<.0275,`${size} at ${t.toFixed(2)}: ${a.x-b.x} beside and ${gap} before the desk`)
      const from=vertex(lead,'position',last).applyMatrix4(lead.matrixWorld)
      assert.ok(from.distanceTo(start(line,0).applyMatrix4(line.matrixWorld))<1e-5,`${size}: torn at ${t.toFixed(2)}`)
    }
    // It has fallen to the floor before the next sheet, and then lies where it always lay.
    s.update(frame(when.opened+.1,size));const metres=line.geometry.getAttribute('info')
    for(const o of others)for(let i=2;i<metres.count;i+=2){
      const a=start(line,i-2),b=start(line,i),z=place(o).z
      if((a.z-z)*(b.z-z)<=0)assert.ok(Math.max(a.y,b.y)<.19,`${size}: ${a.y} high where it meets a sheet`)
    }
    for(let i=0;i<metres.count;i++)if(metres.getX(i)>=3.4)assert.equal(vertex(line,'off',i).length(),0)
    s.dispose()
  }
})
test('open leaves time to read: each statement stands whole for more than three seconds',async()=>{
  for(const size of [shapes[0],shapes[2]]){
    const s=await build(size),whole=[]
    for(let t=0;t<17.5;t+=.05){
      s.update(frame(t,size));const lit=[]
      s.group.traverseVisible(o=>{const u=o.material?.uniforms;if(u?.ink1&&u.show.value*u.bright.value>.9)lit.push(o)})
      whole.push(lit.length)
    }
    const of=n=>whole.filter(x=>x===n).length*.05,[title,told,live]=size[0]>size[1]?[1,5,3]:[3,5,4]
    // Each one is gone before the first letter of the next.
    const groups=new Map()
    for(let t=5.5;t<17.5;t+=.02){
      s.update(frame(t,size));const on=[];s.group.traverseVisible(o=>{const u=o.material?.uniforms;if(u?.ink1&&u.show.value>.001&&u.bright.value>.001)on.push(o)})
      for(const o of on){const g=groups.get(o)??{from:t};g.to=t;groups.set(o,g)}
    }
    const spans=[...groups.values()],starts=x=>spans.filter(g=>g.from>=x[0]&&g.from<x[1]),end=g=>Math.max(...g.map(o=>o.to)),begin=g=>Math.min(...g.map(o=>o.from))
    const [first,second]=[starts([7.8,11]),starts([11,16])];assert.equal(first.length,told);assert.equal(second.length,live)
    assert.ok(end(first)<begin(second),`${size}: the first statement goes at ${end(first)}, the second comes at ${begin(second)}`)
    assert.ok(of(told)>3.4,`first ${of(told)}`);assert.ok(of(live)>3.1||title===live,`second ${of(live)}`)
    s.dispose()
  }
})

// ——— What every station uses ———
test('open: the tip of the line lights the floor, and no pane mirrors it',async()=>{
  for(const size of shapes){
    const s=await build(size),glass=[];let seen=0
    s.group.traverse(o=>{if(o.material?.uniforms.painted)glass.push(o.material.uniforms)});assert.equal(glass.length,12)
    for(let t=when.edge;t<lasts.open;t+=1/30){
      s.update(frame(t,size));seen+=s.lamps().length/2
      for(const u of glass)assert.ok(u.lampInk.value.every(c=>!c.lengthSq()),'a red ball in the glass at '+t.toFixed(2))
    }
    assert.ok(seen>90,'its light is on the floor for '+seen+' pictures');s.dispose()
  }
})
test('open: the red light is there only while its tip is in the picture',()=>{
  const view={position:[0,1.6,4],target:[0,1.6,0],fov:40},at=(x,y,z)=>inside(view,16/9,new T.Vector3(x,y,z))
  assert.equal(at(0,1.6,0),1);assert.equal(at(4,1.6,0),0);assert.equal(at(0,-1,0),0);assert.equal(at(0,1.6,6),0)
  // It comes on and goes out softly at the edge.
  let old=at(-4,1.6,0),most=0;for(let x=-4;x<4;x+=.02){const k=at(x,1.6,0);most=Math.max(most,Math.abs(k-old));old=k}
  assert.ok(most<.05,'a step of '+most)
})
test('year: a running time is seen only above the name of its day, and whole when the day is over',()=>{
  const {above,chartOf,heightOf,share,seen,cue,smooth,sat,made,each,days,whole}=year
  for(const [w,h] of [[1280,720],[2560,1080],[1024,768],[768,1024],[390,844]]){
    const ratio=w/h,phone=w<h,c=chartOf(ratio),u=phone?Math.min(w/390,h/740):Math.min(w/1280,h/720),foot=phone?Math.min(21*u,c.column*w/1.5):Math.min(20*u,c.column*w/3)
    for(let i=0;i<days;i++){
      const x=c.first+i*c.step,old=i?Math.ceil(made.lengths[i-1]/each):0,all=Math.min(whole,Math.ceil(made.lengths[i]/each))
      const at=t=>{
        const here=smooth(cue.days[i]-.25,cue.days[i]+.1,t),full=heightOf(c,old)*here+(heightOf(c,all)-heightOf(c,old))*sat(share(i,t)*1.05)
        const time=seen(t,ratio,[x,full,c.z+.05])[1]*h-(phone?6:9)*u,name=seen(t,ratio,[x,c.foot*.5,c.z+.05])[1]*h-foot*.36
        return {show:above(time,name,u),room:name-time}
      }
      for(let t=cue.days[i]-.25;t<cue.made;t+=1/60){const {show,room}=at(t);if(show>0)assert.ok(room>=2*u,'day '+(i+1)+' at '+t)}
      assert.equal(at(cue.days[i]+cue.day).show,1,'day '+(i+1)+' on '+w+'x'+h)
    }
  }
})
test('year: no new window crosses the running time of the last tower',()=>{
  const {chartOf,heightOf,flight,later,whole,raised,seen,days}=year
  for(const [w,h] of [[1920,1080],[1376,970],[970,1322],[844,390],[390,844],[320,568],[390,664],[1680,720],[1024,768]]){
    const ratio=w/h,phone=w<h,c=chartOf(ratio),middle=c.first+(days-1)*c.step,u=phone?Math.min(w/390,h/740):Math.min(w/1280,h/720)
    const size=Math.min((phone?14:25)*u,c.column*w/3.1),half=size*1.5,wide=c.wide/c.columns
    for(let n=0;n<later-whole;n++)for(let way=0;way<1;way+=1/48){
      const t=flight.from+n*flight.step+way*flight.lasts,k=(1-way)**2.4,slot=whole+n,s=1+(flight.larger-1)*k,roll=flight.rolls*k
      const foot=seen(t,ratio,[middle,heightOf(c,whole)+(heightOf(c,later)-heightOf(c,whole))*raised(t),c.z+.05]),line=foot[1]*h-(phone?6:9)*u
      // The same as in days.ts, as high as chance can take it.
      for(const right of flight.right)for(const near of flight.near){
        const x=middle+((slot%c.columns)+.5)*wide-c.wide/2+right*k,y=c.foot+(Math.floor(slot/c.columns)+.5)*c.high+flight.above[1]*k**flight.sinks,z=c.z+.03+near*k
        if(seen(t,ratio,[x-wide*s/2,y,z])[0]*w>foot[0]*w+half)continue
        const top=seen(t,ratio,[x,y+(wide*Math.sin(roll)+c.high*Math.cos(roll))*s/2,z])[1]*h
        assert.ok(top>=line,'window '+n+' at '+t.toFixed(2)+' on '+w+'x'+h)
      }
    }
  }
})
test('year: no picture flies over the date',()=>{
  const {build,chartOf,seen,look,cue}=year,city=build(),mix=(a,b,k)=>a+(b-a)*k,eye=new T.PerspectiveCamera(),v=new T.Vector3()
  for(const [w,h] of [[390,844],[390,740],[768,1024],[1280,720],[1920,950],[2560,1080],[1024,768]]){
    const phone=w<h,ratio=w/h,c=chartOf(ratio),u=phone?Math.min(w/390,h/740):Math.min(w/1280,h/720),[top,side,high,deep]=phone?[.155,118,50,42]:[.175,170,72,56],cw=c.wide/c.columns;let low=0,all=0
    for(let t=cue.days[0];t<cue.made;t+=1/60){
      const {position,target,fov}=look(t,ratio);eye.position.set(...position);eye.lookAt(...target);eye.updateMatrixWorld()
      for(let i=0;i<city.count;i++){
        const open=t-city.when[4*i+1];if(open<=.1||open>=cue.flies)continue
        const x=open/cue.flies,way=x*x*(3-2*x),bow=Math.sin(way*Math.PI),past=1-.6*city.slot[4*i+3],n=city.slot[4*i+1]
        const to=[c.first+city.slot[4*i]*c.step+((n%c.columns)+.5)*cw-c.wide/2,c.foot+(Math.floor(n/c.columns)+.5)*c.high,c.z],at=to.map((v,k)=>mix(city.home[4*i+k],v,way))
        at[1]+=bow*(2.6+4.6*city.seed[4*i+1])*past;at[0]+=bow*(city.seed[4*i+2]-.5)*5*past
        // The same as in windows.ts
        v.set(...at).applyMatrix4(eye.matrixWorldInverse);const wide=Math.tan(fov*Math.PI/360),down=Math.min(1,bow*4)*(1-year.smooth(.5,.85,Math.abs(v.x)/Math.max(.01,-v.z)/wide))*.9*Math.log(1+Math.exp(Math.min(60,(v.y+v.z*c.under*wide)/.9)));at[1]-=down
        // Right in front of the camera they have no size.
        if(position[2]-at[2]<5)continue
        const [sx,sy]=seen(t,ratio,at);assert.ok(Math.abs(sx*w-w/2)>side*u||sy*h<top*h-high*u||sy*h>top*h+deep*u,'at '+t.toFixed(2)+' on '+w+'x'+h)
        all++;if(down>.6)low++
      }
    }
    // Only a few have to give way: the bow is what one is to see.
    assert.ok(low<all*(phone?.12:.04),low+' of '+all+' on '+w+'x'+h)
  }
})
test('the line keeps an even ribbon, so that its light has no teeth',()=>{
  const l=line(kit(),{seed:5,unrest:.6,press:m=>1+m/10,points:[[0,0,0],[1,.2,-2],[-1,0,-5],[2,.4,-9],[0,0,-14]]})
  const {info,position}=l.root.children[0].geometry.attributes
  assert.equal(info.itemSize,4)
  for(let i=2;i<info.count;i+=2){
    const step=info.getX(i)-info.getX(i-2);assert.ok(step>0)
    assert.ok(Math.abs(info.getW(i)-info.getW(i-2))<.11*step+1e-5,'width jumps at '+info.getX(i))
    assert.ok(Math.abs(info.getZ(i)-info.getZ(i-2))<2.5*step+.12,'pressure jumps at '+info.getX(i))
  }
  for(const m of [0,.3,l.length/2,l.length])assert.ok(Number.isFinite(l.at(m).x))
  assert.ok(l.at(0).distanceTo(new T.Vector3(position.getX(0),position.getY(0),position.getZ(0)))<1e-6)
  l.dispose()
})
test('a time stands with its date, and the date turns over at midnight',()=>{
  assert.equal(moment(17,19*60+29),'December 17, 7:29 PM');assert.equal(moment(19,43,true),'Dec 19, 12:43 AM');assert.equal(moment(18,12*60+51),'December 18, 12:51 PM')
  assert.equal(moment(18,1439.99),'December 18, 11:59 PM');assert.equal(moment(18,1440),'December 19, 12:00 AM');assert.equal(moment(31,1440),'January 1, 12:00 AM')
  // The clock of the hall can write every one of them.
  const glyphs=/glyphs='([^']+)'/.exec(read('src/ending/world/label.ts'))[1],most=Number(/most=(\d+)/.exec(read('src/ending/world/label.ts'))[1])
  for(let m=0;m<17*1440;m+=61)for(const c of moment(16,m))assert.ok(glyphs.includes(c),c)
  assert.ok(moment(18,22*60+22).length<=most)
})
test('handwriting comes out the same in small steps as at once',async()=>{
  const o={width:9},all=script('Make the paws softer, please',o),r=await run(scripting('Make the paws softer, please',o))
  assert.ok(r.n>4);assert.deepEqual([r.value.whenW,r.value.whenH,r.value.wide,r.value.tall],[all.whenW,all.whenH,all.wide,all.tall]);assert.deepEqual(r.value.when,all.when)
  for(let u=0;u<=1;u+=.05)assert.deepEqual(r.value.at(u),all.at(u))
})
test('a picture goes to the graphics card row by row, once, and a stopped one comes back',async()=>{
  const put=[],r={...renderer(),getContext:()=>new Proxy({texSubImage2D:(...a)=>put.push([a[3],a[5]])},{get:(o,k)=>o[k]??(()=>0)})},image={width:1000,height:1111}
  cuts.length=0
  assert.ok((await run(send(r,image))).value.isTexture)
  const rows=new Uint8Array(1111);for(const [y,h] of put)for(let i=y;i<y+h;i++)rows[i]++
  assert.ok(rows.every(n=>n===1));assert.ok(put.every(([,h])=>h*1000<=210_000));assert.ok(cuts.every(c=>!c.open))
  for(let stop=1;stop<5;stop++){
    cuts.length=0;const steps=send(r,image);let gone=false,made;const init=r.initTexture;r.initTexture=t=>{made=t;t.addEventListener('dispose',()=>{gone=true})}
    await run(steps,stop);steps.next();steps.return();await pause(2);r.initTexture=init
    assert.ok(made&&gone&&cuts.every(c=>!c.open),'stopped after '+stop)
  }
})
test('no light in the hall jumps when a seventh pane comes nearer',()=>{
  const lights=new Lights(),scene=new T.Scene(),picture=new T.Texture(),panes=[...Array(9)].map((_,i)=>{
    const object=new T.Object3D();object.position.set(i%2?2:-2,1.5,-i*3);scene.add(object);const p={object,w:3.2,h:1.8,power:1,picture};lights.add(p);return p})
  const power=lights.material.uniforms.power,r=renderer()
  let before
  for(let z=4;z>-24;z-=.02){
    const drawn=[];r.render=()=>drawn.push(power.value)
    scene.updateMatrixWorld();lights.expose(r,new T.Vector3(0,1.5,z))
    const given=panes.map(p=>lights.places.has(p)?drawn[lights.places.get(p)*2]:0)
    if(before)given.forEach((v,i)=>assert.ok(Math.abs(v-before[i])<.06,`pane ${i} jumps from ${before[i]} to ${v} at ${z}`))
    before=given
  }
})

// ——— The player ———
const player=o=>Object.assign(Object.create(Credits.prototype),{canvas:{dataset:{},width:1280,height:720},renderer:renderer(),host:{arrived(){}},scene:new T.Scene(),probe:new T.PerspectiveCamera(),
  lens:{stage:null,light(){this.lit=true}},links:new Map(),kit:kit(),lost:false,master:false,set:true,light:false,pace:{scale:1,late:()=>true},
  places:stations.map(([id])=>({id,matrix:new T.Matrix4(),ready:false})),drawn:[],resize(){this.sized=(this.sized??0)+1},draw(...a){this.drawn.push(a)}},o)
const fake=(log,o={})=>()=>({group:new T.Group().add(new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial())),*prepare(){for(let i=0;i<5;i++){log.held=(log.held??0)+1;yield i%2?'wait':'work'}},
  view:()=>({position:[0,1,2],target:[0,1,0],fov:40}),update(){},dispose(){log.held=0;log.gone=(log.gone??0)+1},...o})
const quietly=async f=>{const said=console.error,all=[];console.error=(...a)=>all.push(a.join(' '));try{await f()}finally{console.error=said}return all}
test('a station that somebody jumps away from is given back at every step',async()=>{
  for(let stop=1;stop<12;stop++){
    const c=player(),p=c.places[2],log={};p.steps=c.build(p,fake(log));const {done}=await run(p.steps,stop)
    c.drop(p);assert.equal(log.held,0,'after '+stop);assert.equal(log.gone,1);assert.ok(!p.ready&&!p.steps&&!p.station&&!c.scene.children.length)
    if(done)return
  }
  assert.fail('it was never ready')
})
test('a broken station leaves a stand-in in its place and the film goes on',async()=>{
  const c=player(),p=c.places[2],log={},said=await quietly(async()=>{p.steps=c.build(p,fake(log,{*prepare(){yield 'work';throw Error('broken')}}));await run(p.steps)})
  assert.ok(p.ready&&p.station);assert.equal(log.gone,1);assert.equal(said.length,1);assert.match(said[0],RegExp(p.id+' could not be built'))
})
test('a scene that can’t be built shows and says no word of the code, and the film goes on into the next one',async()=>{
  const made=document.createElement,written=[],said=[]
  // Whatever is written on any canvas meanwhile.
  document.createElement=(...a)=>{
    const c=made(...a),get=c.getContext
    c.getContext=(...b)=>{const pen=get.apply(c,b);return pen&&new Proxy(pen,{get:(o,k)=>k==='fillText'||k==='strokeText'?t=>written.push(t):o[k],set:(o,k,v)=>{o[k]=v;return true}})}
    return c
  }
  try{
    for(const [i,[id]] of stations.entries()){
      const c=player({host:{arrived(){},says:(from,lines)=>said.push(...lines)}}),build=c.build,t=at[id]+2,next=stations[i+1]?.[0]
      c.build=function(p){return build.call(this,p,fake({},{says:[],...p.id===id&&{*prepare(){yield 'work';throw Error('broken')}}}))}
      const wrong=await quietly(()=>c.ready(t)),place=c.places[i]
      assert.equal(wrong.filter(w=>w.includes(id+' could not be built')).length,1);assert.ok(c.whole(t)&&place.station.group.children.length,id)
      assert.deepEqual([written,said],[[],[]],id)
      if(!next)continue
      await quietly(()=>c.ready(at[next]+2));assert.ok(c.whole(at[next]+2)&&c.places[i+1].station,next)
    }
  }finally{document.createElement=made}
})
test('each station is prepared before it is seen, goes afterwards, and the last one stays',()=>{
  const c=player(),wanted=t=>c.wanted(t).map(p=>p.id)
  for(const [id] of stations)for(let t=Math.max(0,at[id]-8);t<at[id]+lasts[id];t+=.5)assert.ok(wanted(t).includes(id),id+' at '+t)
  for(let t=0;t<credits;t+=.5)assert.ok(wanted(t).length<=3,'too many at '+t)
  assert.deepEqual(wanted(credits+600),['dawn'])
})
test('waiting for a picture ends when the graphics card is lost',async()=>{
  await player({lost:true}).ready(20)
  const c=player({guest:{}});assert.equal(c.step(20),undefined);await c.ready(20)
})
test('a jump builds what is seen first, by itself, and says when it is there',async()=>{
  const c=player({set:false}),log={},build=c.build;c.opening=(function*(){yield 'wait';yield 'work';c.set=true})()
  c.build=function(p){return build.call(this,p,fake(log))}
  assert.equal(c.wanted(at.names+5)[0].id,'names');assert.ok(!c.whole(at.names+5))
  const said=[],film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:start+landing+at.names+5,screen:{dispatchEvent:e=>said.push(e.type)},page:{},stage:{}})
  await film.hurry();assert.deepEqual(said,['backdropready']);assert.ok(film.there()&&c.places.find(p=>p.id==='names').ready)
  // Past the end the last picture is asked for again and again.
  c.frameAt=()=>{};film.last=start+duration+5;assert.equal(film.linger(1),false);await film.hurry()
  for(let i=0;i<200&&film.hurrying;i++)await pause(1)
  assert.equal(film.linger(2),true)
  // One that can't be built holds nobody up, and the next one is built all the same.
  const lost=player();lost.build=function*(){yield 'work'};film.credits=lost;film.last=start+landing+20;assert.ok(!film.there());await film.hurry();assert.ok(film.there()&&!film.stands(start+landing+at.names+5))
})
test('whoever jumps to the end sees the dark hall once until the morning is there',{timeout:20000},async t=>{
  const c=player({set:false}),build=c.build;c.build=function(p){return build.call(this,p,fake({}))}
  let built=false;c.opening=(function*(){while(!built)yield 'wait';c.set=true})();t.after(()=>{c.lost=true})
  const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:start+duration,screen:{dispatchEvent(){}},page:{},stage:{hidden:true}}),drawn=[]
  c.frameAt=t=>drawn.push(t)
  // The hall itself is still being built: the picture from before stays.
  assert.equal(film.linger(0),false);assert.ok(!drawn.length&&film.stage.hidden)
  // After a loss its canvas is there already, and gets a picture as often as anybody looks.
  film.stage.hidden=false;film.linger(0);film.linger(0);assert.equal(drawn.length,2);film.stage.hidden=true;drawn.length=0
  built=true;while(!c.set)await pause(1)
  for(let i=0;i<4;i++)assert.equal(film.linger(0),false)
  // Every picture more would take the time that the morning is built in.
  assert.deepEqual(drawn,[duration-landing]);assert.ok(film.page.hidden&&!film.stage.hidden)
  // Back, and to the end again: another picture has been there since.
  film.frameAt(start+landing+at.names+5);film.last=start+duration;drawn.length=0;film.linger(0);film.linger(0);assert.equal(drawn.length,1)
  for(let i=0;i<400&&!film.there();i++)await pause(1)
  drawn.length=0;for(const s of [0,.1,.2])assert.equal(film.linger(s),true)
  assert.deepEqual(drawn,[0,.1,.2].map(s=>duration-landing+s))
})
test('jumping back while the first place is still on its way leaves only the second one',{timeout:20000},async t=>{
  // The player's clock counts in hundredths.
  for(const quick of [[at.names+8,at.films+6],[at.films+6,at.snow+2],[at.dawn+7,at.names+8,at.films+6,at.snow+2]]){
    const c=player(),build=c.build,built=[],waits=[];c.build=function(p){built.push(p.id);return build.call(this,p,fake({}))};t.after(()=>{c.lost=true})
    const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:0,screen:{dispatchEvent(){}},page:{},stage:{}})
    let rail=0
    for(const t of quick){
      rail=Math.round((ahead+start+landing+t)*100)/100
      const from=start+landing+at[stations.findLast(([id])=>at[id]<=t)[0]]
      waits.push(film.arrive(()=>wants(rail,from)));await pause(6)
    }
    await waits.at(-1);built.length=0
    const here=rail-ahead;assert.ok(film.stands(here))
    for(let i=0;i<40;i++){await pause(2);assert.ok(film.stands(here),'cleared away again after '+quick)}
    assert.deepEqual(built,[]);await Promise.all(waits)
  }
})
test('a link builds the place it leads to, and not the station before it',{timeout:20000},async t=>{
  for(const [id,s] of [['films',5.65],['names',8],['dawn',10]]){
    const c=player(),build=c.build,built=[];c.build=function(p){built.push(p.id);return build.call(this,p,fake({}))};t.after(()=>{c.lost=true})
    const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:0,screen:{dispatchEvent(){}},page:{},stage:{}})
    // The player asks for the part before the place as well, and its clock still says 0.
    const here=start+landing+at[id]+s,ids=stations.map(([id])=>id),i=ids.indexOf(id)
    await Promise.all([ids[i-1],id].map(p=>start+landing+at[p]).map(from=>film.arrive(()=>wants(linked('#t='+(ahead+here).toFixed(2)),from,true))))
    assert.ok(film.stands(here));assert.ok(!built.includes(ids[i-1]),'built for nobody: '+built)
  }
  // Without a place in the link each part waits for its own start.
  for(const hash of ['','#t=','#town'])assert.equal(linked(hash),0)
  assert.equal(linked('#t=2104.1'),2104.1)
})
test('a link still opens when the graphics process is lost before the credits have a canvas',async()=>{
  // As Chrome does it: the canvas is refused at once, and the next who asks gets one.
  let asked=0;const once=async()=>{if(!asked++)throw Error('The credits need WebGL 2');return 'stands'}
  assert.equal(await patient(once,()=>true,1,400),'stands');assert.equal(asked,2)
  // Or there are none for a while. Nobody asks for the credits in that time.
  let there=false;asked=0;const waits=patient(once,()=>there,1,400);await pause(20);assert.equal(asked,1)
  there=true;assert.equal(await waits,'stands');assert.equal(asked,2)
  // What fails again is told, and so are graphics that stay away.
  asked=0;const never=async()=>{asked++;throw Error('The credits need WebGL 2')}
  await assert.rejects(patient(never,()=>true,1,400),/WebGL 2/);assert.equal(asked,2)
  asked=0;await assert.rejects(patient(never,()=>false,1,3),/WebGL 2/);assert.equal(asked,1)
  // The refused canvas doesn't stay in the page.
  const before=globalThis.document,page=new Set();globalThis.document={createElement:()=>{const c={setAttribute(){},getContext:()=>null,addEventListener(){},remove(){page.delete(c)}};return c}}
  try{
    const put=c=>page.add(c),film=Object.assign(Object.create(Ending.prototype),{screen:{after:put},page:{after:put}})
    for(let i=0;i<3;i++)assert.throws(()=>film.reel,/WebGL 2/)
    assert.equal(page.size,0,'an empty canvas stays behind');assert.equal(film.stage,undefined)
  }finally{globalThis.document=before}
})
test('a jump to the very start of the film ends every wait in the ending',{timeout:20000},async t=>{
  // A place takes longer to build than two who wait for different ones leave each other.
  const c=player(),build=c.build,built=[];c.build=function(p){built.push(p.id);return build.call(this,p,fake({},{*prepare(){for(let i=0;i<30;i++)yield 'wait'}}))};t.after(()=>{c.lost=true})
  const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:0,screen:{dispatchEvent(){}},page:{},stage:{}})
  let rail=0,waits=0
  for(const id of ['names','films']){
    const from=start+landing+at[id];rail=ahead+from+3;waits++
    film.arrive(()=>wants(rail,from)).then(()=>waits--)
  }
  assert.equal(waits,2);rail=0;for(let i=0;i<200&&waits;i++)await pause(2)
  assert.equal(waits,0,'somebody still waits');built.length=0;await pause(40);assert.deepEqual(built,[],'and builds on')
})
test('back from Look around the morning is built again, and a jump meanwhile has the hall to itself',{timeout:20000},async t=>{
  const end=start+duration
  for(const jump of [false,true]){
    const c=player(),build=c.build,built=[];c.build=function(p,make){built.push(p.id);return build.call(this,p,make??fake({}))};t.after(()=>{c.lost=true})
    const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:end,screen:{dispatchEvent(){}},page:{},stage:{}})
    const v=await film.visit(fake({})),back=v.leave()
    if(!jump){await back;assert.ok(film.stands(end)&&c.places.at(-1).ready);assert.deepEqual(built,['visit','dawn']);continue}
    const from=start+landing+at.names,here=from+5;await pause(6);await film.arrive(()=>here);built.length=0
    for(let i=0;i<40;i++){await pause(2);assert.ok(film.stands(here),'the way back cleared it away')}
    assert.deepEqual(built,[]);await back
  }
})
test('the morning comes back when Look around is left before it opens, and when it can’t open',{timeout:20000},async t=>{
  // Without motion nobody asks for another picture by himself.
  const c=player(),build=c.build;c.build=function(p,make){return build.call(this,p,make??fake({}))};t.after(()=>{c.lost=true})
  const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:start+duration,screen:{dispatchEvent(){}},page:{},stage:{}})
  const back=async()=>{for(let i=0;i<300&&!c.places.at(-1).ready;i++)await pause(1);assert.ok(c.places.at(-1).ready&&film.there(),'the hall stays dark')}
  const left=film.visit(fake({}));film.linger(0);await assert.rejects(left,{name:'AbortError'});await back()
  // Whoever asked still hears that it failed.
  const said=await quietly(()=>assert.rejects(film.visit(()=>{throw Error('no')}),/could not be built/));assert.equal(said.length,1);await back()
  // Somebody who has jumped on in the meantime is left alone.
  const away=film.visit(fake({})),here=start+landing+at.names+5;film.frameAt(here);await assert.rejects(away,{name:'AbortError'});assert.equal(film.last,here)
})
test('Look around left early and opened again belongs to the second visit alone',{timeout:20000},async t=>{
  const end=start+duration
  for(const open of [false,true]){
    const c=player(),build=c.build;c.build=function(p,make){return build.call(this,p,make??fake({}))};t.after(()=>{c.lost=true})
    const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:end,screen:{dispatchEvent(){}},page:{},stage:{}}),log={}
    // Left before it was open, or as somebody opens the next one.
    const one=film.visit(fake({})),first=open?await one:undefined
    if(!open)film.linger(0)
    const second=film.visit(fake(log));second.catch(()=>{})
    if(open)await first.leave();else await assert.rejects(one,{name:'AbortError'})
    const v=await second;assert.ok(c.guest&&!log.gone,'the first visit has ended the second one')
    // The page may ask for the same frame again, and the way back is still the second one's.
    film.frameAt(end);assert.ok(c.guest);await v.leave();assert.ok(!c.guest&&log.gone===1&&c.places.at(-1).ready&&film.there(),'the hall stays dark')
  }
})
test('a part of the ending waits for the player’s clock, and no longer once it is before that part',()=>{
  for(const from of [start,...stations.map(([id])=>start+landing+at[id])]){
    // Exactly there, as the rail says it, and as a link might.
    const there=ahead+from
    for(const now of [there,Math.round(there*100)/100,Math.floor(there*100)/100,Number(there.toFixed(1))])assert.ok(Math.abs(wants(now,from)-from)<.011,from+' at '+now)
    assert.ok(Math.abs(wants(there+5,from)-from-5)<1e-6)
    assert.equal(wants(there-1,from),undefined);assert.equal(wants(40,from),undefined)
    // While the page opens its clock says 0. Afterwards 0 is a place like any other.
    assert.equal(wants(0,from,true),from);assert.equal(wants(0,from),undefined)
  }
})
test('a tablet turned while the film stands still gets the other art, and the page is told',async()=>{
  const c=player(),log={},said=[],build=c.build;let shape='',work=0
  const turn=(w,h)=>{const now=w<h?'tall':'wide';if(shape===now)return;work++;if(work%3===0)shape=now;return work%2?'wait':'work'}
  c.build=function(p){return build.call(this,p,fake(log,{turn}))}
  // The last station of all: after it nothing else is left to do.
  const film=Object.assign(Object.create(Ending.prototype),{credits:c,hurrying:false,lands:landing,broken:new Set(),last:start+landing+at.dawn+8,screen:{dispatchEvent:e=>said.push(e.type)},page:{},stage:{}})
  await film.hurry();assert.deepEqual(said,['backdropready']);assert.ok(film.there());assert.equal(shape,'wide')
  c.canvas={dataset:{},width:720,height:1280};assert.ok(!film.there());await film.hurry()
  assert.equal(said.length,2);assert.ok(film.there());assert.equal(shape,'tall')
})
test('a visit has the hall to itself until the film goes on',async()=>{
  const c=player(),log={},old={};c.places[8].steps=c.build(c.places[8],fake(old));await run(c.places[8].steps)
  let steps=0;const v=await c.visit(fake(log),()=>steps++);assert.ok(steps>5);assert.equal(old.gone,1)
  v.draw(3);assert.deepEqual(c.drawn.pop(),[3,false]);assert.equal(c.frame(c.guest,3,false).lasts,Infinity)
  c.frameAt(100);assert.equal(log.gone,1);assert.equal(c.guest,undefined);c.drawn.length=0;v.draw(4);v.leave();assert.equal(c.drawn.length,0)
  // The film may also go on while the visit is still being built.
  const again=c.visit(fake(log),()=>{if(c.guest)c.frameAt(101)});await assert.rejects(again,{name:'AbortError'})
  assert.equal(log.held,0)
  const said=await quietly(()=>assert.rejects(c.visit(()=>{throw Error('no')})));assert.equal(said.length,1);assert.equal(c.guest,undefined)
})
test('a slow machine first loses the finest of floor and air, and only then sharpness',()=>{
  const c=player();c.keepUp(1);assert.ok(c.light&&c.lens.lit&&c.sized===1&&c.pace.scale===1)
  c.pace.scale=.72;c.keepUp(2);assert.ok(c.sized===2&&c.pace.scale===.72)
  const made=player({master:true});made.keepUp(1);assert.ok(!made.light&&!made.sized)
})
test('without motion each station stands still on its own pictures',()=>{
  const c=player();c.places[0].station={stills:[[0,7.4],[8.4,11.4],[12.3,13.9]]}
  for(const [t,shows] of [[0,7.4],[8.3,7.4],[8.4,11.4],[12.2,11.4],[15,13.9]])assert.equal(c.still(t),shows)
  // One that names none shows two moments of its own.
  for(const t of [at.pool,at.pool+lasts.pool-1])assert.ok(c.still(t)>at.pool&&c.still(t)<at.pool+lasts.pool)
})
