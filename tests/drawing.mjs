import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {dirname,resolve} from 'node:path'

// The paused picture drawn once more (src/overture/drawing). How it looks and that the film's own
// picture is the same afterwards is for a browser: tools/check-controls.mjs, `drawing`.
class Matrix{constructor(a=1,b=0,c=0,d=1,e=0,f=0){Object.assign(this,{a,b,c,d,e,f})}}
class Page{
  constructor(canvas){this.canvas=canvas;this.said=[];this.colour='#000'}
  get fillStyle(){return this.colour}
  set fillStyle(v){this.colour=v}
  fillRect(...a){this.said.push(['fillRect',this.colour,...a])}
  clearRect(...a){this.said.push(['clearRect',...a])}
  drawImage(...a){this.said.push(['drawImage',...a])}
  getTransform(){return new Matrix}
  getLineDash(){return []}
  measureText(){return {width:1}}
  createLinearGradient(){}
}
class Canvas{
  #w=300;#h=150
  get width(){return this.#w} set width(v){this.#w=v}
  get height(){return this.#h} set height(v){this.#h=v}
  getContext(){return this.c??=new Page(this)}
}
Object.assign(globalThis,{CanvasRenderingContext2D:Page,HTMLCanvasElement:Canvas,HTMLElement:Canvas,DOMMatrix:Matrix,document:{createElement:()=>new Canvas}})
const {record,without,wipes,Paint,State,Card,CardDraw}=await import('../src/overture/drawing/tape.ts')
const shape=()=>JSON.stringify([Page.prototype,Canvas.prototype].map(p=>Object.entries(Object.getOwnPropertyDescriptors(p)).map(([n,d])=>[n,String(d.value??''),String(d.set??'')])))

test('writes down what the film paints, in its order, and lets it paint',()=>{
  const root=new Canvas,layer=new Canvas,before=shape()
  const tape=record(root,()=>{
    const c=layer.getContext();c.clearRect(0,0,300,150);c.fillStyle='#f00';c.fillRect(1,2,3,4);c.measureText('no')
    root.getContext().drawImage(layer,0,0)
  })
  assert.deepEqual(tape.calls.map(c=>[c.kind,c.name]),[[Paint,'clearRect'],[State,'fillStyle'],[Paint,'fillRect'],[Paint,'drawImage']])
  assert.equal(tape.sheets[tape.root].canvas,root)
  // The layer is known where it is laid down, and one that was wiped first needs no copy.
  assert.equal(tape.sheets[tape.calls[3].from].canvas,layer);assert.equal(tape.sheets[tape.calls[3].from].before,undefined)
  assert.deepEqual(layer.c.said,[['clearRect',0,0,300,150],['fillRect','#f00',1,2,3,4]])
  assert.equal(shape(),before)
})
test('the browser’s own calls are back, even when the film fails halfway',()=>{
  const root=new Canvas,before=shape()
  assert.throws(()=>record(root,()=>{root.getContext().fillRect(0,0,1,1);throw Error('film')}),/film/)
  assert.equal(shape(),before)
})
test('a wipe counts as one only if nothing is left',()=>{
  const sheet={width:200,height:100}
  assert.ok(wipes(new Matrix,[0,0,200,100],sheet));assert.ok(wipes(new Matrix(2,0,0,2),[0,0,100,50],sheet))
  assert.ok(!wipes(new Matrix(2,0,0,2),[0,0,99,50],sheet));assert.ok(!wipes(new Matrix(1,.1,0,1),[0,0,900,900],sheet));assert.ok(!wipes(new Matrix(1,0,0,1,5),[0,0,200,100],sheet))
})
test('what the film threw away takes everything along that was done with it',()=>{
  const lost={},kept={},call=(kind,name,...args)=>({kind,on:0,name,args,from:-1})
  const list=[call(Card,'bindFramebuffer',36160,lost),call(Card,'drawBuffers',[1]),call(CardDraw,'drawArrays',4,0,3),
    call(Card,'bindFramebuffer',36160,kept),call(CardDraw,'drawArrays',4,0,6),
    call(Card,'useProgram',lost),call(Card,'uniform1f',{},1),call(CardDraw,'drawArrays',4,0,9),call(Card,'useProgram',kept),call(Card,'uniform1f',{},2)]
  assert.deepEqual(without(list,new Set([lost])),[list[3],list[4],list[8],list[9]])
  assert.equal(without(list,new Set),list)
})
test('nobody has the drawing before asking for it',()=>{
  const seen=new Set(),todo=['src/december/player.ts','src/december/controls.ts'].map(f=>resolve(f))
  for(let file;file=todo.pop();){
    if(seen.has(file)||!existsSync(file))continue
    seen.add(file)
    for(const [,types,from] of readFileSync(file,'utf8').matchAll(/^(?:import|export)\s+(type\s)?[^'"]*?from\s*['"](\.[^'"]+\.ts)['"]/gm))if(!types)todo.push(resolve(dirname(file),from))
  }
  assert.ok(seen.has(resolve('src/overture/drawing/offer.ts')))
  for(const name of ['show','tape','reel','settings'])assert.ok(!seen.has(resolve('src/overture/drawing/'+name+'.ts')),name)
})
