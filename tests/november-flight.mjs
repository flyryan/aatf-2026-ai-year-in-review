import assert from 'node:assert/strict'
import test from 'node:test'
import {foley,focus} from '../src/november/finale/stage.ts'
import {span} from '../src/november/finale/horizon.ts'
import {flux,planet,body,reach,kepler} from '../src/november/finale/star.ts'
import {satellite,orbitPoint} from '../src/november/finale/orbit.ts'
import {at,still,stageTime} from '../src/november/timing.ts'
import {compact,original,concise,proof} from '../src/november/finale/proof.ts'
import {consumption,rpm,armPose} from '../src/november/finale/instrument.ts'
import {den,theatre} from '../src/november/finale/den.ts'
import {dimples,course,roll,viewOfCourse,controls} from '../src/november/finale/course.ts'
import {carton,deliveryView,landing,projectCarton} from '../src/november/finale/delivery.ts'
import {monthGrid,turnAt,turnRows} from '../src/november/finale/calendar.ts'
import {labMotion,labCamera,links,places} from '../src/november/finale/lab.ts'

// These contacts belong to the stage, before the presentation inserts.
const sizes=[[360,840],[390,844],[768,1024],[840,1008],[900,900],[1008,900],
             [1024,768],[1280,720],[1920,1080],[2432,880]]
const near=(x,y,epsilon=1e-7)=>assert.ok(Math.abs(x-y)<epsilon,x+' vs '+y)
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)

test('The ruler holds each doubling until the next measurement',()=>{
  assert.equal(span(278.6),1)
  for(const [i,t] of foley.doubles.entries()){
    const units=2**i
    near(span(t-.8),units)
    near(span(t-.4),units*1.5)
    near(span(t),units*2)
    near(span(t+.78),units*2)
  }
})

test('The Kepler light curve has two distinct dips before the traces merge',()=>{
  const [a,b]=foley.dips
  for(const t of [a,b]){
    near(flux(t),1)
    near(flux(t-.09),flux(t+.09))
  }
  near(flux((a+b)/2),0)
  near(flux(foley.together),0)
})

test('The possible planet crosses the star at each dip and never again',()=>{
  const [a,b]=foley.dips
  for(const t of [a,b]){
    near(planet(t).x,0)
    assert.ok(planet(t).depth>0)
    assert.ok(planet(t-.05).x<0&&planet(t+.05).x>0)
  }
  const behind=planet((a+b)/2)
  near(behind.x,0)
  assert.ok(behind.depth<0)
  // It slows without a jump, leaves the disk and stays clear of it.
  let last=planet(b+.14)
  for(let t=b+.141;t<295;t+=.001){
    const p=planet(t)
    assert.ok(Math.abs(p.x-last.x)<1.2)
    if(t>b+.18)assert.ok(p.x-body>121)
    last=p
  }
  assert.ok(planet(stageTime(still(at.kepler))).x>reach*.98)
})

test('The planet’s size is marked unconfirmed whenever it is on screen',t=>{
  const {c,labels}=observe(t)
  const read=time=>{
    kepler(c,390,844,time,{sidereal:{width:1600,height:900}})
    return labels.splice(0)
  }
  for(const time of [289.8,291.4,292])assert.ok(!read(time).includes('2.4×'))
  for(const time of [292.3,293.39,293.9]){
    const words=read(time)
    assert.ok(words.includes('2.4×')&&words.includes('if confirmed'))
  }
})

test('The prototype keeps its tangent as it recedes and all nine orbits settle into rows of type',()=>{
  const end=297.6,dt=.001
  for(const axis of ['x','y']){
    const a=satellite(end-dt)[axis],b=satellite(end)[axis],c=satellite(end+dt)[axis]
    near((b-a)/dt,(c-b)/dt,2)
  }
  for(let row=0;row<9;row++)for(let dot=0;dot<104;dot++){
    const p=orbitPoint(foley.lines+.03,row,dot)
    assert.equal(p.depth,1)
    near(p.x,-311+dot*6.07)
    near(p.y-.027*p.x,25*(row-4))
  }
})

