import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'

// Chrome, as far as this needs it: canvases that note what is drawn on them, and bitmaps that know whether they are closed.
const ears={webglcontextlost:[],webglcontextrestored:[]},tell=k=>ears[k].forEach(f=>f({preventDefault(){}}))
const drawn=[],made=[],files=Object.fromEntries(['paw','room','lamp','glass'].map(k=>[k,new Blob([k])]))
globalThis.HTMLImageElement=class{constructor(name){this.src=name;this.complete=true;this.naturalWidth=this.naturalHeight=100}}
// With a graphics card, a file drawn small has low smoothing where the scene asks for it. Without one it never has.
const none=process.env.NO_CARD
globalThis.CanvasRenderingContext2D=class{constructor(canvas,set={}){this.canvas=canvas;this.set=set;this.filter='none';this.matrix={a:1,b:0,c:0,d:1,e:0,f:0};this.imageSmoothingQuality='low'}getTransform(){return this.matrix}getContextAttributes(){return this.set}getImageData(){const {image}=drawn.pop();return {data:[image.src?none?9:0:this.imageSmoothingQuality==='low'?0:9]}}}
CanvasRenderingContext2D.prototype.drawImage=function(image,...at){drawn.push({on:this.canvas,image,at,quality:this.imageSmoothingQuality})}
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Google Inc.'},configurable:true})
globalThis.document={querySelector:()=>({href:'icon'}),createElement(){const el={width:300,height:150,addEventListener:(k,f)=>ears[k].push(f),getContext:(kind,set)=>kind==='2d'?el.c??=new CanvasRenderingContext2D(el,set):{}};return el}}
globalThis.Image=class extends HTMLImageElement{constructor(){super();this.naturalWidth=this.naturalHeight=64}async decode(){}}
let slow,clock=0
performance.now=()=>clock
const badge=new Blob(['icon'])
globalThis.fetch=async name=>({ok:name==='icon'||!!files[name],blob:async()=>name==='icon'?badge:files[name]})
globalThis.createImageBitmap=async file=>{await slow;const b={width:100,height:100,closed:false,close(){this.closed=true},of:Object.keys(files).find(k=>files[k]===file)};made.push(b);return b}
const near=await import('../src/overture/near.ts'),{lay,level}=near,{ahead,source}=await import('../src/overture/plates.ts')
const settle=async()=>{for(let i=0;i<30;i++)await new Promise(setImmediate)}
const image=name=>new HTMLImageElement(name),art=Object.fromEntries(Object.keys(files).map(k=>[k,image(k)]))
const screen=document.createElement('canvas').getContext('2d'),shows=(image,...at)=>{drawn.length=0;screen.drawImage(image,...at);return drawn.at(-1).image}
// A frame of the film asks first and then draws, here a bird that is in no list.
const bird=image('bird'),approach=(...a)=>{ask(...a);screen.drawImage(bird,0,0);drawn.pop()}
const open=()=>made.filter(b=>!b.closed).map(b=>b.of).sort()
// Each is drawn until the next one begins, and kept for five seconds more. That is one press of the arrow key.
const scenes=[{start:0,images:[art.glass]},{start:10,images:[art.paw,art.room,art.lamp]},{start:20,images:[art.room]}]
const stretches=shots=>shots.flatMap(({start,images,end},i)=>images.map(image=>({image,from:start,to:end??(shots[i+1]?.start??1e9)-5.001})))
const ask=(time,shots=scenes,more=[])=>near.approach(time,[...stretches(shots),...stretches(more)])
const away=()=>{approach(-90,scenes,[]);assert.deepEqual(open(),[]);approach(-89.9,scenes,[]);slow=undefined;clock+=6e4}

