import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial} from 'three'
import {Airborne,Crossing} from '../src/riemann/city.ts'
import {Riemann} from '../src/riemann/feature.ts'
import {Tavern} from '../src/riemann/tavern.ts'

test('The Riemann city hands over the shaders of all its passes, one a step',()=>{
  const log=[],programs=[],known=new Set(),world=new Scene(),solid=new Mesh(new BoxGeometry(),new ShaderMaterial())
  world.add(solid,new Mesh(new BoxGeometry(),new ShaderMaterial()))
  const sky=new Scene();sky.add(new Mesh(new BoxGeometry(),new ShaderMaterial()),new Mesh(new BoxGeometry(),new ShaderMaterial()))
  let target=null
  const lens=new Scene();lens.add(new Mesh(new BoxGeometry(),new ShaderMaterial()))
  const city={world,solid,shutter:{scene:lens},weather:{scene:sky,contour:new ShaderMaterial(),depths:'depths'},shade:new ShaderMaterial(),camera:new PerspectiveCamera(),mirror:'mirror',sundial:'sundial',renderer:{
    capabilities:{getMaxAnisotropy(){}},info:{programs},getContext:()=>({isContextLost:()=>false,fenceSync:()=>null,flush(){}}),setRenderTarget(to){target=to},render(){log.push('draw '+(target??'picture'))},
    compile(part){
      const key=part.material.id+' '+target
      if(known.has(key))return
      known.add(key);log.push('compile '+(target??'picture'));programs.push({isReady:()=>true,getUniforms(){log.push('program')},getAttributes(){}})
    }
  }}
  let before=0
  for(const _ of Airborne.prototype.warm.call(city)){assert.ok(log.length-before<2);before=log.length}
  assert.deepEqual(log,[...Array(2).fill('compile picture'),...Array(2).fill('compile mirror'),'compile sundial','compile depths',...Array(3).fill('compile picture'),...Array(9).fill('program'),
    ...Array(2).fill('draw picture'),...Array(2).fill('draw mirror'),'draw sundial','draw depths',...Array(3).fill('draw picture')])
  assert.equal(solid.parent,world)
})

test('The graphics card gets one piece of work a frame, the arithmetic as much as fits',t=>{
  t.mock.method(performance,'now',()=>0)
  const c=new Crossing({}),log=[]
  c.plates={};c.construction=(function*(){for(let i=0;i<3;i++){log.push('spans');yield}for(let i=0;i<3;i++){log.push('card');yield 'work'}})()
  const frames=[]
  while(c.construction){const n=log.length;c.prepare(true);frames.push(log.slice(n))}
  assert.deepEqual(frames,[['spans','spans','spans','card'],['card'],['card'],[]])
})

test('While a shader is compiling the city takes one look a frame, and a jump does not wait for it',t=>{
  t.mock.method(performance,'now',()=>0)
  const making=()=>{
    const c=new Crossing({});let looks=0
    c.plates={};c.construction=(function*(){yield;for(;;){looks++;yield 'wait'}})()
    return {c,looks:()=>looks}
  }
  const film=making()
  for(let i=1;i<6;i++){film.c.prepare(true);assert.equal(film.looks(),i)}
  const jump=making();jump.c.init()
  assert.equal(jump.looks(),1)
  assert.equal(jump.c.construction,undefined)
})

