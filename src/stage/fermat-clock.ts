import * as T from 'three'
import {fermatAt} from '../fermat.js'
import {clocksAt} from '../content/story.ts'
import {type Frame} from './frame.ts'
import {PI, cos, group, sin, type SetDesign} from './set.ts'
import {Casting, printSurface} from './press-casting.ts'
import {smooth,TAU} from './math.ts'

// Both chapters use one eleven-day instrument. The November reprise rewinds
// the September run in place, keeping its finish pinned to the eleventh day.
export const days=11, fullHours=24*days
const maxAngle=PI*.735, sweep=maxAngle*2
const angle=(hours:number)=>sweep*hours/fullHours-maxAngle
const radius=1.565, center=2.005
const ink=0x12233e, red=0xc42028, brass=0xeaa140, edge=0xffdf90

export function elapsed(f:Frame){
  const solo=f.index===9
  const t=Math.max(0,f.t-(solo?15:clocksAt))
  const state=fermatAt(t)
  const finish=state.phase==='hold'?t-8.8:state.phase==='done'?t-14:-1
  return {...state,t,finish,
    label:Math.floor(state.hours)+' h',
    marker:solo?0:smooth(8.8,9.08,t),
    flip:1-smooth(0,.23,Math.abs(t-11.8)),
    rotation:angle(state.hours)}
}

// Printed enamel, common to the WebGL prop and the 2D fallback. One numeral
// per day and one short graduation every six hours, including November's stop.
function enamel(c:CanvasRenderingContext2D,r:number){
  c.save()
  c.scale(r,r)
  const paper=c.createRadialGradient(-.15,-.19,.12,0,0,1)
  paper.addColorStop(0,'#fffce7')
  paper.addColorStop(.84,'#ffe7b2')
  paper.addColorStop(.99,'#c28d51')
  c.fillStyle=paper;c.beginPath();c.arc(0,0,1,0,TAU);c.fill()
  c.lineWidth=.062;c.strokeStyle='#172943'
  c.beginPath();c.arc(0,0,.921,-maxAngle-PI/2,maxAngle-PI/2);c.stroke()
  c.font='800 .225px Cond, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  for(let j=0;j<=days*4;j++){
    const a=angle(6*j)
    c.save();c.rotate(a)
    c.fillStyle=j===days*4?'#bc2027':'#13243c'
    if(j%4===0)c.fillRect(-.022,-.865,.044,.102)
    else c.fillRect(-.009,-.86,.018,j%2===0?.065:.041)
    c.restore()
    if(j%4===0){
      c.fillStyle=j===days*4?'#bc2027':'#13243c'
      c.fillText(String(j/4),.64*sin(a),-.64*cos(a)+.014,.26)
    }
  }
  c.fillStyle='#172943'
  c.font='800 .165px Gotham, sans-serif'
  c.fillText('DAYS',0,.484,.639)
  c.restore()
}

