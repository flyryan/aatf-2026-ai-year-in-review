import test from 'node:test'
import assert from 'node:assert/strict'

// The second half of the film, as in steady-light.mjs: light and shade never come or go from one
// picture to the next. This context notes every fill and stroke, how strongly it's drawn, and
// for a straight gradient the two points it runs between.
let marks=[]
const pen=(width=1920,height=1080)=>{
  let alpha=1;const kept=[],gradient=(...line)=>({line,stops:[],addColorStop(_,color){this.stops.push(color)}})
  const note=(ink,path)=>marks.push({color:ink?.stops?.[0]??ink,line:ink?.line,alpha,path,soft:!!ink?.stops})
  const own={canvas:{width,height},save(){kept.push(alpha)},restore(){alpha=kept.pop()??1},
    createLinearGradient:gradient,createRadialGradient:gradient,
    fill(path){note(own.fillStyle,path)},fillRect(){note(own.fillStyle)},stroke(path){note(own.strokeStyle,path)},
    get globalAlpha(){return alpha},set globalAlpha(v){alpha=v}}
  return new Proxy(own,{get:(o,k)=>k in o?o[k]:k==='drawImage'?(picture,...box)=>marks.push({picture,alpha,box}):()=>({width:1}),set:(o,k,v)=>{o[k]=v;return true}})
}
globalThis.document={createElement(){const el={width:1,height:1},c=pen();el.getContext=()=>c;return el},querySelector:()=>null,fonts:{load:async()=>[]}}
globalThis.Path2D=class{constructor(d){this.curves=0;this.d=d;return new Proxy(this,{get:(o,k)=>k==='curves'||k==='d'?o[k]:k==='quadraticCurveTo'?()=>{o.curves++}:()=>{}})}}
const any=new Proxy({},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:{width:1000,height:1000,naturalWidth:1000,naturalHeight:1000}})
const drawn=make=>{marks=[];make();return marks}
const {stage}=await import('../src/december/stage.ts')
const set=(t,w=1920,h=1080)=>stage(pen(w,h),w,h,t,any,false)
// How strongly one colour is drawn at every picture of a stretch: it may never change by more than `most` at once.
function steady(color,from,to,most,draw){
  let was,peak=0
  for(let t=from;t<to;t+=1/60){
    const now=drawn(()=>draw(t)).filter(m=>m.color===color).reduce((n,m)=>n+m.alpha,0)
    if(was!==undefined)assert.ok(Math.abs(now-was)<=most,color+' at '+t.toFixed(3)+': '+was.toFixed(3)+' > '+now.toFixed(3))
    was=now;peak=Math.max(peak,now)
  }
  return peak
}

