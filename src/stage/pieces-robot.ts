import * as T from 'three'
import { mix, sat, smooth, TAU, mod } from './math.ts'
import { group, v, PI, cos, sin, ink, graphite, inst, type Designer, type SetDesign } from './set.ts'

// All distances are in the workcell's own coordinates. The ball and the
// gripper travel in one vertical plane, the smaller marbles on a nearer rail.
const span=5.75, catchAt=1.50, gravity=9.6, radius=.36, startX=.03, startY=1.48, dx=.84
const pivotX=.96,pivotY=-1.82
const ivory=0xfff5dd,oxide=0xf54a20,brass=0xfaa516,black=0x111e32,steel=0x92a7b8

// Solve the exact sphere-plane time of contact, reflect only the normal
// component of velocity, and keep the tangential component. The same
// solution drives the solid ball, the forecast and the robot's intercept.
function throwPath(angle:number){
  const nx=-sin(angle),ny=cos(angle)
  const distance=(startX-pivotX)*nx+(startY-pivotY)*ny-radius
  const g=gravity*ny,v=dx*nx
  const impact=(v+Math.sqrt(v*v+2*g*distance))/g
  const x0=startX+dx*impact,y0=startY-gravity*impact*impact/2
  const impulse=-(1+.81)*(v-g*impact)
  const vx=dx+impulse*nx,vy=-gravity*impact+impulse*ny
  function at(t:number){
    if(t<impact)return {x:startX+dx*t,y:startY-gravity*t*t/2,vx:dx,vy:-gravity*t}
    const u=t-impact
    return {x:x0+vx*u,y:y0+vy*u-gravity*u*u/2,vx,vy:vy-gravity*u}
  }
  return {impact,at}
}
type Shot=ReturnType<typeof throwPath>
const hermite=(a:number,b:number,va:number,vb:number,t:number,d:number)=>{
  const u=sat(t/d)
  return mix(a,b,u*u*(3-2*u))+d*u*(u-1)*(va*(u-1)+vb*u)
}
function toolPosition(t:number,path:Shot){
  const goal=path.at(catchAt),settle=.4
  const x=goal.x+goal.vx*settle/2,y=goal.y+goal.vy*settle/2
  if(t<catchAt){
    // Arrive with the velocity of the airborne ball to avoid a visible
    // discontinuity at capture. Retract above it immediately after release.
    return {
      x:hermite(startX,goal.x,dx,goal.vx,t,catchAt),
      y:hermite(startY,goal.y,0,goal.vy,t,catchAt)+.44*sin(PI*t/catchAt)**2
    }
  }
  if(t<catchAt+settle){
    const u=t-catchAt,s=u*(1-u/(2*settle))
    return {x:goal.x+goal.vx*s,y:goal.y+goal.vy*s}
  }
  const draw=smooth(2,4.55,t)
  if(t<4.55)return {
    x:mix(x,-.12,draw),
    y:mix(y,1.39,draw)+.18*sin(PI*draw)
  }
  return {
    x:hermite(-.12,startX,0,dx,t-4.55,span-4.55),
    y:mix(1.39,startY,smooth(4.55,span,t))
  }
}

// Equal-mass marbles on a separate track. Bake a short fixed-step trajectory
// once, then interpolate by playhead time. Seeking is independent of the
// frame rate, the direction of travel and all earlier interactions.
const marbleRadius=.199, step=1/150, trackY=-2.41
function marbleTracks(){
  const count=7
  const states=Array.from({length:count},(_,i)=>({
    x:[-2.86,-2.15,-1.47,-.68,1.24,1.96,2.75][i],
    y:[.68,.45,1.18,1.47,1.29,1.85,2.2][i],
    vx:[1.47,.73,1.52,-1.2,.35,.28,-.95][i],vy:0,spin:0
  }))
  const samples:Float32Array[]=[]
  for(let t=0;t<16.1;t+=step){
    const pose=new Float32Array(3*count)
    for(const [i,p] of states.entries()){
      pose.set([p.x,p.y,p.spin],3*i)
      p.vy-=gravity*step
      p.x+=p.vx*step
      p.y+=p.vy*step
      if(p.x<-3.02||p.x>3.02){
        p.x=Math.max(-3.02,Math.min(3.02,p.x))
        p.vx*=-.91
      }
      if(p.y<trackY+marbleRadius){
        p.y=trackY+marbleRadius
        p.vy=p.vy<-.15?-.66*p.vy:0
        p.spin-=p.vx*step/marbleRadius
        p.vx*=1-.047*step
      }
    }
    samples.push(pose)
    for(let i=0;i<count;i++){
      const p=states[i]
      for(let j=0;j<i;j++){
        const q=states[j],x=p.x-q.x,y=p.y-q.y,d=Math.hypot(x,y)
        if(d>=2*marbleRadius||d===0)continue
        const nx=x/d,ny=y/d,offset=marbleRadius-.5*d
        p.x+=nx*offset;p.y+=ny*offset
        q.x-=nx*offset;q.y-=ny*offset
        const impulse=.97*((p.vx-q.vx)*nx+(p.vy-q.vy)*ny)
        if(impulse<0){
          p.vx-=nx*impulse;p.vy-=ny*impulse
          q.vx+=nx*impulse;q.vy+=ny*impulse
        }
      }
    }
  }
  return samples
}

