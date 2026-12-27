import test from 'node:test'
import assert from 'node:assert/strict'

class Path{
  constructor(d){
    // The outline of an ear in overture/face.ts.
    if(typeof d==='string'&&d.startsWith('M-44 -18'))this.ear=d.match(/-?\d+ -?\d+/g).map(s=>s.split(' ').map(Number))
  }
  ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} rect(){} arc(){} addPath(){}
}
// Some outlines are made as the files load.
globalThis.Path2D=Path
const {drawNight}=await import('../src/march/night.ts')

// A pen that keeps its transform and writes down, in order, when it paints
// Skunky, the dark over the room and whatever is on the glass of the screen.
const middle=[284+.48*503,132+.48*369],glowing=182*.48
function pen(log){
  let m=[1,0,0,1,0,0],glass=0
  const kept=[],turn=([g,h,i,j,k,l])=>{const [a,b,c,d,e,f]=m;m=[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]}
  const mark=what=>{if(glass)what='glass';if(what)log.push({what})}
  return new Proxy({globalAlpha:1,canvas:{},
    save(){kept.push([m,glass])},restore(){[m,glass]=kept.pop()},
    translate(x,y){if(x===middle[0]&&y===middle[1])glass=1;turn([1,0,0,1,x,y])},
    scale(x,y){turn([x,0,0,y,0,0])},rotate(r){turn([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0])},
    transform(...n){turn(n)},setTransform(...n){m=n},resetTransform(){m=[1,0,0,1,0,0]},
    getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},measureText:()=>({width:1}),
    drawImage(image){mark(image.who);if(image.who==='crt')log.room=[...m]},
    fillRect(){mark(this.fillStyle==='#111c23'&&m[0]===1&&'dark')},
    fill(path){mark(path?.ear&&'skunky');if(path?.ear)log.at(-1).ear=path.ear.map(([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]])},
    stroke(){mark()},fillText(){mark()}
  },{get:(o,k)=>k in o?o[k]:()=>String(k).startsWith('create')?{addColorStop(){}}:undefined})
}
const who=name=>({who:name,width:820,height:820})
const paints={head:who('skunky'),tail:who('skunky'),torso:who('skunky')}
function night(t,w,h,low=false){
  const log=[]
  drawNight(pen(log),w,h,t,low,paints,who('window'),who('crt'),who('skunky'))
  return log
}
const shapes=[[1920,1080],[1376,970],[970,1322],[390,844]]

test('Skunky is in front of the screen and of everything that is on its glass',()=>{
  for(const [w,h] of shapes)for(let frame=-12;frame<540;frame+=6){
    const order=night(frame/60,w,h).map(v=>v.what),at=frame/60+' s, '+w+'x'+h
    assert.ok(order.includes('glass')&&order.includes('skunky'),at)
    assert.ok(order.lastIndexOf('glass')<order.indexOf('skunky'),'the glass is painted over him at '+at)
    assert.ok(order.indexOf('crt')<order.indexOf('glass'),at)
  }
  for(const s of [0,6]){
    const order=night(s,390,844,true).map(v=>v.what)
    assert.ok(order.lastIndexOf('glass')<order.indexOf('skunky'),'the still picture')
  }
})

test('While the windmill shines through the dark, his ears are clear of the glass and its glow',()=>{
  for(const [w,h] of shapes)for(let frame=-60;frame<-12;frame++){
    const log=night(frame/60,w,h),order=log.map(v=>v.what),at=frame/60+' s, '+w+'x'+h
    assert.ok(order.lastIndexOf('skunky')<order.indexOf('dark')&&order.indexOf('dark')<order.indexOf('glass'),at)
    // Picture to room: the monitor is drawn at 284 with .48 of its size.
    const [k,,,,e]=log.room,ears=log.flatMap(v=>v.ear??[])
    assert.equal(ears.length>10,true)
    for(const [x] of ears)assert.ok((x-e)/(k/.48)+284>middle[0]+glowing,'an ear reaches the glass at '+at+': '+((x-e)/(k/.48)+284))
  }
})
