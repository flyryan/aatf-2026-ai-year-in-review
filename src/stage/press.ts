import {dialAssembly, elapsed, fullHours} from './fermat-clock.ts'
import * as T from 'three'
import { PI, cos, group, sin, type Designer, type SetDesign } from './set.ts'
import {type Frame} from './frame.ts'
import { mix, out, pop, rand, sat, smooth, sprint, TAU } from './math.ts'
import { Casting, lacquer, printSurface } from './press-casting.ts'
import { machine, starburst } from './press-machine.ts'
export { city } from './press-city.ts'

const dark=0x071528,brass=0xe69730
const jade=0x00968f,white=0xffedc7
const feedY=-1.06,feedScale=2.35/fullHours

// One 24-hour band on each division of continuous-feed stationery. The texture
// follows the moving paper rather than scaling with it as it leaves the mouth.
function stationery(set:SetDesign) {
  const {c,map}=printSurface(set,768,1760)
  const colour='#bb3832'
  const shade=c.createLinearGradient(0,0,768,0)
  for(const [p,s] of [[0,'#e0ae73'],[.06,'#ffeec4'],[.5,'#fff7db'],[.92,'#ffeec4'],[1,'#e4bd8c']] as const)shade.addColorStop(p,s)
  c.fillStyle=shade;c.fillRect(0,0,768,1760)
  for(let i=0;i<5200;i++){
    c.fillStyle=i%2?'#75492a15':'#ffffff66'
    c.fillRect(rand(i)*768,rand(i+92)*1760,1+rand(44*i)*4,1.5)
  }
  c.fillStyle=colour
  for(const x of [64,701])c.fillRect(x,0,3,1760)
  c.textAlign='center';c.textBaseline='middle';c.font='bold 75px Ticker, monospace'
  for(let i=0;i<11;i++){
    const y=i*160
    c.fillStyle=colour;c.fillText(String(11-i).padStart(2,'0'),158,y+82)
    for(let j=0;j<24;j++){
      c.fillStyle=j%6===0?'#152c47':'#263f55b0'
      c.fillRect(246+j*17,y+44,j%6===0?9:5,j%6===0?76:51)
    }
    c.fillStyle='#7f381b61'
    for(let x=1;x<768;x+=27)c.fillRect(x,y,17,4)
    c.fillStyle='#7650233b';c.fillRect(0,y+153,768,7)
    for(const x of [34,735])for(let j=0;j<3;j++){
      c.save()
      c.globalCompositeOperation='destination-out'
      c.beginPath();c.arc(x,y+25+53*j,13,0,TAU);c.fillStyle='#000';c.fill()
      c.restore()
    }
  }
  return new T.MeshPhongMaterial({map,side:T.DoubleSide,alphaTest:.4,shininess:7,specular:0x0a0706})
}

function receipt(set:SetDesign,parent:T.Group,metal:T.Material) {
  const paper=group(parent,0,feedY,-.201)
  const nx=8,ny=88
  const geo=new T.PlaneGeometry(1,1,nx,ny)
  const verts=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  const tape=set.obj(paper,geo,stationery(set))
  tape.frustumCulled=false
  const end=group(paper)
  const die=new Casting()
  die.pin(dark,0,0,0,.318,.052)
  die.ring(brass,0,0,.035,.289,.035)
  die.pin(jade,0,0,.038,.268,.056)
  die.box(white,-.089,-.028,.089,.081,.18,.04,.016,PI/4)
  die.box(white,.049,.017,.089,.081,.32,.04,.016,-.754)
  const seal=set.obj(end,die.geometry(),metal)
  const burst=starburst(set,end,0xffed91)
  let parkedAt=-1
  return (hours:number,t:number,finished:number)=>{
    if(parkedAt===hours&&finished>.57)return
    parkedAt=finished>.57?hours:-1
    const d=hours*feedScale
    const moving=1-smooth(0,.55,finished)
    const offset=sin(t*7)*.064*moving
    tape.visible=d>.0001
    for(let j=0;j<=ny;j++){
      const v=j/ny
      const falloff=sin(v*PI)
      for(let i=0;i<=nx;i++){
        const u=i/nx,k=i+j*(nx+1)
        const x=(u-.5)*2.34+v*v*offset
        const y=-v*d
        const z=.051*sin(y*4.8-t*3)*falloff*moving
          +.053*sin(y*4.3)*falloff+.052*(u-.5)**2+.08*v**9
        verts.setXYZ(k,x,y,z)
        uv.setY(k,(1-v)*hours/fullHours)
      }
    }
    geo.computeVertexNormals()
    verts.needsUpdate=uv.needsUpdate=true
    end.visible=finished>=0
    end.position.set(offset,-d-.075,.12)
    seal.scale.setScalar(pop(sat(finished/.21)))
    seal.rotation.z=.1*sin(t*12)*moving
    burst(finished/.56)
  }
}

function proofClock(set:SetDesign,parent:T.Group,metal:T.Material) {
  const dial=dialAssembly(set,parent,metal)
  const press=machine(set,parent,metal)
  const paper=receipt(set,parent,metal)
  press.chassis.position.set(0,-.298,-.652)
  press.chassis.scale.setScalar(1.23)
  return (f:Frame)=>{
    const state=elapsed(f)
    const {hours,t,finish,phase,november,label,flip}=state
    const stopped=finish>=0
    const kick=phase==='reset'?0:stopped?1-smooth(0,.32,finish):1
    // Keep the same physical scale as the hand returns to zero. The roller
    // and paper run in reverse with it and the month changes at the stop.
    dial(state)
    press.update(hours/24,label,t,stopped,kick,november,flip)
    paper(hours,finish<0?hours/30:t,finish)
  }
}

