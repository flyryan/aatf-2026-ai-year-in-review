import * as T from 'three'
import { TAU, mix, smooth, pop } from './math.ts'
import { PI, cos, sin, group, ink, porcelain, graphite, inst, type Designer, type SetDesign } from './set.ts'
export { physics } from './pieces-robot.ts'

// One physical cartridge, first seen in March. Its centre key travels ahead
// of the rest of the cartridge and returns in September.
const pitch=1.56
const colours=[0xf34e4a,0x33ccc5,0x4868db,0x5484ed,0xffb500,0xf36a54,0x2ac4b8,0x9776ee,0x38cbce]
const lemon=0xffdb36, coal=0x071529
const order=[0,1,2,5,8,7,6,3,4]
const bend=.211

// Walk each tile anticlockwise. Adjacent edges use the same cubic profile
// with opposite signs, so the gaps are real even from a grazing angle.
function profile(i:number){
  const c=i%3, r=Math.floor(i/3)
  return [
    r===2?0:r===0?[1,-1,1][c]:[-1,1,-1][c],
    c===2?0:c===0?[-1,-1,1][r]:[1,1,-1][r],
    r===0?0:r===1?[-1,1,-1][c]:[1,-1,1][c],
    c===0?0:c===1?[1,1,-1][r]:[-1,-1,1][r],
  ]
}
function blank(i:number) {
  const p=pitch/2-.038,fillet=.098,sides=profile(i)
  const shape=new T.Shape()
  shape.moveTo(-p+fillet,-p)
  for(let j=0;j<4;j++){
    const a=j*PI/2
    const pt=(x:number,y:number):[number,number]=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
    const gap=sides[j]
    if(gap){
      const indent=gap<0?.032:0
      const s=.212+indent
      shape.lineTo(...pt(-s,-p))
      shape.bezierCurveTo(...pt(-s+.06,-p),...pt(-s+.085,-p-gap*.04),...pt(-s+.045,-p-gap*.097))
      shape.bezierCurveTo(...pt(-s-.1,-p-gap*.298),...pt(-s-.015,-p-gap*.46),...pt(0,-p-gap*.46))
      shape.bezierCurveTo(...pt(s+.015,-p-gap*.46),...pt(s+.1,-p-gap*.298),...pt(s-.045,-p-gap*.097))
      shape.bezierCurveTo(...pt(s-.085,-p-gap*.04),...pt(s-.06,-p),...pt(s,-p))
    }
    shape.lineTo(...pt(p-fillet,-p))
    shape.quadraticCurveTo(...pt(p,-p),...pt(p,-p+fillet))
  }
  return shape
}

// Each tile has one piece of a continuous, inlaid serpentine track. Keep
// the ends inside the tabs, including where the neighbour owns the tab.
function trace(i:number,width:number) {
  const shape=new T.Shape()
  const sides=profile(i).map(q=>pitch/2-.043+.46*q)
  const turn=[0,0,0,1,0,3,2,0,0][i]
  if(i===2||turn){
    const start=sides[(3+turn)%4],end=sides[turn]
    shape.moveTo(-start,width)
    shape.absarc(-bend,-bend,bend+width,PI/2,0,true)
    shape.lineTo(width,-end)
    shape.lineTo(-width,-end)
    shape.absarc(-bend,-bend,bend-width,0,PI/2,false)
    shape.lineTo(-start,-width)
  }else{
    const start=i===0?0:sides[3],end=i===8?0:sides[1]
    shape.moveTo(-start,-width)
    shape.lineTo(end,-width)
    shape.lineTo(end,width)
    shape.lineTo(-start,width)
  }
  shape.closePath()
  return new T.ShapeGeometry(shape,12).rotateZ(PI/2*turn)
}

function sparkle(){
  const star=new T.Shape()
  star.moveTo(0,1)
  for(let j=1;j<=4;j++){
    const a=j*PI/2
    star.quadraticCurveTo(.11*(cos(a)+sin(a)),.11*(sin(a)-cos(a)),sin(a),cos(a))
  }
  return new T.ShapeGeometry(star)
}
function softShade(set:SetDesign) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const pen=canvas.getContext('2d')!,g=pen.createRadialGradient(48,48,0,48,48,48)
  for(const [t,a] of [[0,.75],[.5,.47],[.8,.12],[1,0]])g.addColorStop(t,'rgba(0,8,28,'+a+')')
  pen.fillStyle=g
  pen.fillRect(0,0,96,96)
  return new T.MeshBasicMaterial({map:set.tex(canvas),transparent:true,depthWrite:false})
}