test('The art of the next scene is unpacked in the seconds before it, sent to the card one a frame, and drawn in place of its file',async()=>{
  approach(6,scenes,[]);await settle();assert.deepEqual(open(),[])
  approach(7.2,scenes,[]);await settle();assert.deepEqual(open(),['lamp','paw','room'])
  drawn.length=0
  for(const n of [1,2,3,3]){approach(7.2+n/60,scenes,[]);assert.equal(drawn.length,n)}
  assert.ok(drawn.every(d=>d.on.width===1&&d.on.height===1))
  assert.equal(shows(art.paw,0,0).of,'paw')
  assert.equal(shows(art.lamp,0,0,100,100).of,'lamp')
  away()
})

test('What a scene prints through a filter or on a sheet in main memory comes from the file, and the screen still gets the bitmap',async()=>{
  approach(7.2,scenes,[]);await settle()
  const sheet=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),soft=document.createElement('canvas').getContext('2d')
  soft.filter='blur(.7px)'
  for(const c of [sheet,soft]){drawn.length=0;c.drawImage(art.paw,0,0,40,40);assert.equal(drawn.at(-1).image,art.paw)}
  soft.filter='none';soft.drawImage(art.paw,0,0,40,40);assert.notEqual(drawn.at(-1).image,art.paw)
  approach(10,scenes,[]);assert.equal(shows(art.paw,0,0).of,'paw')
  away()
})

test('It is kept through its scene and closed after it, and a jump leaves nothing behind',async()=>{
  approach(9.8,scenes,[]);await settle();approach(10,scenes,[]);approach(19.8,scenes,[]);await settle()
  assert.deepEqual(open(),['lamp','paw','room'])
  approach(20,scenes,[]);assert.deepEqual(open(),['room']);assert.equal(shows(art.paw,0,0),art.paw)
  // The frame before showed the paw from its file.
  approach(8,scenes,[]);approach(8.02,scenes,[]);await settle();assert.deepEqual(open(),['lamp','paw','room'])
  approach(2,scenes,[]);assert.deepEqual(open(),[])
  let go;slow=new Promise(r=>go=r)
  approach(9.9,scenes,[]);await settle();approach(3,scenes,[]);go();await settle()
  assert.deepEqual(open(),[]);assert.equal(shows(art.paw,0,0),art.paw)
  away()
})

// The colours of the two differ by a hair, which shows when a still picture changes from one to the other.
test('It is let go when an arrow key no longer leads back to it, and what the list leaves out is never unpacked',async()=>{
  const list=[{image:art.paw,from:10,to:12}],film=t=>{near.approach(t,list);screen.drawImage(t>=10&&t<=12?art.paw:bird,0,0)}
  film(9.6);await settle();for(let t=9.8;t<16.9;t+=.2){film(+t.toFixed(1));assert.deepEqual(open(),['paw'])}
  // Back by five seconds, it is still there.
  film(12);assert.equal(drawn.at(-1).image.of,'paw')
  for(const t of [16.8,17.05,17.07])film(t)
  assert.deepEqual(open(),[]);away()
})

test('A shot that begins with the file stays with it, also when the bitmap is ready',async()=>{
  let go;slow=new Promise(r=>go=r)
  approach(9.9,scenes,[]);approach(10,scenes,[])
  assert.equal(shows(art.room,0,0),art.room)
  go();await settle()
  for(let t=10.02;t<12;t+=.02){approach(t,scenes,[]);await settle();assert.equal(shows(art.room,0,0),art.room)}
  // What hadn't been drawn yet has its bitmap from its first frame on.
  assert.deepEqual(open(),['lamp','paw']);assert.equal(shows(art.paw,0,0).of,'paw')
  away()
})
test('One on the screen from its file is not replaced for the next scene either, nor after a jump',async()=>{
  approach(12,scenes,[])
  for(let t=17.5;t<21;t+=.05){
    assert.equal(shows(art.room,0,0),art.room);approach(t,scenes,[]);await settle();assert.deepEqual(open(),[])
  }
  away()
  approach(12,scenes,[]);approach(17.5,scenes,[]);await settle()
  approach(17.6,scenes,[]);await settle();assert.equal(shows(art.room,0,0).of,'room')
  away()
})
test('A shot that begins with the bitmap keeps it until it has gone from the screen',async()=>{
  approach(9.8,scenes,[]);await settle()
  for(let t=10;t<19.99;t+=.1){approach(t,scenes,[]);assert.equal(shows(art.lamp,0,0).of,'lamp')}
  // It fades out behind the next scene.
  for(let t=20;t<20.5;t+=.02){approach(t,scenes,[]);assert.equal(shows(art.lamp,0,0).of,'lamp')}
  approach(20.52,scenes,[]);approach(20.54,scenes,[]);assert.deepEqual(open(),['room'])
  away()
})

