import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial} from 'three'
import {Airborne,Crossing} from '../src/riemann/city.ts'

test('The Riemann city hands over the shaders of all three passes, one a step',()=>{
  const log=[],programs=[],known=new Set(),world=new Scene(),solid=new Mesh(new BoxGeometry(),new ShaderMaterial())
  world.add(solid,new Mesh(new BoxGeometry(),new ShaderMaterial()))
  let target=null
  const city={world,solid,shade:new ShaderMaterial(),camera:new PerspectiveCamera(),mirror:'mirror',sundial:'sundial',renderer:{
    capabilities:{getMaxAnisotropy(){}},info:{programs},getContext:()=>({isContextLost:()=>false}),setRenderTarget(to){target=to},render(){log.push('draw '+(target??'picture'))},
    compile(part){
      const key=part.material.id+' '+target
      if(known.has(key))return
      known.add(key);log.push('compile '+(target??'picture'));programs.push({isReady:()=>true,getUniforms(){log.push('program')},getAttributes(){}})
    }
  }}
  let before=0
  for(const _ of Airborne.prototype.warm.call(city)){assert.ok(log.length-before<2);before=log.length}
  assert.deepEqual(log,[...Array(2).fill('compile picture'),...Array(2).fill('compile mirror'),'compile sundial',...Array(5).fill('program'),
    ...Array(2).fill('draw picture'),...Array(2).fill('draw mirror'),'draw sundial'])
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
