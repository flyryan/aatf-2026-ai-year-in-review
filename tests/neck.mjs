import test from 'node:test'
import assert from 'node:assert/strict'
import {spectator} from '../src/june/desk.ts'
import {june,deskAt} from '../src/june/timing.ts'
import {compass} from '../src/may/compass.ts'

// Remember where the torso and the head were drawn, on a pen that keeps
// its transform like a canvas does.
const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]
const on=([a,b,c,d,e,f],x,y)=>[a*x+c*y+e,b*x+d*y+f]
function under([a,b,c,d,e,f],x,y){
  const n=a*d-b*c
  return [(d*(x-e)-c*(y-f))/n,(a*(y-f)-b*(x-e))/n]
}
function pen(seen){
  let m=[1,0,0,1,0,0]
  const kept=[],turn=n=>{m=times(m,n)}
  return new Proxy({globalAlpha:1,canvas:{},
    save(){kept.push(m)},restore(){m=kept.pop()},
    translate(x,y){turn([1,0,0,1,x,y])},scale(x,y){turn([x,0,0,y,0,0])},transform(...n){turn(n)},
    rotate(r){turn([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0])},
    setTransform(...n){m=n},getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},
    drawImage(image){seen?.(image,m)}
  },{get:(o,k)=>k in o?o[k]:()=>k.startsWith('create')?{addColorStop(){}}:undefined})
}
const character=Object.fromEntries(['head','tail','torso'].map(name=>[name,{name}]))
const art={character,cheek:{},study:{},walnut:{},grasp:{}}

// In the opening his head turns at 643,358 to 372 on the torso drawing, inside
// the scarf. Above that, his chin floats and the bandana hangs on his chest.
test('His head turns in the neck of his scarf, at the size of his body, when he props it on his paws',t=>{
  const previous={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  globalThis.Path2D=class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){}}
  globalThis.document={createElement:()=>{const q=pen();return {getContext:()=>q}}}
  const check=(name,draw)=>{
    let torso,head
    draw(pen((image,m)=>{if(image===character.torso)torso=m;if(image===character.head)head=m}))
    assert.ok(torso&&head,name)
    const [u,v]=under(torso,...on(head,410,768)),x=459+.442*u,y=234+.471*v
    assert.ok(Math.abs(x-643)<9&&y>357&&y<373,name+': head at '+x.toFixed(1)+','+y.toFixed(1))
    const size=Math.hypot(head[0],head[1])/.409*.442/Math.hypot(torso[0],torso[1])
    assert.ok(size>.97&&size<1.03,name+': head '+size.toFixed(3)+' of his body')
  }
  for(let at=june.launch-.85;at<june.stripe-.6;at+=1/24)check('the train at '+at.toFixed(2),c=>spectator(c,art,deskAt(at),false))
  for(let at=june.silicon-3.75;at<june.signals;at+=1/12)check('the chip at '+at.toFixed(2),c=>spectator(c,art,at-june.silicon,false,true))
  for(let at=0;at<5.2;at+=1/24)check('the compass at '+at.toFixed(2),c=>compass(c,1920,1080,at,false,art))
  check('the train, reduced',c=>spectator(c,art,deskAt(june.launch),true))
  check('the compass, reduced',c=>compass(c,1920,1080,2,true,art))
})