test('The pub is prepared one step a picture while the film plays, and a jump gets it at once',async()=>{
  globalThis.HTMLImageElement??=class{}
  const making=()=>{
    const log=[],image=name=>Object.assign(new HTMLImageElement,{decode:async()=>{log.push('unpack '+name);if(name==='dial')throw Error('gone')}})
    const film=Object.assign(Object.create(Riemann.prototype),{
      art:Object.fromEntries(['oak','snug','dial','pints'].map(name=>[name,image(name)])),
      pub:{*prepare(){log.push('table');yield;log.push('coaster');yield;log.push('pencil')}},
      plates:{retain:(until,...names)=>log.push('keep '+names)},
      lights:{*steps(){log.push('lights');yield;log.push('letters');yield;log.push('flicker')}}
    })
    return {film,log}
  }
  const whole=['table','coaster','pencil','keep snug','keep dial','keep pints','lights','letters','flicker']
  const jump=making();jump.film.prepare()
  // Not even a promise in between.
  assert.deepEqual(jump.log,whole)
  const play=making(),pictures=[]
  let done=false,next
  play.film.prepare(()=>new Promise(resolve=>{next=resolve})).then(()=>{done=true})
  while(!done){
    const n=play.log.length;next();await new Promise(setImmediate);pictures.push(play.log.slice(n))
  }
  // The painting is unpacked first, and one that fails does not stop the rest.
  assert.deepEqual(pictures,[['unpack oak','table'],['coaster'],['pencil'],['unpack snug','keep snug'],['unpack dial','keep dial'],['unpack pints','keep pints'],['lights'],['letters'],['flicker']])
})

test('The table top comes out the same in steps, and a jump does not wait for them',()=>{
  const sheets=[]
  globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
  globalThis.document={createElement(){
    const log=[],canvas={log};sheets.push(log)
    const c=new Proxy({canvas},{
      get:(o,name)=>name in o?o[name]:(...v)=>{log.push([name,...v.map(x=>typeof x==='object'?'object':x)]);return {addColorStop:(...v)=>log.push(['stop',...v])}},
      set:(o,name,value)=>{log.push([name,typeof value==='object'?'object':value]);return true}
    })
    canvas.getContext=()=>c
    return canvas
  }}
  const steps=new Tavern(),jump=new Tavern(),work=steps.prepare({oak:{}})
  let n=0
  while(!work.next().done){n++;if(n===1)jump.board({oak:{}})}
  assert.equal(n,2);assert.equal(sheets.length,2)
  assert.ok(sheets[0].length>6800);assert.deepEqual(sheets[0],sheets[1])
  // Once it is there, nothing is painted again.
  assert.equal(steps.prepare({oak:{}}).next().done,true)
  assert.equal(steps.board({oak:{}}).log,sheets[0]);assert.equal(sheets.length,2)
})