// Locking plates and inspection marks make each rotation legible.
// The joints follow the analytic two-link solution in robot().
function bearing(s:SetDesign,p:T.Object3D,x:number,y:number,r:number,z:number) {
  const g=group(p,x,y)
  s.puck(g,r,z*2,black)
  s.puck(g,r*.93,.12,ivory,0,0,z)
  s.puck(g,r*.75,.11,graphite,0,0,z+.055)
  s.hoop(g,r*.725,.026,s.flat(0xffbb26),0,0,z+.119)
  s.puck(g,r*.45,.095,steel,0,0,z+.095,16)
  s.puck(g,r*.315,.08,black,0,0,z+.13,6)
  const bolts=s.batch(g,new T.CylinderGeometry(.028,.028,.032,6).rotateX(PI/2),ivory,6)
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    inst(bolts,i,r*.57*cos(a),r*.57*sin(a),z+.12)
  }
  bolts.instanceMatrix.needsUpdate=true
  return g
}

function segment(s:SetDesign,p:T.Object3D,length:number,upper:boolean) {
  const g=group(p)
  const c=length/2,w=upper?.84:.64
  s.box(g,length,w*.82,.55,black,c,0,0,.15)
  s.box(g,length-.2,w,.62,ivory,c,0,0,.16)
  s.box(g,length-.39,w*.74,.24,upper?oxide:0xf58919,c,0,.219,.114)
  if(upper){
    s.box(g,1.45,.33,.053,ivory,c,-.035,.335,.024)
    s.plane(g,1.22,.26,s.label('AATF','#192d3f','#fff5dd',320,76,'Gotham',.89),c,-.035,.364)
  }else{
    s.box(g,.93,.27,.048,black,c,0,.338,.022)
    for(let i=0;i<5;i++)s.box(g,.079,.163,.03,steel,c+(i-2)*.158,0,.364,.01).rotation.z=-.3
  }
  for(const sign of [-1,1]){
    const off=sign*w*.49
    s.link(g,v(.43,off,-.14),v(length-.38,off,-.14),.061,graphite)
    for(const x of [.55,length-.58])s.box(g,.12,.19,.32,black,x,off,-.14,.04)
  }
  const curve=new T.CatmullRomCurve3([v(.16,0,-.13),v(.34,w*.56,-.17),v(c*.83,w*.68,-.18),v(length-.34,w*.56,-.15),v(length-.12,0,-.15)])
  s.obj(g,new T.TubeGeometry(curve,24,.049,9,false),black)
  return g
}

function gripper(s:SetDesign,p:T.Object3D) {
  const tool=group(p)
  s.box(tool,.53,.61,.44,graphite,0,.872,0,.095)
  s.box(tool,.58,.197,.48,oxide,0,.761,0,.047)
  s.box(tool,1.12,.188,.46,black,0,.607,0,.085)
  s.box(tool,.83,.075,.036,steel,0,.61,.225,.017)
  bearing(s,tool,0,1.03,.312,.373)
  const lamp=s.flat(0x78fff2),locked=s.flat(0xffd15e)
  const eye=s.box(tool,.23,.056,.04,lamp,0,.761,.24,.014)
  const fingers=[-1,1].map(sign=>{
    const finger=group(tool)
    s.box(finger,.209,.249,.476,ivory,0,.561,0,.046)
    s.puck(finger,.053,.031,black,0,.556,.246,8)
    s.box(finger,.132,.51,.19,steel,sign*.083,.282,0,.04).rotation.z=-sign*.085
    s.box(finger,.192,.371,.328,ivory,sign*.077,.007,0,.06)
    s.box(finger,.075,.254,.298,black,-sign*.015,.007,0,.025)
    s.box(finger,.105,.11,.19,oxide,sign*.089,-.119,.087,.035)
    return finger
  })
  return (x:number,y:number,opening:number)=>{
    tool.position.set(x,y,0)
    eye.material=opening<.2?locked:lamp
    for(let i=0;i<2;i++)fingers[i].position.x=(i*2-1)*(radius+.0525+.171*opening)
  }
}

