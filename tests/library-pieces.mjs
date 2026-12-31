import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {createServer} from 'vite'
import {building,Library} from '../src/september/library.ts'

// Everything a scene is made of, without the names three.js gives at random.
const plain=v=>v===undefined?v:JSON.parse(JSON.stringify(v))
const numbers=a=>a&&{kind:a.array.constructor.name,size:a.itemSize,count:a.count,array:a.array}
function material(m){
  const {uuid,name,uniforms,...rest}=m
  const own=Object.fromEntries(Object.entries(rest).filter(([k,v])=>k[0]!=='_'&&typeof v!=='function'))
  return {...plain(own),uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,{value}])=>[k,value?.isTexture?'texture':plain(value)]))}
}
function contents(scene){
  const all=[],materials=[]
  scene.traverse(o=>{
    o.updateMatrix()
    if(!o.geometry)return all.push([o.type])
    if(!materials.includes(o.material))materials.push(o.material)
    const g=o.geometry
    all.push([o.type,o.parent.type,o.matrix.elements,o.visible,o.frustumCulled,o.renderOrder,o.count,g.type,g.instanceCount,g.drawRange,
      numbers(g.index),Object.entries(g.attributes).map(([k,a])=>[k,a.isInstancedBufferAttribute,numbers(a)]),numbers(o.instanceMatrix),materials.indexOf(o.material)])
  })
  return {all,materials:materials.map(material)}
}
// Uniforms that several materials share must stay the same objects.
const shared=scene=>{
  const seen=[]
  scene.traverse(o=>{if(o.material)for(const [k,u] of Object.entries(o.material.uniforms)){let i=seen.indexOf(u);if(i<0)i=seen.push(u)-1;(shared.out??=[]).push(k+i)}})
  return shared.out.splice(0)
}
const book={width:1,height:1}

test('The library is the same whether it is built in pieces or whole',()=>{
  const work=building(book),times=[]
  let step
  do{const a=performance.now();step=work.next();times.push(performance.now()-a)}while(!step.done)
  const one=new Library(book,step.value),two=new Library(book)
  for(const i of [0,1]){
    const a=one.views[i][0],b=two.views[i][0]
    assert.ok(contents(a).all.length>2)
    assert.deepEqual(contents(a),contents(b))
    assert.deepEqual(shared(a),shared(b))
  }
  // The portal in the floor and the portal by itself share one shape.
  const shape=l=>l.views[0][0].children[0].geometry===l.views[1][0].children[0].geometry
  assert.ok(shape(one)&&shape(two))
  assert.ok(times.length>15,times.length+' pieces')
})

test('No piece is a large part of the whole',()=>{
  // The best of several runs, and only the time this thread was at work itself: other programs share
  // this computer, and waiting for them would count as part of a piece.
  // The library of the run before is cleared away first, or the next one's first piece pays for it.
  setFlagsFromString('--expose-gc')
  const best=[],clear=runInNewContext('gc'),own=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}
  for(let k=0;k<7;k++){
    clear()
    const work=building(book)
    for(let i=0,done=false;!done;i++){const a=own();done=work.next().done;best[i]=Math.min(best[i]??1e9,own()-a)}
  }
  const sum=best.reduce((a,b)=>a+b)
  assert.ok(Math.max(...best)<sum/4,best.map(x=>x.toFixed(1)).join(' '))
})

// The film's own classes, as Vite hands them to the page. What they paint on is a stand-in.
Object.assign(globalThis,{location:{search:''},HTMLImageElement:class{},Path2D:class{moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} arc(){} ellipse(){} rect(){} roundRect(){} addPath(){} closePath(){}},DOMMatrix:class{},
  document:{baseURI:'http://film/',querySelector:()=>null,createElement:()=>({getContext:()=>null,style:{}})}})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {September}=await server.ssrLoadModule('/src/september/reel.ts')

test('The scene before takes the library in those same pieces, and stops when somebody jumps ahead',()=>{
  const pieces=[...building(book)].length
  const begin=()=>{
    const got=[],film={a:{stack:book},proof:undefined,feature(library){got.push(library);return {*steps(){}}}}
    return {got,film,steps:September.prototype.steps.call(film)}
  }
  const one=begin(),all=[...one.steps].length
  assert.ok(all>=pieces,all+' steps for '+pieces+' pieces')
  assert.ok(contents(one.got[0].views[0][0]).all.length>2)
  // A jump has made the whole scene in the meantime. Nobody needs a second library.
  const two=begin();for(let i=0;i<9;i++)two.steps.next()
  two.film.proof={}
  assert.ok([...two.steps].length<4);assert.deepEqual(two.got,[undefined])
})