test('The paper of the letter comes out the same in steps, and a jump gets it at once',async()=>{
  const {preparePaper,stepPaper,releasePaper,settled}=await import('../src/riemann/letter.ts'),{cuts}=await import('../src/riemann/story.ts'),{shown}=await import('../src/overture/kept.ts')
  const was=globalThis.document
  let painted=0,refuse=0
  const ears={},stop=()=>{for(const k of ['webglcontextlost','webglcontextrestored'])ears[k]?.forEach(f=>f({preventDefault(){}}))}
  globalThis.Path2D??=class{}
  // A sheet with some strokes on it, so that the paper has type to keep clear of.
  globalThis.document={createElement(){
    const canvas={},quiet={canvas,createRadialGradient:()=>({addColorStop(){}}),fillRect(){painted++},putImageData(plate){canvas.shown=plate.data.slice()},
      getImageData:(x,y,w,h)=>({data:Uint8ClampedArray.from({length:w*h*4},(_,i)=>(i>>2)%w%97<3&&((i>>2)/w|0)%61<9?255:0)})}
    const c=new Proxy(quiet,{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true})
    canvas.getContext=()=>refuse&&!--refuse?null:c
    canvas.addEventListener=(k,f)=>(ears[k]??=[]).push(f)
    return canvas
  }}
  const over=shown(()=>{})
  // What the page and its flecks look like at three moments.
  const look=light=>[.2,.45,.8].map(t=>{
    const log=[],c=new Proxy({},{get:(o,k)=>(...v)=>{log.push(k==='drawImage'?Buffer.from(v[0].shown??[]).toString('base64'):[k,...v.map(x=>typeof x==='object'?'':x)].join())},set:(o,k,v)=>{log.push(k+v);return true}})
    light.page(c,0,0,704,340,t);light.dust(c,0,0,704,340,t)
    return log
  })
  try{
    for(const portrait of [false,true]){
      releasePaper();const once=preparePaper(portrait),whole=look(once)
      assert.ok(whole.every(log=>log.length>500),whole.map(log=>log.length).join())
      assert.equal(preparePaper(portrait),once)
      releasePaper();let steps=0
      // The other shape is begun first and thrown away, as if the phone had been turned.
      for(let i=0;i<9;i++)stepPaper(!portrait)
      for(let n=0;n<400;n++)stepPaper(portrait)
      const after=painted,stepped=preparePaper(portrait)
      assert.equal(painted,after);assert.notEqual(stepped,once)
      assert.deepEqual(look(stepped),whole)
      // Begun in steps and finished by a jump.
      releasePaper();for(let i=0;i<40;i++)stepPaper(portrait)
      assert.deepEqual(look(preparePaper(portrait)),whole)
      // A stop of the graphics takes the grain and the paper with it, wherever they stand.
      for(const steps of [0,9,60,400]){
        stop();for(let i=0;i<steps;i++)stepPaper(portrait)
        stop();const n=painted;assert.deepEqual(look(preparePaper(portrait)),whole);assert.ok(painted-n>46000)
      }
      // The first canvas is the grain's, the second the paper's. Refused once, the next picture begins anew.
      for(const which of [1,2]){
        stop();refuse=which;assert.throws(()=>{for(let i=0;i<400;i++)stepPaper(portrait)});assert.equal(refuse,0)
        for(let i=0;i<400;i++)stepPaper(portrait)
        assert.deepEqual(look(preparePaper(portrait)),whole)
        stop();refuse=which;assert.throws(()=>preparePaper(portrait));assert.deepEqual(look(preparePaper(portrait)),whole)
      }
      // Whoever jumps out of there, back or on, keeps nothing of it, whether it was finished or not.
      for(const steps of [40,400])for(const to of [cuts.black-1,settled]){
        releasePaper();for(let i=0;i<steps;i++)stepPaper(portrait)
        const kept=steps===400&&preparePaper(portrait)
        releasePaper(cuts.black+2);if(kept)assert.equal(preparePaper(portrait),kept)
        releasePaper(to);refuse=1;assert.throws(()=>preparePaper(portrait),'it is begun anew')
      }
    }
  }finally{over();releasePaper();globalThis.document=was}
})

test('Online the letter gets a step in every picture from the blackout until it is all light',async()=>{
  const {cuts}=await import('../src/riemann/story.ts'),{settled,releasePaper}=await import('../src/riemann/letter.ts'),was=globalThis.document
  const film=Object.assign(Object.create(Riemann.prototype),{frame:{width:1600,height:900}})
  assert.equal(film.prepareLetter(cuts.black-.01),false)
  assert.equal(film.prepareLetter(settled),false)
  let sheets=0
  globalThis.document={createElement(){
    sheets++
    const canvas={},quiet={canvas,getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}
    canvas.getContext=()=>new Proxy(quiet,{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true})
    return canvas
  }}
  try{
    // Seven seconds of sixty pictures are more than enough. Then nothing is left to do.
    releasePaper();const pictures=Math.floor((settled-3.5-cuts.black)*60)
    for(let i=0;i<pictures;i++)assert.equal(film.prepareLetter(cuts.black+i/60),true)
    assert.ok(sheets>0);const made=sheets
    // The other way round it is begun again, and nobody goes on with it once the letter has gone.
    film.frame={width:900,height:1600};film.prepareLetter(cuts.black+4);film.prepareLetter(cuts.black+4);assert.equal(sheets,made+1)
    releasePaper();film.prepareLetter(settled+1);assert.equal(sheets,made+1)
  }finally{releasePaper();globalThis.document=was}
})
