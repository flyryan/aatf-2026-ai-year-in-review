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
const {same,compare}=await import('../src/overture/drawing/same.ts')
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
test('a rim may be rounded differently, but a stroke, a dot or a place may not be wrong',()=>{
  const paper=[250,238,214],teal=[40,100,101],brown=[188,133,76],pale=[196,180,150]
  // Shapes on paper. Their rims are measured at eight times eight places in each dot of the picture,
  // or, for `rough` ones, at four times four that lie a little to the side.
  const paint=(w,h,shapes,rough)=>{
    const data=new Uint8ClampedArray(w*h*4).map((_,i)=>[...paper,255][i%4])
    for(const {inside,ink,box:[l,t,r,b],round} of shapes){
      const fine=rough&&round?4:8,off=rough&&round?.2:0
      for(let y=Math.floor(t)-1;y<b+1;y++)for(let x=Math.floor(l)-1;x<r+1;x++){
        let n=0;for(let j=0;j<fine;j++)for(let i=0;i<fine;i++)n+=inside(x+(i+.5)/fine+off,y+(j+.5)/fine+off)
        if(n)for(let k=0,at=(y*w+x)*4;k<3;k++)data[at+k]+=(ink[k]-data[at+k])*n/fine**2
      }
    }
    return (top,rows)=>data.subarray(top*w*4,(top+rows)*w*4)
  }
  const disc=(x,y,r,ink=teal)=>({ink,round:true,box:[x-r,y-r,x+r,y+r],inside:(a,b)=>(a-x)**2+(b-y)**2<r*r})
  const bar=(x,y,w,h,ink=brown)=>({ink,box:[x,y,x+w,y+h],inside:(a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h})
  const w=1280,h=720,dots=Array.from({length:14},(_,i)=>disc(40.3+i*40,255.6+i*.4,4.6)),rule=bar(60,99.7,400,1.2),seven=bar(300,140,60,80),
    // So pale that only the colours beside them tell that they are missing.
    faint=[bar(60,320.3,300,1.2,pale),disc(420.4,320.2,4.6,pale)],film=paint(w,h,[rule,seven,...faint,...dots])
  const drawn=(...shapes)=>paint(w,h,shapes,true),told=other=>[same(other,film,w,h),compare(other,film,w,h)]
  const [fine,rims]=told(drawn(rule,seven,...faint,...dots))
  // More than the few that may differ in any way, and all of them rims.
  assert.ok(rims.values>w*h/20000&&rims.rims>0&&!rims.strays,JSON.stringify(rims));assert.ok(fine)
  const wrong={
    'a thin stroke is missing':[seven,...faint,...dots],
    'a small dot is missing':[rule,seven,...faint,...dots.slice(1)],
    'a pale thin stroke is missing':[rule,seven,faint[1],...dots],
    'a pale small dot is missing':[rule,seven,faint[0],...dots],
    'a pale dot lies 2 dots further':[rule,seven,faint[0],disc(422.4,320.2,4.6,pale),...dots],
    'a dot lies 2 dots further':[rule,seven,...faint,disc(42.3,255.6,4.6),...dots.slice(1)],
    'a block lies 1 dot further':[rule,bar(301,140,60,80),...faint,...dots],
    'a block lies 2 dots further':[rule,bar(302,140,60,80),...faint,...dots],
    'a thin stroke lies 2 dots lower':[bar(60,101.7,400,1.2),seven,...faint,...dots]}
  for(const [what,shapes] of Object.entries(wrong)){
    const [passes,count]=told(drawn(...shapes));assert.equal(passes,false,what+' '+JSON.stringify(count))
    // It makes no difference where one strip ends and the next begins.
    for(const strip of [7,100])assert.deepEqual(compare(drawn(...shapes),film,w,h,strip),count)
  }
  // Rims all over the picture are too many, even if each of them could be one.
  const many=[0,1,2].flatMap(n=>dots.map((_,i)=>disc(40.3+i*40,400.6+n*40,4.6)));assert.equal(same(drawn(...many),paint(w,h,many),w,h),false)
})