// The player asks more often than it draws: at twice the rate on the cover, and once more in a pause.
test('A pause, the cover and the first frame after them change nothing on the screen',async()=>{
  // The lamp fades out behind the next scene when the film is paused.
  approach(9.8,scenes,[]);await settle()
  for(const t of [10,19.98,20,20.1]){approach(t,scenes,[]);shows(art.lamp,0,0);shows(art.room,0,0)}
  for(let i=0;i<3;i++){ask(20.1,scenes,[]);await settle();assert.deepEqual(open(),['lamp','room'])}
  ask(20.12,scenes,[]);assert.equal(shows(art.lamp,0,0).of,'lamp');assert.equal(shows(art.room,0,0).of,'room')
  approach(20.14,scenes,[]);approach(20.16,scenes,[]);assert.deepEqual(open(),['room'])
  away()
  // The next scene begins with the painting that stands on the cover, drawn from its file.
  for(let i=0;i<6;i++){ask(7.5,scenes,[]);if(!(i%2))assert.equal(shows(art.room,0,0),art.room);await settle()}
  ask(7.52,scenes,[]);await settle();assert.equal(shows(art.room,0,0),art.room)
  assert.deepEqual(open(),['lamp','paw'])
  away()
})
test('A scene that draws no pictures at all lets go of those before it',async()=>{
  approach(19.8,scenes,[]);await settle();approach(20,scenes,[]);assert.equal(shows(art.room,0,0).of,'room')
  const last=[...scenes,{start:21,images:[]}]
  for(const t of [21,21.02,21.04])ask(t,last)
  assert.deepEqual(open(),[]);away()
})

test('Drawn small, it comes from a copy of half its size, a quarter and so on, never one that is too small',async()=>{
  assert.deepEqual([1.3,1,.51,.5,.49,.26,.25,.1].map(k=>level(1000,1000,k,k)),[0,0,0,1,1,1,2,3])
  assert.equal(level(1000,1000,.1,.6),0);assert.equal(level(1,1,.1,.1),0);assert.ok(level(1000,1000,0,0)<11)
  approach(9.8,scenes,[]);await settle()
  shows(art.paw,20,40,20,10,5,6,4,2);assert.deepEqual([drawn.at(-1).image.width,...drawn.at(-1).at],[25,5,10,5,2.5,5,6,4,2])
  const small=shows(art.paw,0,0,49,49)
  assert.deepEqual([small.width,small.height],[50,50]);assert.deepEqual(drawn.at(-1).at,[0,0,49,49])
  screen.matrix={a:0,b:.4,c:-.4,d:0,e:60,f:0};assert.equal(shows(art.paw,7,8),small);assert.deepEqual(drawn.at(-1).at,[7,8,100,100])
  screen.matrix={a:1,b:0,c:0,d:1,e:0,f:0}
  // It is made once, and let go with the bitmap.
  drawn.length=0;screen.drawImage(art.paw,0,0,49,49);assert.equal(drawn.length,1)
  // Once it was drawn larger, a graphics card goes on with the larger one.
  assert.equal(shows(art.paw,0,0,20,20).width,none?25:50)
  assert.equal(shows(art.paw,0,0,51,51).of,'paw');assert.equal(shows(art.paw,0,0,20,20).width,none?25:100)
  // An eighth of 100 is 13, rounded up as in Chrome. With a card it is drawn straight from the whole picture, and better smoothing has a copy of its own.
  const steps=()=>drawn.map(d=>[d.image.width,d.quality])
  drawn.length=0;screen.drawImage(art.room,0,0,12,12);assert.deepEqual(steps(),none?[[100,'low'],[50,'low'],[25,'low'],[13,'low']]:[[100,'low'],[13,'low']])
  // Without a graphics card each comes from the next larger one, and it makes no difference what the scene asks for.
  screen.imageSmoothingQuality='medium'
  drawn.length=0;screen.drawImage(art.room,0,0,12,12);assert.deepEqual(steps(),none?[[13,'low']]:[[100,'high'],[13,'medium']])
  drawn.length=0;screen.drawImage(art.lamp,0,0,45,45);assert.deepEqual(steps(),none?[[100,'low'],[50,'low']]:[[100,'high'],[50,'medium']])
  drawn.length=0;screen.drawImage(art.lamp,0,0,80,80);assert.deepEqual(steps(),[[100,none?'low':'medium']]);assert.equal(screen.imageSmoothingQuality,'medium')
  screen.imageSmoothingQuality='low'
  away();assert.equal(small.width,1)
})