// Record painted labels, elliptical marks and inherited opacity without a
// browser. The lamp cache also asks for a small canvas to paint gradients.
function observe(t){
  const previous={Path2D:globalThis.Path2D,document:globalThis.document}
  t.after(()=>{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  })
  globalThis.Path2D=class{
    moveTo(){} lineTo(){} bezierCurveTo(){} arc(){} closePath(){} roundRect(){}
    ellipse(...args){this.oval=args}
  }
  const noop=()=>{},gradient=()=>({addColorStop:noop})
  const labels=[],ovals=[],images=[],stack=[]
  const c=new Proxy({
    globalAlpha:1,canvas:{},createLinearGradient:gradient,createRadialGradient:gradient,
    measureText(){return {width:0}},
    save(){stack.push(this.globalAlpha)},
    restore(){this.globalAlpha=stack.pop()},
    fillText(word){labels.push(word)},
    fill(path){if(path?.oval)ovals.push(path.oval)},
    drawImage(){images.push(this.globalAlpha)}
  },{get:(o,key)=>o[key]??noop})
  globalThis.document={createElement:()=>({getContext:()=>c})}
  return {c,labels,ovals,images}
}

test('The manuscript shrinks in proportion to the line count and carries the numbers out before the gauge',t=>{
  const [start,end]=foley.compact
  assert.equal(original,17374215)
  assert.equal(concise,112827)
  near(compact(start),1)
  near(compact(end)*original,concise)
  let height=1
  for(let i=0;i<=120;i++){
    const next=compact(start+(end-start)*i/120)
    assert.ok(next<=height&&next>0)
    height=next
  }
  const {c,labels}=observe(t)
  const read=time=>{
    proof(c,360,840,time,{plinth:{width:1600,height:900}})
    return labels.splice(0)
  }
  const words=read(304)
  for(const word of ['17,374,215','112,827'])assert.ok(words.includes(word))
  assert.ok(!read(304.55).includes('Lines of Lean code'))
})

test('The gauge labels only the settled CPU readings, with a 70% reduction',t=>{
  const {c,labels}=observe(t)
  const [first,second]=foley.requests
  near(consumption(first-.1),0)
  near(consumption(second-.2),100)
  near(consumption(foley.rest),30)
  const face=time=>{
    proof(c,360,840,time,{plinth:{width:1600,height:900}})
    return labels.splice(0).filter(s=>s.endsWith('%')||s==='Before'||s==='After rewrite').sort()
  }
  assert.deepEqual(face(first),[])
  assert.deepEqual(face(second-.4),['100%','Before'])
  assert.deepEqual(face(second+.08),[])
  assert.deepEqual(face(foley.rest),['30%','After rewrite'])
})

test('The platter maintains 33⅓ rpm and the same stylus lands on four different grooves',()=>{
  const turns=t=>rpm(t)/(2*Math.PI)
  near(turns(foley.needle+1.8)-turns(foley.needle),1)
  assert.ok(armPose(foley.needle-.15).lift>0)
  assert.equal(armPose(foley.needle).lift,0)
  assert.equal(foley.grooves.length,4)
  for(const [i,t] of foley.grooves.entries()){
    const {x,y,lift}=armPose(t)
    near(lift,0)
    near(distance([x,y],[307,-268]),435)
    near(Math.hypot(x,y),303-2.08*(7+19*i))
  }
})

test('The incoming television light respects the dissolve over the record',t=>{
  const {c,images}=observe(t)
  c.globalAlpha=.002
  den(c,360,840,313.667,{gamer:{}})
  assert.ok(images.length>1&&images.every(alpha=>alpha<=.002))
  assert.equal(c.globalAlpha,.002)
})

test('Four left presses advance aim, then two right presses lock direction and set power',()=>{
  for(const [i,t] of foley.aim.entries()){
    near(controls(t).left,1)
    near(controls(t).right,0)
    near(controls(t+.2).scan,i+1)
  }
  for(const t of [foley.select,foley.strength]){
    near(controls(t).left,0)
    near(controls(t).right,1)
    near(controls(t).scan,4)
  }
  near(controls(foley.select).level,0)
  near(controls(foley.strength).locked,1)
  near(controls(foley.strength).level,1)
})

