// The small pictures in the snow's glass (site 32:45.6 and 33:13.6) are put together on the graphics card. Their
// shaders were built in the picture that needed them first, which held up Safari for 16 to 112 ms.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {Flat} from '../src/ending/snow/flat.ts'

const card=()=>{
  const log={compiled:0,drawn:0},programs=[],nothing=()=>null
  return [log,{getRenderTarget:nothing,setRenderTarget:nothing,setClearColor:nothing,clear:nothing,capabilities:{getMaxAnisotropy:()=>8},info:{programs},
    getContext:()=>({fenceSync:()=>({}),flush(){},getSyncParameter:()=>1,deleteSync(){},isContextLost:()=>false,SIGNALED:1}),
    compile(){log.compiled++;programs.push({isReady:()=>true,getUniforms:nothing,getAttributes:nothing})},render(){log.drawn++}}]
}
const flat=r=>{const f=new Flat(r,[0,0,10,10],1);for(let i=0;i<4;i++)f.add([0,0,10,10],'void main(){gl_FragColor=vec4('+i+'.);}',{});return f}

test('every shader is built and drawn once, a few in each step',()=>{
  const [log,r]=card(),all={gone:0,dispose(){this.gone++}};let steps=0
  for(const _ of flat(r).ready(all))steps++
  assert.deepEqual(log,{compiled:4,drawn:4});assert.ok(steps>=8);assert.equal(all.gone,0)
})
test('given up halfway, everything goes',()=>{
  const [,r]=card(),all={gone:0,dispose(){this.gone++}},steps=flat(r).ready(all)
  steps.next();steps.return();assert.equal(all.gone,1)
})
test('whoever puts such a picture together has it built ahead',()=>{
  const files=readdirSync('src/ending',{recursive:true}).filter(f=>f.endsWith('.ts')).map(f=>[f,readFileSync('src/ending/'+f,'utf8')]).filter(([,s])=>/new Flat\(/.test(s))
  assert.ok(files.length>1);for(const [f,s] of files)assert.match(s,/yield\* \w+\.flat\.ready\(/,f)
})