export const puzzle:Designer=set=>{
  const chassis=group(set.root)
  const face=group(chassis)
  const shadow=softShade(set)
  set.plane(chassis,8.8,8.3,shadow,.25,-.49,-.91)
  set.box(chassis,5.88,5.88,.55,coal,0,0,-.45,.25)
  set.box(chassis,5.83,5.83,.48,0x196680,0,0,-.32,.21)
  set.box(chassis,5.74,5.74,.43,porcelain,0,0,-.19,.2)
  set.box(chassis,5.03,5.03,.17,graphite,0,0,-.045,.08)
  set.box(chassis,4.87,4.87,.14,coal,0,0,-.021,.065)
  const led=set.flat(0x65fff8)
  const leds=set.batch(chassis,new T.BoxGeometry(.06,.13,.025),led,26)
  let n=0
  for(const sign of [-1,1]){
    for(let i=0;i<13;i++)inst(leds,n++,(i-6)*.19,sign*2.68,.04,1,1,1,0,0,-.22)
    set.box(chassis,2.72,.225,.05,ink,0,sign*2.68,.014,.024)
    set.box(chassis,.2,1.4,.22,0xf54c40,sign*2.93,.71,-.23,.08)
    set.box(chassis,.16,.65,.18,ink,sign*2.93,-.75,-.23,.06)
    for(const y of [-1,1]){
      set.puck(chassis,.125,.065,ink,sign*2.64,y*2.64,.036,12)
      set.box(chassis,.139,.035,.017,porcelain,sign*2.64,y*2.64,.073,.008).rotation.z=sign*y*.79
    }
  }
  leds.instanceMatrix.needsUpdate=true
  // When the key lifts, its pocket has a visible floor, printed registration
  // mark and locator ring. The cut-out itself comes from the surrounding pieces.
  const keyFloor=set.obj(face,new T.ShapeGeometry(blank(4)),0x1d3c5d,0,0,.056)
  set.hoop(keyFloor,.425,.016,0x548299,0,0,.017)
  set.plane(keyFloor,.48,.69,set.label('?','#bbd5db','#1d3c5d',192,288,'Display',.79),0,0,.024)

  const inactive=set.flat(0xffedde),active=set.flat(0xffeb66)
  const key=group(face)
  const cap=group(key)
  const tiles=colours.map((paint,i)=>{
    const node=i===4?cap:group(face,(i%3-1)*pitch,(1-Math.floor(i/3))*pitch)
    const top=blank(i)
    const shell=new T.ExtrudeGeometry(top,{depth:.216,curveSegments:7,bevelSegments:3,bevelSize:.022,bevelThickness:.055})
    set.obj(node,shell,set.lit(paint,55),0,0,.119)
    // A barely recessed edge below the glossy face makes the loose key
    // readable in silhouette against the paler board.
    if(i===4){
      const rim=new T.ExtrudeGeometry(top,{depth:.074,curveSegments:7,bevelEnabled:false})
      set.obj(node,rim,0xb85a0c,0,0,.065)
    }
    set.obj(node,trace(i,.13),set.flat(ink),0,0,.394)
    const line=set.obj(node,trace(i,.062),inactive,0,0,.399)
    if(i===0||i===8){
      set.puck(node,.259,.038,ink,0,0,.407)
      set.puck(node,.166,.041,i===0?inactive:active,0,0,.419)
      set.puck(node,.072,.037,ink,0,0,.43)
    }
    return {node,line}
  })
  const starGeo=sparkle()
  const gleam=new T.PointLight(0xffc03b,0,3.2)
  gleam.position.set(0,.44,1.7)
  key.add(gleam)
  set.puck(cap,.418,.04,0xd68203,0,0,.419)
  set.puck(cap,.39,.05,ink,0,0,.45)
  set.obj(cap,starGeo,set.flat(lemon),0,0,.478).scale.set(.274,.31,1)
  const gleams=[0,1,2,3,4].map(()=>set.obj(key,starGeo,set.flat(0xffffe9)))
  const wake=set.batch(face,new T.SphereGeometry(1,12,8),set.flat(0xfffff4),6)
  const foot=group(chassis,-.22,-2.76,.25)
  // Keep the readout attached to the cartridge. The score changes instantly
  // on explicit selection, including when the playhead is paused.
  set.box(foot,4.53,1.15,.3,coal,0,0,0,.14)
  set.box(foot,4.46,1.05,.19,0x35798b,0,0,.088,.085)
  set.box(foot,4.32,.94,.1,coal,0,0,.17,.045)
  const standard=set.label('62.7%','#86f6ff','#071529',620,230,'Display',.86)
  const memory=set.label('98.6%','#ffdc42','#071529',620,230,'Display',.86)
  const score=set.plane(foot,2.04,.87,standard,-.98,0,.228)
  const withAdapter=set.plane(foot,2.04,.87,memory,-.98,0,.228)
  const sockets=set.batch(foot,new T.BoxGeometry(.064,.478,.014),set.flat(0x274054),18)
  const gauge=set.batch(foot,new T.BoxGeometry(.064,.478,.014),led,18)
  const extra=set.batch(foot,gauge.geometry,active,18)
  for(let i=0;i<18;i++){
    inst(sockets,i,.22+i*.102,0,.231)
    inst(gauge,i,.22+i*.102,0,.241)
    inst(extra,i,.22+i*.102,0,.241)
  }
  sockets.instanceMatrix.needsUpdate=gauge.instanceMatrix.needsUpdate=extra.instanceMatrix.needsUpdate=true

  return f=>{
    const sep=f.index===9,t=f.t
    const adapter=sep&&(f.input.adaptor??f.local>=7)
    const tap=sep?-1:f.input.tap
    const enter=pop(t/.83)
    const fit=sep?(f.input.adaptor===null&&f.motion?smooth(7,7.8,t):Number(adapter)):1-smooth(7,8.47,t)
    const loose=1-fit
    const tapWave=!sep&&tap>=0&&tap<1.4?sin(PI*tap/1.4)**2:0
    const wag=f.motion?.038:0
    set.root.scale.setScalar((sep?.895:.936)*mix(.63,1,enter))
    chassis.position.set(-.12-loose*.31,mix(-.58,sep?.2:.1,enter)+wag*sin(t*1.73),-.08)
    chassis.rotation.set(-.19+wag*1.55*cos(t*1.7)-.11*(1-enter)+wag*f.input.y,
      .18+wag*(2*sin(t*.82)+f.input.x)+.08*loose,
      mix(-.34,sep?.014:.094,enter)+wag*sin(.82*t)-.045*tapWave)
    foot.visible=sep
    score.visible=!adapter
    withAdapter.visible=adapter
    gauge.count=11
    gauge.visible=!adapter
    extra.visible=adapter

    // The failed moves have to lift clear of the neighbouring tabs before
    // turning. Each starts and ends at the same orientation and height.
    for(const [i,tile] of tiles.entries()){
      tile.line.material=adapter?active:inactive
      if(i===4)continue
      const ix=order.indexOf(i)
      const land=sep?0:1-smooth(.09*ix+.08,.09*ix+.64,t)
      const t1=t-1.62-.126*ix, t2=t-4.26-.117*(7-ix)
      const shake=(phase:number)=>phase<0||phase>1.25?0:sin(PI*phase/1.25)**2
      const retry=tap>=0?shake((tap-.042*ix)*1.2):0
      const auto=sep?0:Math.max(shake(t1),shake(t2))*(ix%3===1?1:.5)
      const wave=Math.max(retry,auto)
      const dir=ix%2?1:-1
      const lift=land*.95+wave*.91
      tile.node.position.z=lift
      tile.node.rotation.set(.28*lift*dir,-.22*lift,land*dir*.65+dir*smooth(.49,.99,wave)*1.21)
    }
    // The gold key slides toward Skunky's corner and returns on the next
    // visit. Use the very same local transform at the two ends of the cut.
    const hovering=loose*wag
    const rise=sin(PI*fit)
    // In March the yellow piece is a quarter turn out of alignment.
    // The plugs fit in both directions but only one closes the circuit.
    const wrong=sep?0:fit*PI/2
    const flash=adapter&&f.input.adaptor===null?Math.exp(-(((t-7.82)/.28)**2)):0
    gleam.intensity=.74*loose+2.1*rise+3.6*flash
    key.position.set(1.98*loose+.32*rise,-1.14*loose+.47*rise+hovering*2.6*sin(t*2.8),
      1.72*loose+1.21*rise+.37*tapWave+(sep?0:1-smooth(.44,1.16,t)))
    cap.rotation.set(.19*loose+hovering*cos(t*3.5),-.59*loose+hovering*3*sin(t*2)+rise*.77,
      wrong-.37*loose+(sep?-TAU*loose:0)+hovering*2*cos(t*2.5)+tapWave*.27)
    key.scale.setScalar(1+.10*loose+.18*rise)
    for(let i=0;i<gleams.length;i++){
      const glint=gleams[i],a=i*2.399+t*.16
      const size=(.113+.107*cos(4*t+i*2.3))*loose+.23*(rise+flash)
      glint.position.set(1.27*cos(a),1.08*sin(a),.68)
      glint.scale.set(size*.71,size,1)
      glint.rotation.z=-.13
      glint.visible=size>.023
    }

    // A small moving pulse traces the actual length of each straight and
    // curved inlay. It cannot cross the empty socket.
    wake.visible=adapter&&fit>=.99
    if(wake.visible){
      const p=pitch,r=bend,q=PI*r/2,a=p-r,b=p-2*r,cycle=4*a+4*q+2*b
      for(let j=0;j<6;j++){
        let d=((t*4.7-.103*j)%cycle+cycle)%cycle,x=-p,y=p
        if(d<a)x+=d
        else if((d-=a)<q){x=a+r*sin(d/r);y=a+r*cos(d/r)}
        else if((d-=q)<b){x=p;y=a-d}
        else if((d-=b)<q){x=a+r*cos(d/r);y=r-r*sin(d/r)}
        else if((d-=q)<2*a){x=a-d;y=0}
        else if((d-=2*a)<q){x=-a-r*sin(d/r);y=-r+r*cos(d/r)}
        else if((d-=q)<b){x=-p;y=-r-d}
        else if((d-=b)<q){x=-a-r*cos(d/r);y=-a-r*sin(d/r)}
        else{x=-a+(d-q);y=-p}
        inst(wake,j,x,y,.48,.109-j*.013)
      }
      wake.instanceMatrix.needsUpdate=true
    }
  }
}
