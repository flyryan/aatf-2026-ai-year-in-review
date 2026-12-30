import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture,NoBlending,CustomBlending,NormalBlending,DoubleSide} from 'three'
import {pane} from '../src/ending/world/pane.ts'
import {arrival} from '../src/ending/world/arrive.ts'
import {opened,filled} from '../src/ending/pool/whirl.ts'
import {Sheets,shot} from '../src/ending/snow/layers.ts'
import {Space,wide,tall} from '../src/ending/snow/space.ts'

// Clear glass that is only just there took all the air behind it out of the picture at once: a
// dark rectangle at 33:14 and at 36:40 of the film. Its depth has to come with it.
const kit=()=>({lights:{uniforms:{},places:new Map(),add:()=>()=>{}},air:{}})
const both=(solid,twin,much,what)=>{
  assert.equal(solid.material.depthWrite,much>=.999,what+': its own depth at '+much)
  assert.equal(twin.visible,much>.002&&much<.999,what+': a growing depth at '+much)
}
test('clear glass gives its depth little by little, and all of it when it is there',()=>{
  const p=pane(kit(),{picture:new Texture,clear:true,w:2,h:1,stand:'none'}),[glass,twin]=p.root.children
  for(const show of [0,.01,.4,.9,1,.5,0]){p.set({show});if(!show)continue;both(glass,twin,show,'pane');assert.equal(glass.renderOrder,show===1?0:30,'lights without depth come first, '+show)}
  assert.equal(twin.material.colorWrite,false);assert.equal(twin.material.uniforms.state,glass.material.uniforms.state)
  assert.equal(twin.geometry,glass.geometry);assert.ok(twin.renderOrder>glass.renderOrder)
  let gone=0;for(const m of [glass,twin])m.material.addEventListener('dispose',()=>gone++)
  p.dispose();assert.equal(gone,2)
})
test('glass that hides the hall anyway stays as it was',()=>{
  const p=pane(kit(),{picture:new Texture,w:2,h:1,stand:'none'});p.set({show:.5})
  assert.equal(p.root.children.length,1);assert.equal(p.root.children[0].material.depthWrite,true)
})
test('the painted wall in the hall brings its depth along',()=>{
  const skins=new Proxy({},{get:()=>({of:[0,0,1,1],code:'',uniforms:{}})})
  for(const phone of [false,true]){
    const list=shot({live:{skins}},phone),all=new Sheets(kit(),new Space(phone?tall:wide),list,64)
    const wall=all.group.children.find(m=>m.renderOrder===20),twin=all.group.children.find(m=>m.renderOrder===20.01);let partly=0
    for(let t=20;t<23;t+=1/60){
      all.set({t,fur:0,from:300,pencil:0,closed:0,show:true})
      const much=wall.material.uniforms.grown.value;both(wall,twin,much,'wall');if(twin.visible)partly++
    }
    assert.ok(partly>15,'only '+partly+' pictures')
    all.set({t:23,fur:0,from:300,pencil:0,closed:1,show:false});assert.equal(twin.visible,false)
  }
})
// The pattern has to be even in every four by four pixels, for that is what the lens takes together.
test('of any sixteen neighbours the right part has depth',()=>{
  const f=x=>x-Math.floor(x),at=(x,y)=>f(52.9829189*f((x+.5)*.06711056+(y+.5)*.00583715))
  for(const share of [.1,.3,.5,.7,.9])for(let k=0;k<400;k++){
    let n=0;for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(at(k*7%1900+i,k*13%1000+j)<share)n++
    assert.ok(Math.abs(n/16-share)<.2,share+': '+n+' of 16')
  }
  assert.match(arrival(pane(kit(),{picture:new Texture,clear:true,w:2,h:1,stand:'none'}).root.children[0],'state.w','uniform vec4 state;').twin.material.fragmentShader,/52\.9829189\*fract\(dot\(gl_FragCoord\.xy,vec2\(\.06711056,\.00583715\)\)\)\)>=state\.w\)discard/)
})
// 34:34 of the film: the floor of the hall lay over the hollow in the water, a black hole.
test('the floor of the hall comes only when the water is level again',()=>{
  assert.equal(opened(filled),0);assert.ok(opened(filled-.1)>0)
  assert.match(readFileSync(new URL('../src/ending/pool/index.ts',import.meta.url),'utf8'),/hall\(\{t\}:Frame\)\{return smooth\(filled,3,t\)/)
})
// 36:48 of the film: a third of all sparks is on its way before the first letter, and stood there at once.
test('the sparks of a sign light up instead of standing there',()=>{
  const s=readFileSync(new URL('../src/ending/year/letters.ts',import.meta.url),'utf8')
  const fade=s.indexOf('show*=smoothstep(0.,.12,come);'),colour=s.indexOf('c=ink*ink*show')
  assert.ok(fade>0&&fade<colour)
})
// 34:33 and 34:36 of the film: a print stood before the bright middle of the whirlpool at once,
// and upright the two small ones went at once.
test('a pane that fades is seen through on its way, and solid as ever when it is there',()=>{
  const p=pane(kit(),{picture:new Texture,fades:true,w:2,h:1}),same=pane(kit(),{picture:new Texture,w:2,h:1}),[glass,twin]=p.root.children,stand=p.root.children.at(-1),plain=same.root.children[0].material
  for(const show of [.1,.6,1,.4,1]){
    p.set({show});both(glass,twin,show,'print')
    const m=glass.material,all=show===1;assert.equal(m.transparent,!all);assert.equal(m.blending,all?NoBlending:CustomBlending);assert.equal(stand.visible,show>.5)
    if(all)for(const k of ['transparent','blending','depthWrite','depthTest','premultipliedAlpha','fragmentShader'])assert.equal(m[k],plain[k],k)
    if(all)assert.equal(glass.renderOrder,same.root.children[0].renderOrder)
  }
  assert.equal(glass.material.uniforms.clear1.value,0)
})
test('the prints in the pool come and go in steps',()=>{
  const s=readFileSync(new URL('../src/ending/pool/index.ts',import.meta.url),'utf8')
  assert.match(s,/fades:true/);assert.match(s,/share=smooth\(0,\.25,e\)\*stays/);assert.match(s,/show:share\}/);assert.doesNotMatch(s,/show:show\?1:0/)
})
// 37:22 of the film: the dark houses of the year stood in the hall at once, before its windows. On a
// phone their unlit windows and the sky behind them still did, above the fireworks.
test('the city of the year comes little by little, with its depth',async()=>{
  const {Town}=await import('../src/ending/year/town.ts'),{Windows}=await import('../src/ending/year/windows.ts'),{build}=await import('../src/ending/year/city.ts')
  const city=build(),town=new Town(city,{}),windows=new Windows(city,{}),[image,houses,sky]=town.meshes,[paneImage,,panes]=windows.meshes
  const there=m=>m.material.uniforms.there.value,all=[image,houses,sky,paneImage,panes],set=t=>{town.set(t);windows.set(t)}
  const right=(t,much)=>{
    for(const m of all){
      assert.ok(Math.abs(there(m)-much)<1e-9,'one is ahead at '+t);assert.equal(there(m),there(houses))
      assert.match(m.material.fragmentShader,/uniform float there;/);assert.match(m.material.fragmentShader,/,there\);\s*}$/)
    }
    const done=there(houses)===1
    both(houses,town.twin,there(houses),'houses')
    // Panes leave the depth to their houses, are drawn over them, and both before every light.
    assert.equal(panes.material.depthWrite,done);assert.ok(panes.renderOrder>town.twin.renderOrder&&town.twin.renderOrder>houses.renderOrder)
    assert.equal(houses.renderOrder,done?9:-80);assert.equal(panes.renderOrder,done?10:-79)
    for(const m of [houses,panes])assert.equal(m.material.transparent,!done)
    // What lies behind keeps its place among the solid things, and is blended there.
    for(const m of [image,sky,paneImage]){assert.equal(m.material.transparent,false);assert.equal(m.material.blending,done?NormalBlending:CustomBlending)}
    for(const m of [image,paneImage])assert.equal(m.material.depthWrite,done)
    assert.equal(sky.material.depthWrite,false)
  }
  // Nothing of this makes three.js build a shader anew while the film plays.
  const versions=()=>[...all,town.twin].map(m=>m.material.version).join(),before=versions()
  let old=0
  for(let t=-1.6;t<=0;t+=1/60){
    set(t);const much=there(houses)
    if(t===-1.6)assert.equal(much,0)
    assert.ok(much>=old&&much-old<.03,'a step at '+t);old=much;right(t,much)
  }
  assert.equal(old,1)
  // Backwards, or after a jump, it is the same.
  for(const [t,much] of [[-.3,1],[-1.05,.5],[-1.6,0],[3,1],[-1.05,.5]]){set(t);right(t,much)}
  assert.equal(versions(),before);for(const m of [houses,panes])assert.ok(m.material.side!==DoubleSide||m.material.forceSinglePass)
  for(const k of ['polygonOffset','polygonOffsetFactor','polygonOffsetUnits'])assert.equal(town.twin.material[k],houses.material[k],k)
  assert.equal(town.twin.layers.mask,houses.layers.mask)
  town.dispose();windows.dispose()
})