function robot(s:SetDesign,rig:T.Object3D) {
  const baseX=-2.17,baseY=-1.02,a=3.13,b=2.46
  const stand=group(rig,baseX,baseY)
  for(const [y,r,h,c] of [[-1.22,.82,.35,black],[-.97,.717,.23,oxide],[-.62,.59,.54,ivory],[-.38,.576,.12,graphite]]){
    s.puck(stand,r,h,c,0,y,0).rotation.x=PI/2
  }
  s.box(stand,.46,.78,.66,steel,0,-.23,0,.12)
  const lower=segment(s,stand,a,true),upper=segment(s,stand,b,false)
  const shoulder=bearing(s,stand,0,0,.554,.419)
  const elbow=bearing(s,stand,0,0,.477,.393)
  const grip=gripper(s,rig)
  return (x:number,y:number,open:number)=>{
    const wx=x-baseX,wy=y+1.03-baseY
    const elbowAngle=-Math.acos(Math.min(1,Math.max(-1,(wx*wx+wy*wy-a*a-b*b)/(2*a*b))))
    const shoulderAngle=Math.atan2(wy,wx)-Math.atan2(b*sin(elbowAngle),a+b*cos(elbowAngle))
    lower.rotation.z=shoulder.rotation.z=shoulderAngle
    upper.position.set(a*cos(shoulderAngle),a*sin(shoulderAngle),0)
    elbow.position.copy(upper.position)
    upper.rotation.z=elbow.rotation.z=shoulderAngle+elbowAngle
    grip(x,y,open)
  }
}

function platform(s:SetDesign,p:T.Object3D){
  s.box(p,6.92,.25,2.24,black,0,-2.641,.45,.124)
  s.box(p,6.94,.164,2.21,steel,0,-2.494,.45,.073)
  for(const sign of [-1,1]){
    s.box(p,.76,.155,1.6,black,sign*2.639,-2.81,.39,.075)
    s.box(p,.162,.369,.56,oxide,sign*3.31,-2.31,1.17,.079)
  }
  s.box(p,6.55,.065,.08,ivory,0,-2.431,1.5,.029)
  s.box(p,1.44,.073,.018,oxide,-2.42,-2.622,1.572,.009)
  const graduations=s.batch(p,new T.BoxGeometry(.029,.095,.018),ivory,37)
  for(let j=0;j<37;j++)inst(graduations,j,-1.32+j*.12,-2.641,1.573,1,j%3?.47:1,1)
  graduations.instanceMatrix.needsUpdate=true
  s.box(p,.406,.73,.4,graphite,pivotX,-2.112,0,.093)
  const ramp=group(p,pivotX,pivotY)
  s.box(ramp,4.44,.179,.81,black,0,-.098,0,.08)
  s.box(ramp,4.47,.077,.813,brass,0,-.039,0,.037)
  s.puck(ramp,.163,.094,black,0,-.116,.416)
  s.puck(ramp,.111,.097,steel,0,-.116,.454,8)
  s.puck(ramp,.057,.067,black,0,-.116,.48,6)
  for(const sign of [-1,1]){
    s.box(ramp,.143,.23,.82,oxide,sign*2.171,-.092,0,.063)
    for(let i=0;i<5;i++){
      s.box(ramp,.067,.108,.016,brass,sign*(1.404+i*.133),-.124,.408,.007).rotation.z=-sign*.43
    }
  }
  return ramp
}

// A transparent falloff under every sphere and under the base ties the
// geometry to the page without requiring real-time shadow maps on mobile.
function shadowPaint(s:SetDesign){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d')!,g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(26,37,59,.56)')
  g.addColorStop(.5,'rgba(26,37,59,.22)')
  g.addColorStop(1,'rgba(26,37,59,0)')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  return new T.MeshBasicMaterial({map:s.tex(canvas),transparent:true,depthWrite:false,side:T.DoubleSide})
}