test('All 302 dimples fit on the sphere and the light catches the lower wall of each visible recess',t=>{
  assert.equal(dimples.length,302)
  for(const [i,[x,y,z]] of dimples.entries()){
    near(Math.hypot(x,y,z),1)
    for(let j=0;j<i;j++){
      const [a,b,c]=dimples[j]
      assert.ok(Math.hypot(x-a,y-b,z-c)>.082*2,'overlapping dimples')
    }
  }
  const {c,ovals}=observe(t)
  for(const time of [foley.strike,foley.bank+.2,foley.cup-.12]){
    course(c,time,{},-400,-320,800,640)
    const marks=ovals.splice(0).filter(q=>[.082,.077,.066].includes(q[3]))
    assert.ok(marks.length/3>126&&marks.length/3<=154)
    for(let i=0;i<marks.length;i+=3){
      const [wall,lip,glint]=marks.slice(i,i+3)
      assert.ok(wall[2]<=wall[3]&&wall[2]>lip[2]&&lip[2]>glint[2])
      assert.ok(wall[1]<lip[1]&&lip[1]<glint[1])
    }
  }
})

test('The ball rolls without slipping, reflects at its radius and drops inside the cup',()=>{
  const {strike,bank,cup}=foley
  const contact=roll(bank)
  near(contact.x+contact.r,contact.edge)
  near(contact.z,contact.bankZ)
  const dt=.001,before=roll(bank-dt),after=roll(bank+dt)
  assert.ok(before.forward&&!after.forward)
  near((contact.x-before.x)/dt,(contact.x-after.x)/dt,.001)
  near((contact.z-before.z)/dt,(after.z-contact.z)/dt,.001)
  let last=roll(strike)
  near(last.rolling,0)
  for(let i=1;i<=Math.round((cup-strike)*120);i++){
    const b=roll(strike+i/120)
    assert.ok(b.z>last.z&&b.x+b.r<=b.edge+1e-8)
    near((b.rolling-last.rolling)*b.r,Math.hypot(b.x-last.x,b.z-last.z))
    near(b.after,Math.max(0,b.rolling-contact.rolling))
    if(b.y<b.r)assert.ok(Math.hypot(b.x-b.cupX,b.z-b.cupZ)+b.r<b.cupR)
    last=b
  }
  near(last.x,last.cupX)
  near(last.z,last.cupZ)
  assert.ok(roll(cup+.1).y < -last.r)
})

test('The camera keeps the ball inside the TV and then the screen through the bank and cup',()=>{
  for(const [w,h] of sizes){
    let last=0
    for(let i=0;i<=546;i++){
      const t=314.3+i/60
      const p=theatre(w,h,t),v=viewOfCourse(t),b=v.b
      const {p:[u,j],s}=v.project(b.x,b.y,b.z)
      const x=p.aimX+u*p.ratio,y=p.aimY+j*p.ratio,r=b.r*s*p.ratio
      assert.ok(x-r>Math.max(p.x0,0)&&x+r<Math.min(2*p.centerX-p.x0,w))
      assert.ok(y-r>Math.max(p.y0,0)&&y+r<Math.min(2*p.centerY-p.y0,h))
      if(t>=318.62&&t<=319.76)assert.ok(r>=last)
      last=r
    }
  }
})

test('One open pizza and eight separate cartons meet their supports on the nine music cues',()=>{
  assert.equal(foley.pizzas.length,9)
  const cells=new Set()
  for(const [i,t] of foley.pizzas.entries()){
    if(i)near(t-foley.pizzas[i-1],.4)
    const p=landing(i,t),rest=landing(i,t+1)
    assert.ok(landing(i,t-.05).gap>0&&landing(i,t+.04).gap>0)
    near(p.gap,0)
    near(rest.gap,0)
    near(rest.x,p.x)
    near(rest.y,p.y)
    near(p.z,i<3?0:landing(i-2,t).z+carton.height)
    if(i>2){
      near(p.x,landing(i-2,t).x)
      near(p.y,landing(i-2,t).y)
    }
    if(i)assert.ok(Math.abs(p.x)>carton.half&&landing(0,t).y-p.y>2*carton.half)
    else near(p.x,0)
    cells.add([p.x,p.y,p.z].join(','))
  }
  assert.equal(cells.size,9)
})