function ticket(set:SetDesign,n:number) {
  const {c,face}=printSurface(set,336,448)
  c.fillStyle='#ffeec9';c.fillRect(0,0,336,448)
  c.fillStyle='#fffbdf';c.fillRect(10,7,314,426)
  c.fillStyle='#d53036';c.fillRect(23,24,290,12)
  c.fillStyle='#1b2d45';c.font='400 111px Display, sans-serif';c.textBaseline='middle'
  c.fillText(String(n+1).padStart(2,'0'),28,109)
  c.fillStyle='#d53036'
  for(let i=0;i<12;i++)c.fillRect(166+i*12,78,rand(i+n*110)*7+2,68)
  c.fillStyle='#1b2d4580'
  for(let i=0;i<4;i++)c.fillRect(35,189+i*26,140+rand(n*11+i)*121,10)
  for(let x=9;x<336;x+=21)c.fillRect(x,313,13,4)
  c.fillStyle='#8e5f3a'
  for(let i=0;i<24;i++)c.fillRect(32+i*11,350,3+rand(72*i)*5,48)
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  for(const x of [0,336]){
    c.beginPath();c.arc(x,315,18,0,TAU);c.fill()
  }
  for(const y of [0,448])for(let x=0;x<=336;x+=19){
    c.beginPath();c.arc(x,y,5,0,TAU);c.fill()
  }
  return face
}

function proofStack(set:SetDesign,parent:T.Group,metal:T.Material) {
  const press=machine(set,parent,metal,true)
  press.chassis.position.set(0,-2.11,-.68)
  press.chassis.scale.setScalar(1.24)
  const {c,face}=printSurface(set,256,256)
  c.fillStyle='#048478';c.strokeStyle='#048478';c.lineWidth=9
  c.beginPath();c.arc(128,128,111,0,TAU);c.stroke()
  c.beginPath();c.arc(128,128,95,0,TAU);c.fill()
  c.strokeStyle='#fbffe0';c.lineWidth=24
  c.beginPath();c.moveTo(66,128);c.lineTo(109,168);c.lineTo(188,83);c.stroke()
  const batch=Array.from({length:10},(_,i)=>{
    const p=group(parent)
    const geometry=new T.PlaneGeometry(1.234,1.647,1,16)
    const vertices=geometry.getAttribute('position')
    set.obj(p,geometry,ticket(set,i))
    const check=set.plane(p,.89,.89,face,.088,-.209,.031)
    return {p,check,vertices}
  })
  const ray=group(parent)
  const burst=starburst(set,ray,0x94fff1)
  return (time:number)=>{
    const t=Math.max(0,time)
    const checking=t>=7
    const phase=checking?(t-7.4)/.68:(t-.45)/.54
    const count=Math.min(10,Math.floor(phase)+1)
    const pulse=1-smooth(0,.36,phase-count+1)
    press.update(count-pulse,String(count).padStart(2,'0')+' / 10',t,count===10,pulse,checking)
    press.chassis.rotation.y=.157*sin(1.34*t)
    burst(-1)
    for(const [i,{p,check,vertices}] of batch.entries()){
      const age=t-.45-i*.54
      p.visible=age>0
      if(!p.visible)continue
      const row=i<5?0:1,col=i%5-2
      const u=out(age/.94),v=sprint((age-.03)/.93)
      const y=2.192-row*1.956-.043*col**2
      const sign=i%2?1:-1
      const sway=sin(.98*t+i*1.68)
      p.position.set(col*1.363*v+.032*sway*u,
        mix(-2.26,y,u)+.62*sin(PI*sat(age/.89))+.041*sway,
        mix(-1.09,-.16+.109*sway,smooth(.05,.49,age))+.687*sin(PI*v))
      p.rotation.set(.67*sin(PI*u)+.093*cos(.88*t+i),sign*.22*sin(v*PI)+.094*sway,
        -.037*col+.031*sway+.27*sign*sin(PI*v))
      for(let j=0;j<=16;j++){
        const z=sin(j*.31-age*9)*.153*(1-v)-.043*(j/8-1)**4
        vertices.setZ(j*2,z);vertices.setZ(j*2+1,z)
      }
      vertices.needsUpdate=true
      const stamp=t-7.4-i*.68
      check.visible=stamp>=0
      check.rotation.z=.21*sign
      check.scale.setScalar(1+.8*(1-out(stamp/.144)))
      p.position.z-=.129*sin(sat(stamp/.26)*PI)
      if(stamp>0&&stamp<.52){
        ray.position.copy(p.position);ray.position.y-=.2;ray.position.z+=.14
        burst(stamp/.52)
      }
    }
  }
}

export const press:Designer=set=>{
  const metal=lacquer()
  const fill=new T.PointLight(0xffe5a0,.54,7)
  fill.position.set(0,1.2,3);set.stage.add(fill)
  // A direct seek can switch between the August printer and the clock.
  const august=group(set.root),timer=group(set.root)
  let proofs:ReturnType<typeof proofStack>|undefined
  let clock:ReturnType<typeof proofClock>|undefined
  return f=>{
    august.visible=f.index===8
    timer.visible=!august.visible
    if(august.visible){
      proofs??=proofStack(set,august,metal)
      proofs(f.t)
    }else{
      clock??=proofClock(set,timer,metal)
      clock(f)
    }
  }
}