test('What was drawn large before the scene stays large for a while, as the file does',{skip:none},async()=>{
  const early=()=>{document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,66,66);approach(3,scenes,[]);approach(3.1,scenes,[])}
  const play=async()=>{approach(9.8,scenes,[]);await settle();approach(10,scenes,[]);return shows(art.paw,0,0,47,47).width}
  early();clock+=14e3;assert.equal(await play(),100)
  // Drawn again and again it is never forgotten.
  for(let i=0;i<9;i++){clock+=2e4;assert.equal(shows(art.paw,0,0,47,47).width,100)}
  away();early();clock+=6e4;assert.equal(await play(),50)
  away();early();tell('webglcontextlost');tell('webglcontextrestored');assert.equal(await play(),50)
  // On a slow line it is asked for before it has arrived. Nothing of it was drawn then.
  away();art.paw.naturalWidth=art.paw.naturalHeight=0;early();art.paw.naturalWidth=art.paw.naturalHeight=100;assert.equal(await play(),50)
  // The smoothing makes no difference to that.
  away();early();screen.imageSmoothingQuality='high';assert.equal(await play(),100);screen.imageSmoothingQuality='low'
  away()
})

test('Chrome clears its copies every 30 seconds, so an unused one lasts between 30 and 60, and so it is here',{skip:none},async()=>{
  // Seconds after the first picture: the paw drawn large, then small. What Chrome 159 did is measured.
  for(const [large,small,width] of [[1,31,100],[1,59,100],[1,61,50],[29,64,50],[31,65,100],[31,89,100],[31,91,50],[22,73,50],[31,82,100],[57,90.1,50]]){
    away();tell('webglcontextlost');tell('webglcontextrestored')
    const began=clock;screen.drawImage(bird,0,0)
    clock=began+large*1e3;document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,66,66);approach(3,scenes,[]);approach(3.1,scenes,[])
    clock=began+small*1e3;approach(9.8,scenes,[]);await settle();approach(10,scenes,[])
    assert.equal(shows(art.paw,0,0,47,47).width,width,`large at ${large} s, small at ${small} s`)
  }
  away()
})
test('One that is drawn small with better smoothing stays off the card until then, and Chrome makes its copies',async()=>{
  near.fine.add(art.paw)
  approach(9.8,scenes,[]);drawn.length=0;await settle();for(let i=1;i<6;i++)approach(9.8+i/60,scenes,[])
  assert.deepEqual(drawn.filter(d=>d.on.width===1).map(d=>d.image.of).sort(),none?['lamp','paw','room']:['lamp','room'])
  screen.imageSmoothingQuality='high';drawn.length=0;screen.drawImage(art.paw,3,4,30,30);screen.drawImage(art.paw,0,0,50,50,1,2,9,9)
  if(!none){assert.deepEqual(drawn.map(d=>[d.image.of,d.quality]),[['paw','high'],['paw','high']]);assert.deepEqual(drawn.map(d=>d.at),[[3,4,30,30],[0,0,50,50,1,2,9,9]])}
  else assert.ok(drawn.every(d=>d.quality==='low'))
  screen.imageSmoothingQuality='low'
  // If the file was large not long ago, the whole of it goes to the card ahead of time.
  away();const early=k=>{document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,k,k);approach(3,scenes,[]);approach(3.1,scenes,[])}
  const sent=()=>drawn.filter(d=>d.on.width===1&&d.image.of==='paw').map(d=>d.at.slice(2))
  if(!none){
    early(66);approach(9.8,scenes,[]);await settle();drawn.length=0;for(let i=1;i<6;i++)approach(9.8+i/60,scenes,[])
    assert.deepEqual(sent(),[[100,100]]);drawn.length=0;screen.drawImage(art.paw,0,0,30,30);assert.deepEqual(sent(),[])
    // If it was half as large, this copy is made with the first picture, in the smoothing of the scene.
    away();early(40);approach(9.8,scenes,[]);await settle();drawn.length=0;for(let i=1;i<6;i++)approach(9.8+i/60,scenes,[])
    assert.deepEqual(sent(),[]);screen.imageSmoothingQuality='high'
    for(let i=0;i<3;i++)screen.drawImage(art.paw,0,0,20,20)
    assert.deepEqual(sent(),[[50,50]]);assert.equal(drawn.find(d=>d.on.width===1&&d.image.of==='paw').quality,'high');screen.imageSmoothingQuality='low'
  }
  near.fine.delete(art.paw);away()
})
test('A picture that is drawn off the canvas needs no copy, and is forgotten',async()=>{
  approach(9.8,scenes,[]);await settle();approach(10,scenes,[])
  // On a canvas of 300 by 150: past each edge, also turned, mirrored and cut out of the whole.
  const off=(m,...at)=>{screen.matrix={a:1,b:0,c:0,d:1,e:0,f:0,...m};drawn.length=0;screen.drawImage(art.paw,...at);assert.deepEqual(drawn.map(d=>d.image.of),['paw']);assert.deepEqual(drawn[0].at,at)}
  off({},300,0);off({},-100,0);off({},0,150,80,80);off({},0,-80,80,80);off({a:-1},1,0);off({a:0,b:1,c:-1,d:0},0,0,80,80);off({e:-300},0,0,50,50,220,0,80,80)
  screen.matrix={a:1,b:0,c:0,d:1,e:0,f:0}
  assert.equal(shows(art.paw,0,0,40,40).width,50)
  // A shadow that falls beside the canvas as well makes no difference. One that falls onto it does.
  const cast=(x,y,blur)=>{Object.assign(screen,{shadowOffsetX:x,shadowOffsetY:y,shadowBlur:blur});screen.drawImage(art.paw,-400,0,80,80);Object.assign(screen,{shadowOffsetX:0,shadowOffsetY:0,shadowBlur:0});return shows(art.paw,0,0,40,40).width}
  assert.equal(cast(-9,0,9),50);assert.equal(cast(420,200,2),50);assert.equal(cast(420,20,2),none?50:100)
  // A corner of it is enough.
  clock+=6e4;assert.equal(shows(art.paw,0,0,40,40).width,50)
  shows(art.paw,299,149,80,80);assert.equal(shows(art.paw,0,0,40,40).width,none?50:100)
  away()
})
test('A jump into a scene draws its files at once, and nothing is unpacked for it',async()=>{
  approach(12,scenes,[]);await settle();assert.deepEqual(open(),[])
  approach(12.5,scenes,[{start:15,images:[art.glass]}]);await settle();assert.deepEqual(open(),['glass'])
  away()
})
test('A scene that is not loaded yet waits, a file that is gone is drawn as ever, and a lost card empties everything',async()=>{
  for(const i of scenes[1].images)i.complete=false;approach(8,scenes,[]);await settle();assert.deepEqual(open(),[])
  for(const i of scenes[1].images)i.complete=true;const file=files.lamp;delete files.lamp
  approach(8.2,scenes,[]);await settle();assert.deepEqual(open(),['paw','room']);assert.equal(shows(art.lamp,0,0),art.lamp)
  // The work ahead was for a scene that begins anew after this.
  await lay([art.glass]);assert.ok(open().includes('glass'))
  tell('webglcontextlost');assert.deepEqual(open(),[]);assert.equal(shows(art.paw,0,0),art.paw)
  approach(8.5,scenes,[]);await settle();assert.deepEqual(open(),[])
  tell('webglcontextrestored');files.lamp=file;approach(8.8,scenes,[]);approach(8.82,scenes,[]);await settle();assert.deepEqual(open(),['lamp','paw','room'])
  away()
})
test('What the list of a month covers is unpacked once, and drawn like a bitmap that begins with its scene',async()=>{
  const june=ahead([[10,18,art.paw]]),play=async t=>{june(t);approach(t,scenes,[]);await settle()},n=made.length
  document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,66,66);await play(3);await play(3.1)
  await play(7.2);assert.equal(made.length,n+3);assert.equal(source(art.paw),art.paw);await play(10)
  // What was drawn large before doesn't count, what is drawn large now does. Without a card it is always the whole.
  assert.equal(shows(source(art.paw),0,0,40,40).width,none?100:50);assert.equal(shows(source(art.paw),0,0,80,80).width,100);assert.equal(shows(source(art.paw),0,0,40,40).width,100)
  screen.imageSmoothingQuality='medium';shows(source(art.paw),0,0,40,40);assert.equal(drawn.at(-1).quality,'medium');screen.imageSmoothingQuality='low'
  // Afterwards it is a file like any other, and that was drawn large not long ago.
  june(18);assert.equal(shows(source(art.paw),0,0,40,40).width,none?50:100)
  away();june(2)
})
test('A scene that draws the file itself passes the list of its month by',{skip:none},async()=>{
  const june=ahead([[10,18,art.paw]]),play=async t=>{june(t);approach(t,scenes,[]);await settle()}
  document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,66,66);await play(3);await play(3.1);await play(7.2);await play(10)
  // The file was drawn large before, and the bitmap of the month wasn't.
  assert.equal(shows(art.paw,0,0,40,40).width,100)
  // The next shot goes through the list, and the one after it draws the file again.
  await play(10.1);assert.equal(shows(source(art.paw),0,0,40,40).width,50)
  await play(10.2);assert.equal(shows(art.paw,0,0,40,40).width,100)
  june(18);away();june(2)
})
test('Where two shots of a list follow each other, the second goes on from the file',{skip:none},async()=>{
  const june=ahead([[10,14,art.paw],[13.5,18,art.paw]]),play=async t=>{june(t);approach(t,scenes,[]);await settle()},wide=()=>shows(source(art.paw),0,0,40,40).width
  await play(3);await play(7.2);await play(10);shows(source(art.paw),0,0,80,80);assert.equal(wide(),100)
  await play(13);assert.equal(wide(),50);shows(source(art.paw),0,0,80,80);assert.equal(wide(),100)
  await play(14);assert.equal(wide(),50)
  june(18);away();june(2)
})
test('A jump into a scene that a month lists draws it as a file',async()=>{
  const june=ahead([[10,18,art.paw]]);document.createElement('canvas').getContext('2d').drawImage(art.paw,0,0,66,66);approach(3,scenes,[]);approach(3.1,scenes,[])
  june(2);june(12);const done=await lay([art.paw],true);approach(12,scenes,[])
  assert.equal(shows(art.paw,0,0,40,40).width,none?50:100);done();away()
})
test('A jump into a scene that was just loaded has its art unpacked side by side, and waits for no file that is gone',async()=>{
  approach(9.8,scenes,[]);await settle();const before=made.length
  let go,n=0;slow=new Promise(r=>go=r)
  const make=globalThis.createImageBitmap;globalThis.createImageBitmap=file=>{n++;return make(file)}
  const there=lay([art.glass,art.room,art.paw],true);await settle();assert.equal(n,1)
  // Two of them were there already. The lamp's shot is over.
  assert.deepEqual(open(),['paw','room'])
  go();(await there)();assert.deepEqual(open(),['glass','paw','room']);assert.equal(made.length,before+1)
  assert.equal(shows(art.glass,0,0).of,'glass');away()
  slow=new Promise(r=>go=r);n=0;const both=lay([art.lamp,art.glass],true);await settle();assert.equal(n,2)
  // Somebody drags on: the first place is no longer wanted.
  const next=lay([art.room],true);go();for(const done of await Promise.all([both,next]))done();assert.deepEqual(open(),['room'])
  globalThis.createImageBitmap=make;away()
  const file=files.paw;delete files.paw;(await lay([art.paw,art.lamp],true))();files.paw=file
  assert.deepEqual(open(),['lamp']);assert.equal(shows(art.paw,0,0),art.paw);away()
})
test('Work far ahead of its scene has its art unpacked, one picture after the other, and gives it back',async()=>{
  let go,n=0;slow=new Promise(r=>go=r);const make=globalThis.createImageBitmap;globalThis.createImageBitmap=file=>{n++;return make(file)}
  approach(2,scenes,[]);assert.equal(shows(art.glass,0,0),art.glass)
  const work=lay([art.paw,art.lamp,art.glass]);await settle();assert.equal(n,1);go();const done=await work
  // The glass is on the screen from its file, and stays with it.
  assert.deepEqual(open(),['lamp','paw'])
  for(const t of [2.02,2.04,2.06]){approach(t,scenes,[]);assert.equal(shows(art.glass,0,0),art.glass)}
  assert.deepEqual(open(),['lamp','paw']);const sheet=document.createElement('canvas').getContext('2d');sheet.drawImage(art.paw,0,0);assert.equal(drawn.at(-1).image.of,'paw')
  done();approach(2.08,scenes,[]);approach(2.1,scenes,[]);approach(2.12,scenes,[]);assert.deepEqual(open(),[])
  globalThis.createImageBitmap=make;away()
})