export const physics:Designer=s=>{
  const rig=group(s.root)
  const ramp=platform(s,rig)
  const move=robot(s,rig)
  const shadow=shadowPaint(s)
  s.plane(rig,8.62,.856,shadow,0,-3.1,-.47)
  const dots=marbleTracks()
  const marbles=[0x1053c7,0xff4149,0x18bdad,0xffbc1c,0x934fd6,0xf63532,0x175f8d].map((color,i)=>{
    const ball=s.orb(rig,marbleRadius,s.lit(color,78))
    const shade=s.plane(rig,.67,.452,shadow,0,trackY+.004,1.135)
    shade.rotation.x=-PI/2
    s.orb(ball,.047,ivory,.071,(i%2?.059:-.052),marbleRadius*.717)
    return {ball,shade}
  })
  const ball=group(rig)
  s.orb(ball,radius,s.lit(0xf04321,82))
  const cap=s.obj(ball,new T.SphereGeometry(radius+.003,36,12,0,TAU,0,.566),ivory)
  cap.rotation.x=PI/2
  s.hoop(ball,.191,.016,ink,0,0,.312)
  // Raised numeral on the enamel medallion.
  s.hoop(ball,.065,.024,black,0,-.042,.356)
  s.link(ball,v(-.061,-.039,.355),v(.007,.112,.355),.024,black)
  const ballShade=s.plane(ramp,.99,.66,shadow,0,.005,0)
  ballShade.rotation.x=-PI/2
  const forecast=s.batch(rig,new T.SphereGeometry(1,10,8),s.flat(0x257999),34)
  const impact=group(rig)
  const streaks=s.batch(impact,new T.BoxGeometry(.049,.294,.042),s.flat(0xe04c28),7)
  for(let i=0;i<7;i++){
    const a=.22+i*(PI-.44)/6
    inst(streaks,i,.664*cos(a),.664*sin(a),0,1,1,1,0,0,a-PI/2)
  }
  streaks.instanceMatrix.needsUpdate=true
  const target=group(rig)
  const cyan=s.flat(0x126f86)
  for(let j=0;j<4;j++){
    s.obj(target,new T.TorusGeometry(.462,.021,7,22,PI*.316),cyan,0,0,.04).rotation.z=j*PI/2+.289
    const a=j*PI/2
    s.box(target,.139,.03,.026,cyan,.54*cos(a),.54*sin(a),.04,.011).rotation.z=a
  }

  return f=>{
    const t=Math.max(0,f.t),cycle=Math.floor(t/span),u=mod(t,span)
    const tilt=f.input.tilt??mix(cycle%2?.96:-.83,cycle%2?-.83:.96,smooth(3.5,4.85,u))
    // Asymmetric stops keep the predicted interception within reach at
    // both extremes without the left end of the ramp clipping the plinth.
    const angle=tilt*(tilt>0?.162:.114)
    const path=throwPath(angle),goal=path.at(catchAt),bounce=path.at(path.impact)
    const hand=toolPosition(u,path)
    const point=u<catchAt?path.at(u):hand
    const open=(1-smooth(1.31,1.5,u))*smooth(0,.15,u)
    move(hand.x,hand.y,open)
    ramp.rotation.z=angle
    rig.rotation.set(.179,.092+(f.motion?.017*sin(t*.72):0),0)
    rig.position.set(.098,.06,0)
    rig.scale.setScalar(.925)
    ball.position.set(point.x,point.y,0)
    // A small alternating spin on release, arrested by the rubber pads.
    ball.rotation.z=(cycle%2?1:-1)*mix(.35,-.35,sat(u/catchAt))
    const shadeX=(point.x-pivotX)/cos(angle)
    ballShade.position.x=shadeX
    ballShade.scale.setScalar(.74+.36*sat((point.y-pivotY)/1.76))
    const tick=Math.min(t/step,dots.length-1.001),k=Math.floor(tick)
    for(const [i,{ball,shade}] of marbles.entries()){
      const at=(j:number)=>mix(dots[k][3*i+j],dots[k+1][3*i+j],tick-k)
      ball.position.set(at(0),at(1),1.135)
      ball.rotation.z=at(2)
      shade.position.x=ball.position.x
    }
    const from=u-path.impact
    impact.position.set(bounce.x,bounce.y,.07)
    impact.visible=from>0&&from<.25
    impact.scale.setScalar(.76+.65*sat(from/.25))
    target.position.set(goal.x,goal.y,-.066)
    target.rotation.z=.74*t
    target.scale.setScalar(1+.061*sin(t*5.37))
    target.visible=u<catchAt||u>2.14
    for(let i=0;i<34;i++){
      const time=(i+.50)/34*catchAt
      const sample=path.at(time)
      const size=(i%4===0?.058:.036)*(u>time&&u<2.17?.57:1)
      inst(forecast,i,sample.x,sample.y,-.097,size)
    }
    forecast.instanceMatrix.needsUpdate=true
  }
}