test('the open drawer and the lifted file bring their shade with them',async()=>{
  const {disclosure}=await import('../src/september/registry.ts')
  for(const color of ['#170f18ed','#151220c9'])
    assert.equal(steady(color,160,169.3,.35,t=>disclosure(pen(),1920,1080,t,any,false)),1)
})
test('the lines of a checked file go out in steps',async()=>{
  const {verification}=await import('../src/september/verification.ts')
  let seen=0
  for(let t=50.5;t<52;t+=1/60){
    const steps=drawn(()=>verification(pen(),t,960,540,400,0,0)).filter(m=>m.color==='#fffada'&&m.path)
    assert.deepEqual(steps.map(m=>+m.alpha.toFixed(3)),[.448,.336,.224,.112])
    seen=Math.max(seen,...steps.map(m=>m.path.curves))
  }
  assert.ok(seen>20)
})
test('the light on the solar panels comes from beyond one wing and leaves beyond the other',async()=>{
  const {craft}=await import('../src/october/sky/craft.ts')
  const tips=[[150,151],[211,59],[215,184],[276,92]],ends=[[750,457],[810,351],[839,501],[899,395]]
  const place=([x,y],[a,b,c,d])=>((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)
  const all=[]
  for(let t=3.76;t<4.69;t+=1/60){const g=drawn(()=>craft(pen(),{x:0,y:0,scale:1,angle:0},t,any.x)).find(m=>m.color==='#f7ffff00');if(g)all.push(g.line)}
  assert.ok(all.length>50)
  for(const p of tips)assert.ok(place(p,all[0])>=.99,p+' '+place(p,all[0]))
  for(const p of ends)assert.ok(place(p,all.at(-1))<=.01,p+' '+place(p,all.at(-1)))
})
test('the glow on the wall of the bell jar passes from side to side',async()=>{
  const {firefly}=await import('../src/october/firefly.ts')
  // Of both walls together it never gets weaker, and of neither does it jump.
  const sides=t=>drawn(()=>firefly(pen(),1920,1080,t,any,false)).filter(m=>m.color==='#fff6a27e').map(m=>m.alpha)
  let was,one=0
  for(let t=0;t<11;t+=1/60){
    const now=sides(t);assert.ok(now.length>=1&&now.length<=2)
    if(now.length===2)one++
    const lead=now.length===2?now[0]/(now[0]+now[1]):undefined
    if(was!==undefined&&lead!==undefined)assert.ok(Math.abs(lead-was)<.2,t.toFixed(2)+': '+was+' > '+lead)
    was=lead
  }
  assert.ok(one>10)
})
test('the shadow of the Earth comes softly over the edge of the Moon',async()=>{
  const {moon}=await import('../src/october/moon.ts')
  assert.equal(steady('#060e1c',76,81,.12,t=>moon(pen(),any,t)),1)
})
test('the pins of the forecast come and go gently',async()=>{
  const {gulf}=await import('../src/october/sky/weather.ts')
  for(const [color,from,to] of [['#71fff8',35.5,38.4],['#ffe5a1',35.5,38.4],['#fff9eb',38,42]]){
    let was=0,peak=0
    for(let t=from;t<to;t+=1/60){
      const now=drawn(()=>gulf(pen(),1920,1080,t,any,false)).find(m=>m.soft&&m.color===color)?.alpha??0
      assert.ok(Math.abs(now-was)<.35,color+' at '+t.toFixed(2)+': '+was+' > '+now);was=now;peak=Math.max(peak,now)
    }
    assert.equal(was,0);assert.equal(peak,1)
  }
})
// A lamp is a small picture. Tell the ones of a scene apart by their size.
const lamps=(draw,wide,high)=>drawn(draw).filter(m=>m.box?.length===8&&wide(m.box[6])&&high(m.box[7])).map(m=>m.alpha)
function gentle(from,to,most,strength){
  let was,peak=0
  for(let t=from;t<to;t+=1/60){
    const now=strength(t)
    if(was!==undefined)assert.ok(Math.abs(now-was)<=most,t.toFixed(3)+': '+was+' > '+now)
    was=now;peak=Math.max(peak,now)
  }
  return peak
}
test('the clock pulses on the chip fade in and out at the ends of their line',async()=>{
  const {silicon}=await import('../src/november/crossing/silicon.ts')
  const sum=t=>lamps(()=>silicon(pen(),1920,1080,t,any,false),v=>v>=54&&v<=117,v=>v>=54&&v<=117).reduce((a,b)=>a+b,0)
  assert.ok(gentle(96,99.3,.45,sum)>=1)
})
test('the light at the end of a growing bar comes and goes',async()=>{
  const {desktop}=await import('../src/december/desktop.ts')
  assert.ok(gentle(0,3,.45,t=>lamps(()=>desktop(set(t)),v=>v===84,v=>v===94).reduce((a,b)=>a+b,0))>.9)
})
test('the drawer of the robot brings its shade along',async()=>{
  const {robot}=await import('../src/december/robot.ts')
  assert.ok(steady('#120d17',.5,6,.4,t=>robot(set(t)))>2)
})
test('the ticks of the hearing are drawn, not stamped',async()=>{
  const {papers}=await import('../src/december/ledger.ts')
  steady('#458675',8.5,11,.35,t=>papers(set(t)))
})
test('the paper of the plane gets darker as it is folded',async()=>{
  const {wedding}=await import('../src/december/invitation.ts')
  // Up to the moment when the backs come into view, and again at the last crease.
  assert.ok(steady('#230c1729',4.8,5.2,1.6,t=>wedding(set(t)))>3)
  steady('#230c1729',6.7,7.6,1.6,t=>wedding(set(t)))
})
test('the shine crosses the whole ticket',async()=>{
  const {voyager}=await import('../src/december/voyager.ts')
  const places=[]
  for(let t=1.5;t<2.9;t+=1/60)for(const m of drawn(()=>voyager(set(t))))if(m.color==='#fff2bf5a')places.push(+/^M(-?[\d.]+)/.exec(m.path.d)[1])
  assert.ok(places.length>70)
  assert.ok(places[0]+90<=-303&&places.at(-1)-139>=300,places[0]+' … '+places.at(-1))
})
test('the shades of the music room come over the first units past its edges',async()=>{
  const {room}=await import('../src/february/music.ts'),im={width:1000,height:562}
  for(const [color,frame] of [['#0b182bcb',k=>[-k,500]],['#27171600',k=>[0,540+k]]]){
    let was=0
    for(let k=0;k<160;k+=.5){
      const now=drawn(()=>room(pen(),im,0,...frame(k),true)).find(m=>m.color===color)?.alpha??0
      assert.ok(Math.abs(now-was)<.1,color+' at '+k+': '+was+' > '+now);was=now
    }
    assert.equal(was,1)
    // February's own camera rests just past the edge, in full shade.
    assert.equal(drawn(()=>room(pen(),im,0,...frame(color[1]==='0'?81:23))).find(m=>m.color===color).alpha,1)
  }
})
test('December asks for the soft shades',async()=>{
  const {readFileSync}=await import('node:fs')
  assert.match(readFileSync(new URL('../src/december/music.ts',import.meta.url),'utf8'),/room\(c,source\(a\.stage\),left,top,top\+h\/scale,true\)/)
})
test('the wall of the tavern stays beside the table while any of it is in the picture',async()=>{
  const {Tavern}=await import('../src/riemann/tavern.ts')
  const snug={},art=new Proxy({snug},{get:(o,k)=>k==='snug'?o.snug:any})
  const tavern=new Tavern()
  // Once as the backing of the whole picture, once in its place beside the table.
  for(const [w,h] of [[1920,1080],[1376,970]])for(let t=9;t<12.4;t+=1/60)
    assert.equal(drawn(()=>tavern.draw(pen(w,h),{w,h,portrait:false},t,art)).filter(m=>m.picture===snug).length,2,w+' at '+t.toFixed(3))
})
test('the night over the dome comes and goes gently, sideways on a tablet',async()=>{
  const {reservoir}=await import('../src/september/reservoir.ts')
  const world={pool:()=>({}),flow:()=>({})},glow=new Proxy({},{get:()=>()=>({})})
  // The room begins at 33.31, after a picture without this shade.
  let was=0,most=0,least=1
  for(let t=33.31;t<42;t+=1/60){
    const now=drawn(()=>reservoir(pen(1376,970),1376,970,t,any,world,glow)).filter(m=>m.color==='#071925'&&m.soft).reduce((n,m)=>n+m.alpha,0)
    assert.ok(Math.abs(now-was)<.12,t.toFixed(3)+': '+was+' > '+now)
    was=now;most=Math.max(most,now);least=Math.min(least,now)
  }
  assert.ok(most===1&&least===0)
})
test('the file for the Council comes softly where all of its way is in the picture',async()=>{
  const {hearings}=await import('../src/september/records.ts')
  assert.ok(steady('#f1d4a1',152.6,154,.5,t=>hearings(pen(390,844),390,844,t,any))===2)
})
test('the room over the water ends as the painting that takes over from it',async()=>{
  const {CanvasAtrium}=await import('../src/september/canvas-atrium.ts')
  const {ascent,settled}=await import('../src/september/ascent.ts'),{chamber}=await import('../src/september/chamber.ts')
  const was=globalThis.document;let last
  // A painting whose red tells the column and whose green tells the row.
  const context=canvas=>({canvas,drawImage(){},createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(4*w*h)}),putImageData(q){last=q},
    getImageData(_x,_y,w,h){const data=new Uint8ClampedArray(4*w*h);for(let i=0;i<w*h;i++){data[4*i]=(i%w)*255/w;data[4*i+1]=Math.floor(i/w)*255/h}return {data}}})
  globalThis.document={createElement:()=>{const canvas={width:1,height:1};const c=context(canvas);canvas.getContext=()=>c;return canvas}}
  try{
    for(const [w,h] of [[1920,1080],[1376,970],[970,1322]]){
      const room=new CanvasAtrium({}),c=context({width:w,height:h}),pool=document.createElement('canvas');pool.width=pool.height=8
      room.draw(c,settled-.005,ascent(w,h,settled-.005),pool)
      const {X,Y,S}=chamber(w,h,settled),{width,height,data}=last;let seen=0
      for(let row=2;row<height*.55;row+=9)for(let i=2;i<width;i+=9){
        const x=((i+.5)*w/width-X)/S+500,y=((row+.5)*h/height-Y)/S+468,k=4*(row*width+i)
        if(x<5||x>995||y<5||y>360)continue
        seen++;assert.ok(Math.abs(data[k]/.78-x*.255)<5&&Math.abs((data[k+1]-2)/.78-y*255/563)<5,w+': '+[i,row,data[k]/.78,x*.255,data[k+1]/.78,y*255/563].map(n=>n.toFixed(1)))
      }
      assert.ok(seen>500)
    }
  }finally{globalThis.document=was}
})
test('only September turns the room over the water into its painting, never the ending that borrows it',async()=>{
  const {readFileSync}=await import('node:fs'),text=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8')
  const {observatoryFragment}=await import('../src/september/observatory.ts')
  assert.match(observatoryFragment,/uniform float home;/)
  assert.match(text('september/optics.ts'),/this\.dome\.home\.value=smooth\(\.\.\.homing,t\)/)
  assert.doesNotMatch(text('ending/pool/flight.ts'),/\bhome\b/)
})
