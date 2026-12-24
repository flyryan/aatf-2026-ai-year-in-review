import test from 'node:test'
import assert from 'node:assert/strict'
import {rand} from '../src/stage/math.ts'

Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
globalThis.Path2D=class{ellipse(...a){this.oval=a}}
for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath'])Path2D.prototype[k]=()=>{}
// A context that keeps its state, as a real one does, and tells what is drawn.
function pen(o,seen){
  const kept=[],state={clips:[],globalAlpha:1,globalCompositeOperation:'source-over',...o}
  return new Proxy(state,{get:(_,k)=>{
    if(k==='save')return ()=>kept.push({...state,clips:[...state.clips]})
    if(k==='restore')return ()=>Object.assign(state,kept.pop())
    if(k==='clip')return p=>state.clips.push(p)
    if(k in state)return state[k]
    return (...a)=>{seen?.(k,a,state);return k.startsWith('create')?{addColorStop(){}}:undefined}
  }})
}
const {room}=await import('../src/opus/room.ts')
globalThis.document={createElement:()=>({getContext(){return pen({canvas:this})}})}
const art=new Proxy({},{get:(_,k)=>({naturalWidth:2400,name:k})})
const shapes=[
  {name:'wide',w:1916,h:1203,frame:{x:560,y:290,width:760},pane:[[175,-90],[770,-90],[770,250],[175,285]]},
  {name:'the whole desk',w:1920,h:1080,frame:{x:454,y:340.5,width:1358,desk:true},pane:[[-36,-60],[880,-60],[880,400],[-36,470]]},
  {name:'upright',w:900,h:1600,frame:{x:664,y:262,width:450},pane:[[344,-520],[860,-520],[860,330],[344,390]]}
]
// How far a point lies inside a shape whose corners run clockwise.
const inside=(pane,x,y)=>Math.min(...pane.map(([a,b],i)=>{
  const [c,d]=pane[(i+1)%pane.length],n=Math.hypot(c-a,d-b)
  return ((c-a)*(y-b)-(d-b)*(x-a))/n
}))

// All 79 of them, whether they show or not.
const every=t=>Array.from({length:79},(_,j)=>{
  const i=j+1,s=rand(i*3),mod=(v,m)=>(v%m+m)%m,r=.5+1.5*s
  return [mod(rand(i)*640+9*Math.sin(t*.5+s*44),640)+180,mod(rand(i*58)+t*(.02+.03*s),1)*820-430,r]
})

test('the lights outside keep to the window, and only those at its edge pay for the clip',()=>{
  for(const {name,w,h,frame,pane} of shapes){
    let drawn=0,clipped=0
    for(let t=0;t<56;t+=.7){
      const lights=[]
      room(pen({canvas:{width:w,height:h}},(k,[p],{clips,fillStyle})=>{if(k==='fill'&&fillStyle==='#caedff')lights.push([...p.oval.slice(0,3),clips.length])}),art,frame,t,undefined,0)
      for(const [x,y,r,clip] of lights){
        const free=inside(pane,x,y)-r
        assert.ok(clip||free>0,`${name} ${t}: a light at ${x}, ${y} shows on the frame`)
        drawn++;clipped+=clip
      }
      const due=every(t).filter(([x,y,r])=>inside(pane,x,y)>-r)
      assert.deepEqual(lights.filter(([x,y,r])=>inside(pane,x,y)>-r).map(l=>l.slice(0,3)),due,`${name} ${t}: a light is missing`)
    }
    assert.ok(drawn>0&&clipped<drawn*.1,`${name}: ${clipped} of ${drawn} lights are clipped`)
  }
})

test('in Safari the light from the desk on his face is a picture',()=>{
  const seen=[]
  const c=pen({canvas:{width:1916,height:1203}},(k,a,{globalCompositeOperation:mode})=>{if(mode==='soft-light')seen.push(k)})
  const gaze={look:0,down:0,blink:0,wide:0,glint:0,smile:.5,snap:0,quirk:0}
  room(c,art,shapes[0].frame,3,{x:0,y:0,turn:0,breath:0,tail:0,gaze,warm:.5,cool:.2},0)
  assert.deepEqual(seen.filter(k=>/^(draw|fill)/.test(k)),['drawImage','drawImage'])
})
