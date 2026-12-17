import * as T from 'three'
import { PI, cos, group, inst, sin, type SetDesign } from './set.ts'
import { out, rand, TAU } from './math.ts'
import { Casting, dial, halo } from './press-casting.ts'

const dark=0x071528,navy=0x172942,iron=0x395371,brass=0xe69730,edge=0xffdf8f
const scarlet=0xdc272a

export function machine(set:SetDesign,parent:T.Group,metal:T.Material,proofs=false) {
  const chassis=group(parent)
  const moving=group(chassis)
  const b=new Casting()
  b.box(dark,0,-.015,-.03,3.02,1.4,1.17,.22)
  b.box(scarlet,0,.05,.045,3,1.32,1.17,.2)
  b.box(brass,0,.07,.177,3.026,1.17,.089,.043)
  b.box(dark,0,-.13,.551,2.18,.799,.2,.088)
  b.box(brass,0,-.128,.633,2.098,.714,.139,.063)
  b.box(navy,0,-.13,.677,2.035,.665,.098,.047)
  b.box(0x8e5126,0,.43,.61,1.97,.414,.088,.04)
  b.box(edge,0,.449,.64,1.963,.398,.069,.033)
  for(const s of [-1,1]){
    b.box(navy,s*1.22,-.638,0,.29,.17,.88,.077)
    b.box(dark,s*1.22,-.71,0,.36,.111,.86,.055)
    b.rivet(s*1.19,.389,.637,.064)
    b.rivet(s*1.19,-.383,.638,.046)
    for(let j=0;j<4;j++){
      b.box(dark,s*1.229,.059-j*.082,.634,.192,.046,.021,.008)
      b.box(0xff7158,s*1.229,.077-j*.082,.639,.202,.012,.015)
    }
    // Clamshell housing, running board, handwheel axle.
    b.pin(iron,s*1.469,-.12,0,.208,.29,PI/2)
    b.pin(edge,s*1.55,-.12,0,.221,.057,PI/2)
    b.pin(dark,s*1.603,-.12,0,.196,.089,PI/2)
    b.pin(brass,s*1.656,-.12,0,.159,.063,PI/2)
    for(let i=0;i<8;i++)b.box(brass,s*1.605,-.12+.19*sin(i*PI/4),.19*cos(i*PI/4),.082,.04,.043,0,0,-i*PI/4)
  }
  const rollerY=proofs?.668:-.644
  b.box(dark,0,rollerY,.296,2.37,.196,.317,.073)
  for(const s of [-1,1]){
    b.pin(brass,s*1.17,rollerY,.391,.177,.33,PI/2)
    b.pin(edge,s*1.267,rollerY,.391,.183,.03,PI/2)
  }
  if(proofs){
    b.box(navy,0,.652,-.186,2.68,.245,.42,.095)
    b.box(brass,0,.746,-.148,2.58,.046,.261,.015)
    for(let j=0;j<10;j++)b.pin(dark,(j-4.5)*.236,.875,-.21,.085,.242,0,PI/2)
  }
  set.obj(moving,b.geometry(),metal)
  const roll=new Casting()
  roll.pin(iron,0,0,0,.115,2.124,PI/2)
  for(let j=0;j<10;j++){
    const a=j/10*TAU
    roll.box(j%2?dark:navy,0,.113*sin(a),.113*cos(a),2.121,.04,.012,0,0,0,-a)
  }
  for(const s of [-1,1])for(let j=0;j<2;j++)roll.pin(edge,s*(.894+.095*j),0,0,.121,.053,PI/2)
  const roller=set.obj(moving,roll.geometry(),metal,0,rollerY,.416)
  const label=set.label(proofs?'AUGUST':'SEPTEMBER','#121e32','#ffde95',512,96,'Cond',.99)
  const name=set.plane(moving,1.899,.389,label,0,.449,.68)
  const next=proofs?set.label('LEAN','#121e32','#ffde95',512,96,'Cond',.99)
    :set.label('NOVEMBER','#071d32','#74f8da',512,96,'Cond',.99)
  const display=dial(set,448,144)
  set.plane(moving,1.938,.579,display.face,0,-.131,.731)
  const status=new T.MeshBasicMaterial({color:0xffb339})
  set.puck(moving,.066,.038,status,1.22,.216,.65,20)
  const bloom=halo(set)
  const glint=set.plane(moving,.526,.526,bloom,1.22,.216,.678)
  return {chassis,update(turns:number,text:string,t:number,stopped:boolean,kick:number,switched=false,flip=0) {
    moving.position.y=.016*sin(t*61)*kick
    moving.rotation.z=.006*sin(t*40)*kick
    roller.rotation.x=turns*PI
    name.material=switched?next:label
    name.scale.y=1-.99*flip
    status.color.set(stopped?0x70ffbe:0xffde67)
    bloom.color.copy(status.color)
    glint.scale.setScalar(stopped?1.2:.58+.21*sin(t*12))
    display.write(text,stopped||switched&&!proofs?'#9dffd0':'#ffe297')
  }}
}

export function starburst(set:SetDesign,p:T.Group,colour:number){
  const rays=set.batch(p,set.shape('press-ray',()=>new T.PlaneGeometry(1,1)),set.flat(colour),14)
  return (phase:number)=>{
    rays.visible=phase>0&&phase<1
    if(!rays.visible)return
    for(let j=0;j<14;j++){
      const a=j/14*TAU+phase*.09
      const r=.39+out(phase)*(.46+.51*rand(j))
      inst(rays,j,r*cos(a),r*sin(a),0,.18*sin(phase*PI)*(.64+rand(j+130)),.033,1,0,0,a)
    }
    rays.instanceMatrix.needsUpdate=true
  }
}