test('All four corners of each box are in view when it lands on phones and wide screens',()=>{
  for(const [i,t] of foley.pizzas.entries()){
    const cam=deliveryView(t),box=projectCarton(landing(i,t),cam)
    for(const [w,h] of sizes){
      const {x,y,k}=focus(w,h)
      for(const u of [-carton.half,carton.half])for(const v of [-carton.half,carton.half]){
        const px=x+k*cam.zoom*(cam.dx+box.x+box.xx*u+box.yx*v)
        const py=y+k*cam.zoom*(cam.dy+box.y+box.xy*u+box.yy*v)
        const top=py-k*cam.zoom*box.sz*carton.height
        assert.ok(px>0&&px<w&&top>0&&py<h,'carton '+i+' at '+w+'×'+h+' '+[px,top,py])
      }
    }
  }
})

test('The year rolls over on the second turn and the sheet stays attached at constant length',()=>{
  const months=[['November',2026,0,30],['December',2026,2,31],['January',2027,5,31]]
  for(const [i,[month,year,weekday,days]] of months.entries()){
    assert.deepEqual(monthGrid(i),{month,year,weekday,days})
  }
  for(const [i,t] of foley.months.entries()){
    assert.equal(turnAt(t-.001).selected,i)
    assert.deepEqual(turnAt(t),{selected:i+1,u:0})
  }
  for(let n=0;n<=20;n++){
    const rows=turnRows(n/20)
    assert.deepEqual(rows[0],{y:0,z:0,scale:1})
    let length=0
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j]
      length+=Math.hypot(b.y/b.scale-a.y/a.scale,b.z-a.z)
    }
    near(length,556)
  }
})

test('Both arm links stay rigid and the vertical pipette holds over each well throughout its drop',()=>{
  assert.equal(foley.droplets.length,5)
  assert.equal(new Set(places).size,5)
  for(let i=0;i<=840;i++){
    const {shoulder,joint,wrist,tip}=labMotion(333.7+i/120)
    near(distance(shoulder,joint),links[0])
    near(distance(joint,wrist),links[1])
    near(tip[0],wrist[0])
    near(tip[1]-wrist[1],201)
  }
  for(const [i,t] of foley.droplets.entries()){
    const x=(places[i]%7-3)*90,z=(Math.floor(places[i]/7)-2.5)*57
    const scale=1780/(1780-z)
    for(const dt of [-.213,-.154,-.05,0,.03]){
      const {tip}=labMotion(t+dt)
      near(tip[0],scale*x)
      near(tip[1]+44,scale*(174+z*.419))
    }
  }
  assert.ok(labMotion(340.01).tip[0]>labMotion(340).tip[0])
})

test('The outgoing arm, tray and edges of the room remain in frame through the December pickup',()=>{
  for(const [w,h] of sizes)for(let i=0;i<=426;i++){
    const t=333.7+i/60
    const {x,y,k,zoom,dx,arm,W,H,left,top}=labCamera(w,h,t)
    const u=x+dx,z=zoom*k
    const a=u+zoom*(left-x),b=y+zoom*(top-y)
    assert.ok(a<=0&&a+W*zoom>=w&&b<=0&&b+H*zoom>=h,'an edge of the painting was exposed')
    assert.ok(u-362*z>w*.01&&u+372*z<w*.99&&y+327*z<h*.99)
    for(const [[cx,cy],r] of [[arm.joint,57],[arm.shoulder,75],[arm.wrist,45]]){
      assert.ok(u+(cx-r)*z>w*.01&&u+(cx+r)*z<w*.99,w+'×'+h+' lost the arm at '+t)
      assert.ok(y+(cy-r)*z>h*(w/h<1.12?.33:.01)&&y+(cy+r)*z<h*.99)
    }
  }
})
