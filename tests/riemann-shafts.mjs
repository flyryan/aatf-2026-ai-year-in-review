import test from 'node:test'
import assert from 'node:assert/strict'
import {LightCard} from '../src/riemann/lightcard.ts'
import {Lights} from '../src/riemann/lightfield.ts'
import {rays,shaftCount,start} from '../src/riemann/shafts.ts'
import {view} from '../src/riemann/light.ts'
import {Airborne,Crossing} from '../src/riemann/city.ts'

// Counts what a canvas is asked to paint, and with which way of laying it over.
function screen(){
  const log=[],c={log,globalAlpha:1,globalCompositeOperation:'source-over',saved:[]}
  for(const name of ['fill','stroke','drawImage','fillRect'])c[name]=(...a)=>{log.push([name,c.globalCompositeOperation,c.globalAlpha,a])}
  c.save=()=>c.saved.push([c.globalAlpha,c.globalCompositeOperation])
  c.restore=()=>{[c.globalAlpha,c.globalCompositeOperation]=c.saved.pop()}
  c.createLinearGradient=()=>({addColorStop(){}})
  for(const name of ['translate','rotate','beginPath','moveTo','lineTo','closePath'])c[name]=()=>{}
  return c
}
function card(){
  const drawn=[],sent=[],canvas={width:300,height:150}
  const gl=new Proxy({canvas,isContextLost:()=>false,drawArraysInstanced:(...a)=>drawn.push(a),bufferSubData:(_,__,numbers)=>sent.push([...numbers])},{get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z]/.test(k)?k:()=>({})})
  const own=new LightCard(gl)
  own.shaft={program:{},at:name=>name};own.turns=own.round={};own.lit=true
  return {own,drawn,sent,canvas}
}
const moment=[700,450,6000,104.4,.73,.1]

test('With a graphics card all shafts of the rose window come over the picture in one go',()=>{
  const lights=new Lights(),c=screen(),{own,drawn,sent,canvas}=card(),v=view(2015,1265)
  lights.card=own
  lights.shafts(c,v,...moment)
  assert.equal(c.log.length,1)
  const [name,over,alpha,at]=c.log[0]
  assert.deepEqual([name,over,alpha],['drawImage','screen',1])
  assert.deepEqual(at.slice(1,5),[0,0,2015,1265])
  assert.ok(Math.abs(at[7]-v.w)<1e-9&&Math.abs(at[8]-v.h)<1e-9)
  assert.deepEqual(drawn,[['TRIANGLES',0,12,shaftCount]])
  assert.deepEqual([canvas.width,canvas.height],[2015,1265])
  // On a turned device it turns too, and doesn't grow in both directions.
  lights.shafts(c,view(1265,2015),...moment);assert.deepEqual([canvas.width,canvas.height],[1265,2015])
  // A small picture leaves room for the sheet of the lights, which has more dots than that. Otherwise the
  // two would give the canvas another size in every picture.
  const small=view(390,844),room=[Math.round(small.w*.82),Math.round(small.h*.82)]
  lights.shafts(c,small,...moment);assert.deepEqual([canvas.width,canvas.height],room);assert.ok(room[0]>390)
  // Direction, strength, slope and line of each are those of the shafts that are drawn as paths.
  rays(104.4,.73).forEach(({angle,half,tip,strength,width},i)=>{
    const [x,y,s,,slope,w]=sent[0].slice(6*i,6*i+6)
    assert.ok(Math.abs(Math.atan2(y,x)-Math.atan2(Math.sin(angle+.1),Math.cos(angle+.1)))<1e-5)
    assert.ok(Math.abs(s-strength)<1e-6&&Math.abs(w-width)<1e-6&&Math.abs(slope*(tip-start)-half)<1e-6)
  })
})

test('Without one, or after it was lost, they are drawn one by one, and nothing is drawn without light',()=>{
  const lights=new Lights(),c=screen(),{own}=card(),v=view(1280,720),each=()=>c.log.splice(0).filter(([,over])=>over==='screen').map(l=>l[0])
  lights.card=null;lights.shafts(c,v,...moment)
  assert.deepEqual(each(),Array.from({length:shaftCount},()=>['fill','stroke']).flat())
  lights.card=own;own.gl.isContextLost=()=>true;lights.shafts(c,v,...moment)
  assert.equal(each().length,2*shaftCount)
  lights.shafts(c,v,700,450,6000,104.4,0,.1);assert.equal(c.log.length,0)
})

test('Whoever comes when the lights are over gets the card for the shafts alone, one step a picture, and gives it back',()=>{
  const {make}=LightCard,log=[],v=view(1280,720)
  let refuse=false,made=0
  LightCard.make=()=>{
    if(refuse)return
    const {own}=card();made++;own.lit=false
    own.build=()=>assert.fail('nobody needs the lights any more')
    own.open=function*(){log.push('compile');yield;log.push('wait');yield;log.push('there');own.lit=true}
    own.dispose=()=>log.push('given back')
    return own
  }
  try{
    const lights=new Lights(),picture=t=>{const c=screen();lights.shafts(c,v,700,450,6000,t,.73,.1);return c.log.length>1?'one by one':'at once'}
    // While the lights are there, they see to the card themselves.
    assert.equal(picture(90),'one by one');assert.equal(made,0)
    assert.deepEqual([100,100.1,100.2,100.3,100.4,100.5].map(picture),[...Array(4).fill('one by one'),'at once','at once'])
    assert.deepEqual([made,log.splice(0)],[1,['compile','wait','there']])
    lights.rest();lights.rest();assert.deepEqual(log.splice(0),['given back'])
    assert.equal(picture(101),'one by one');assert.equal(made,2)
    // One that has the lights as well stays with the scene.
    lights.building=(function*(){})();lights.rest();assert.deepEqual(log.splice(0),[])
    // A refusal is final until kept.ts says otherwise.
    const none=new Lights();refuse=true
    for(const t of [100,100.1,100.2])none.shafts(screen(),v,700,450,6000,t,.73,.1)
    assert.equal(none.card,null);none.rest()
  }finally{LightCard.make=make}
})

test('The city makes its canvas and its layers before it is seen, one a picture, and again on a turned device',()=>{
  const log=[],size={width:288,height:162}
  const city={canvas:size,mirror:{width:150,height:85,setSize(w,h){this.width=w;this.height=h;log.push('mirror '+w+'x'+h)}},shutter:{resize:(_,w,h)=>log.push('shutter '+w+'x'+h)},
    renderer:{getContext:()=>({isContextLost:()=>false}),setSize(w,h){size.width=w;size.height=h;log.push('canvas '+w+'x'+h)},setRenderTarget(){},clear(){}}}
  globalThis.document={createElement:()=>({getContext:()=>({})})}
  const airborne=Object.assign(Object.create(Airborne.prototype),city,{render:()=>{log.push('whole')}}),film=new Crossing({}),pictures=v=>Array.from({length:5},()=>{const n=log.length;film.widen(v,104.4);return log.slice(n)})
  film.city=airborne
  assert.deepEqual(pictures(view(2015,1265)),[['canvas 2015x1265'],['mirror 1048x658','shutter 2015x1265'],['whole'],[],[]])
  assert.deepEqual(pictures(view(1265,2015)),[['canvas 1265x2015'],['mirror 658x1048','shutter 1265x2015'],['whole'],[],[]])
  // While its shaders are being made, and without a graphics card, there is nothing to do.
  film.construction={};size.width=1;assert.deepEqual(pictures(view(2015,1265)).flat(),[])
  film.construction=film.city=undefined;assert.deepEqual(pictures(view(2015,1265)).flat(),[])
})
