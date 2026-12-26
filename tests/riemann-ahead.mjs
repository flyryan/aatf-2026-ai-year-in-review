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

test('The graphics card gets one piece of work a frame, the arithmetic as much as fits',()=>{
  const c=new Crossing({}),log=[]
  c.plates={};c.construction=(function*(){for(let i=0;i<3;i++){log.push('spans');yield}for(let i=0;i<3;i++){log.push('card');yield 'work'}})()
  const frames=[]
  while(c.construction){const n=log.length;c.prepare(true);frames.push(log.slice(n))}
  assert.deepEqual(frames,[['spans','spans','spans','card'],['card'],['card'],[]])
})

test('While a shader is compiling the city takes one look a frame, and a jump does not wait for it',()=>{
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