test('Once the icon has answered, everybody knows whether there is a graphics card',()=>{
  assert.equal(near.cardless(),!!process.env.NO_CARD)
})

test('All of it holds without a graphics card, too',{skip:none},()=>{
  const {status,stdout}=spawnSync(process.execPath,[...process.execArgv.filter(a=>a!=='--test'),import.meta.filename],{env:{...process.env,NO_CARD:'1',NODE_TEST_CONTEXT:''},encoding:'utf8'})
  assert.equal(status,0,stdout)
})
test('A pattern gets half of the file, made as Chrome makes it, or the file',async()=>{
  const {createImageBitmap:make,fetch:get}=globalThis;let asked
  globalThis.createImageBitmap=async(...a)=>{asked=a;return {half:true}}
  assert.deepEqual(await near.halved(art.paw),{half:true})
  assert.deepEqual(asked[1],{resizeWidth:art.paw.naturalWidth/2,resizeHeight:art.paw.naturalHeight/2,resizeQuality:'medium'})
  globalThis.createImageBitmap=async()=>{throw Error('no')};assert.equal(await near.halved(art.paw),art.paw)
  globalThis.fetch=async()=>({ok:false});assert.equal(await near.halved(art.paw),art.paw)
  Object.assign(globalThis,{createImageBitmap:make,fetch:get})
})