export function dialAssembly(set:SetDesign,parent:T.Group,metal:T.Material){
  const clock=group(parent,0,center,-.29)
  const b=new Casting()
  b.pin(ink,0,0,-.49,1.875,.64)
  b.pin(red,0,0,-.385,1.862,.56)
  b.ring(brass,0,0,-.152,1.73,.116)
  b.ring(edge,0,0,-.061,1.771,.035)
  b.pin(ink,0,0,-.122,1.68,.173)
  b.ring(edge,0,0,-.032,1.578,.032)
  for(let i=0;i<12;i++){
    const a=TAU*(i+.5)/12
    b.rivet(1.716*sin(a),1.716*cos(a),-.026,.042)
  }
  b.pin(ink,0,0,.149,.151,.053)
  b.ring(edge,0,0,.185,.124,.024)
  b.pin(brass,0,0,.193,.089,.052)
  b.box(ink,0,0,.225,.128,.026,.013,0,-.66)
  set.obj(clock,b.geometry(),metal)
  const {c,face}=printSurface(set,1024,1024)
  c.translate(512,512);enamel(c,512)
  set.plane(clock,2*radius,2*radius,face)
  const hand=group(clock,0,0,.087)
  const needle=new Casting()
  // Leave the numerals clear between the pointer and its index on the rim.
  needle.box(ink,0,.21,-.005,.103,1.14,.048,.024)
  needle.box(red,0,.21,.02,.076,1.13,.038,.019)
  needle.box(red,0,.697,.016,.14,.14,.046,.014,PI/4)
  needle.pin(ink,0,-.279,0,.096,.054)
  needle.pin(brass,0,-.279,.035,.067,.031)
  needle.pin(red,0,-.279,.055,.038,.02)
  needle.box(red,0,1.33,.016,.144,.144,.046,.014,PI/4)
  set.obj(hand,needle.geometry(),metal)

  // The sweep is indexed in quarters of an hour. Rewinding simply moves the
  // same boundary backwards. A seek paints the correct state in one frame.
  const subdivisions=4
  const arc=new T.RingGeometry(.902*radius,.94*radius,fullHours*subdivisions,1,PI/2+maxAngle,-sweep)
  const band=set.obj(clock,arc,set.flat(0xff5d38),0,0,.014)
  const tag=group(clock,1.324,-1.206,.084)
  const flag=new Casting()
  flag.box(ink,1.06,0,0,2.19,.627,.104,.082)
  flag.box(brass,1.06,0,.034,2.14,.567,.11,.068)
  flag.pin(ink,0,0,.087,.156,.083)
  flag.pin(red,0,0,.13,.104,.078)
  flag.pin(edge,0,0,.169,.041,.026)
  set.obj(tag,flag.geometry(),metal)
  set.plane(tag,1.877,.457,set.label('SEP 264 h','#fff0c7','#172942',512,128,'Cond',.885),1.115,0,.098)
  return (state:ReturnType<typeof elapsed>)=>{
    const {november,marker,hours,rotation}=state
    tag.visible=marker>0
    tag.rotation.z=(marker-1)*.63
    tag.scale.setScalar(marker)
    band.material=november?set.flat(0x33edd3):set.flat(0xff5d38)
    arc.setDrawRange(0,6*Math.round(hours*subdivisions))
    hand.rotation.z=-rotation
  }
}

// Without WebGL the same face, pointer, month change and exact timings remain.
export function clockFallback(f:Frame){
  const {ctx:c,cx,cy,size}=f
  const {rotation,november,marker,label,flip,hours}=elapsed(f)
  c.save()
  c.translate(cx,cy);c.scale(size/8,size/8)
  c.save();c.translate(0,-center)
  c.fillStyle='#a9272e';c.beginPath();c.arc(0,0,1.84,0,TAU);c.fill()
  c.strokeStyle='#f4af49';c.lineWidth=.123;c.stroke()
  enamel(c,radius)
  c.lineWidth=.058;c.strokeStyle=november?'#33edd3':'#ff5d38'
  c.beginPath();c.arc(0,0,radius*.921,-maxAngle-PI/2,rotation-PI/2);c.stroke()
  c.save();c.rotate(rotation)
  c.fillStyle='#cc242a';c.fillRect(-.048,-.78,.096,1.09)
  c.fillRect(-.05,-1.39,.1,.155)
  c.restore()
  c.fillStyle='#152743';c.beginPath();c.arc(0,0,.146,0,TAU);c.fill()
  c.restore()
  c.textAlign='center';c.textBaseline='middle'
  if(marker>0){
    c.save();c.translate(1.324,-center+1.206);c.scale(marker,marker)
    c.fillStyle='#eaa140';c.fillRect(0,-.31,2.19,.62)
    c.fillStyle='#13243c';c.font='800 .41px Cond, sans-serif'
    c.fillText('SEP 264 h',1.095,.02,1.9);c.restore()
  }
  c.fillStyle='#c32930';c.fillRect(-1.85,-.558,3.7,1.732)
  c.fillStyle='#172942';c.fillRect(-1.48,-.472,2.96,1.545)
  c.fillStyle=november?'#92ffdc':'#ffe199'
  c.font='800 .505px Cond, sans-serif'
  c.save();c.translate(0,-.103);c.scale(1,1-flip);c.fillText(november?'NOVEMBER':'SEPTEMBER',0,0,2.44);c.restore()
  c.font='800 .874px Cond, sans-serif';c.fillText(label,0,.6,2.48)
  c.fillStyle='#ffedc7';c.fillRect(-1.16,1.174,2.32,2.344*hours/fullHours)
  c.restore()
}
