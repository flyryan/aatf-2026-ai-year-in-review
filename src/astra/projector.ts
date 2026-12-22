import {TAU} from '../stage/math.ts'
import {Build,metal,copper,champagne,gold,blue,iron,black,type Surface} from './build.ts'
import {thread,axle,radius,teeth} from './roller.ts'
import type {Pt} from './route.ts'

const shadow:Surface=0x091525
const charcoal:Surface=metal(0x172239)
const enamel:Surface=metal(0x126271)
const pearl:Surface=metal(0xb2b1a5)
const oxide:Surface=metal(0x773e2c)
const scarlet:Surface=metal(0xc9421c)
const lit:Surface=[0xffc25b,2]
const green:Surface=[0x84ffd8,2]
const glass:Surface=[0x1b3a50,3]
const stock:Surface=[0x100f14,4]

function screw(b:Build,x:number,y:number,z:number,r:number,angle:number){
  b.rod([x,y,z-.032],[x,y,z+.012],r*1.24,shadow,16)
  b.rod([x,y,z],[x,y,z+.041],r,gold,24,.93*r)
  b.rod([x,y,z+.041],[x,y,z+.053],r*.93,champagne,24,r*.74)
  const c=r*Math.cos(angle)*.69,s=r*Math.sin(angle)*.69
  b.beam([x-c,y-s,z+.057],[x+c,y+s,z+.057],r*.282,.008,shadow,[0,0,1])
}

export function drive(row:number){
  const m=new Build()
  function ring(y:number,length:number,r:number,s:Surface,end=r){
    m.rod([0,y,0],[0,y+length,0],r,s,72,end)
  }
  ring(-row-1.336,2*row+2.672,.245,pearl)
  ring(-row,2*row,radius*.857,charcoal)
  for(const sign of [-1,1]){
    const strip=(y:number,length:number,r:number,s:Surface,end=r)=>
      ring(sign*(row+y),sign*length,r,s,end)
    // A raised contact track only at the edges. The emulsion travels
    // above the centre of the roller without rubbing against the metal.
    strip(-.206,.407,radius-.006,iron)
    strip(-.207,.032,radius-.002,champagne)
    strip(.141,.034,radius-.002,copper)
    strip(.2,.032,radius-.006,oxide,radius+.126)
    strip(.23,.169,radius+.126,gold)
    strip(.282,.035,radius+.131,oxide)
    strip(.405,.078,radius+.121,copper,radius+.043)
    strip(.483,.226,radius*.781,iron)
    strip(.66,.195,radius*.814,copper,radius*.78)
    strip(.84,.064,radius*.812,gold)
    strip(.91,.126,radius*.523,iron)
    for(let i=0;i<teeth;i++){
      const a=i*TAU/teeth
      const radial=(r:number,delta=0):Pt=>[r*Math.sin(a+delta),sign*row,r*Math.cos(a+delta)]
      m.beam(radial(radius-.046),radial(radius+.073),.146,.136,gold)
      m.beam(radial(radius+.068),radial(radius+.084),.101,.104,champagne)
      for(let j=0;j<2;j++){
        const b=a+j*TAU/teeth*.5
        const rib=(r:number):Pt=>[r*Math.sin(b),sign*(row+.576),r*Math.cos(b)]
        m.beam(rib(.583),rib(.758),.072,.145,j?copper:gold)
      }
      const face=(v:number):Pt=>[.803*Math.sin(a),sign*(row+v),.803*Math.cos(a)]
      m.rod(face(.498),face(.518),.045,shadow,10)
    }
  }
  return m.geometry()
}

export function threading(edge:number){
  const m=new Build()
  // The mesh follows both quarter-turns and returns into the chassis.
  // Use distance, not projected x, to address every perforation.
  const n=384,length=8
  for(let i=0;i<=n;i++){
    const u=(2*i/n-1)*length
    const a=Math.sign(u)*Math.max(0,Math.min(Math.PI/2,(Math.abs(u)-axle)/radius))
    const normal:Pt=[Math.sin(a),0,Math.cos(a)]
    const k=m.vertex(thread(u,-edge),normal,stock,u,-edge)
    m.vertex(thread(u,edge),normal,stock,u,edge)
    if(i)m.indices.push(k-2,k,k+1,k+1,k-1,k-2)
  }
  return m.geometry()
}

export function flatbed(edge:number){
  const b=new Build()
  const bar=(x:number,y:number,z:number,w:number,h:number,d:number,s:Surface)=>
    b.box(x,y,z-d*.5,w,h,d,s)
  bar(0,0,-1.715,58,31,.4,[0x9c5c33,5])
  bar(0,0,-1.681,14.5,edge*2+6.78,.91,shadow)
  bar(0,0,-1.601,14.22,edge*2+6.36,.91,copper)
  bar(0,0,-1.585,14.021,edge*2+6.27,.83,gold)
  bar(0,0,-1.564,13.826,edge*2+6.22,.787,charcoal)
  bar(0,0,-1.623,13.38,edge*2+5.94,.22,iron)
  bar(0,0,-1.53,13.24,edge*2+5.8,.27,enamel)
  bar(0,0,-1.48,12.88,edge*2+5.73,.31,shadow)
  bar(0,0,-1.44,12.31,edge*2+5.36,.51,charcoal)
  bar(0,0,-1.39,11.93,edge*2+2.33,.5,shadow)
  // A bright opal diffuser behind the centre of the frame, with real
  // openings through the acetate and a narrower light at either side.
  bar(0,0,-.882,7.64,edge*2+.44,.8,copper)
  bar(0,0,-.855,7.52,edge*2+.32,.57,oxide)
  bar(0,0,-.791,7.36,edge*2+.277,.3,glass)
  bar(0,0,-.734,4.334,edge*2+.21,.25,[0xffecd2,2,1])
  const matte:Surface=[0xffdcaf,2,1]
  bar(0,-edge+.207,-.109,7.326,.372,.326,matte)
  bar(0,edge-.207,-.109,7.326,.372,.326,matte)
  for(const side of [-1,1]){
    for(let i=-8;i<=8;i++){
      if(i%3===0)continue
      bar(side*6.608,i*.365,-1.476,.171,.259,.203,black)
      bar(side*6.65,i*.365,-1.461,.042,.202,.157,copper)
    }
    for(const sign of [-1,1])screw(b,side*6.642,sign*(edge+2.67),-1.54,.143,.67)
    bar(side*2.626,0,-.716,.84,edge*2,.31,matte)
    bar(side*3.274,0,-.709,.265,edge*2,.31,matte)
    const y=side*(edge+.425)
    bar(0,y,-.108,8.556,.831,1.48,iron)
    bar(0,y,-.081,8.443,.743,.28,blue)
    bar(0,y,-.056,8.383,.664,.19,charcoal)
    bar(0,y,-.041,7.821,.535,.14,enamel)
    bar(0,y,.008,7.675,.447,.19,iron)
    bar(0,y,.033,6.75,.28,.2,black)
    const shoulder=side*(edge+.126)
    bar(0,shoulder,-.01,7.68,.188,.27,oxide)
    bar(0,shoulder,.072,7.665,.134,.243,gold)
    bar(0,shoulder,.103,7.55,.078,.171,champagne)
    bar(0,side*(edge+.724),.019,7.7,.042,.11,copper)
    for(const dir of [-1,1]){
      screw(b,3.578*dir,y,.014,.122,dir*side*1.822)
      bar(dir*3.241,y,.049,.045,.147,.033,gold)
    }
    for(let i=-26;i<=26;i++){
      const wide=i%5===0
      bar(i*.121,y,.041,.014,wide?.155:.078,.018,wide?champagne:copper)
    }
    // Raised guides and shutter blades. Their shadows and the sprockets
    // change with camera angle as the whole light table comes into view.
    for(const s of [-1,1]){
      const x=s*axle,h=side*(edge+1.297)
      bar(x,h,-.281,1.496,.641,1.303,shadow)
      bar(x,h,-.187,1.382,.56,1.042,blue)
      bar(x,h,-.165,1.178,.294,.404,iron)
      screw(b,x,h,-.142,.181,s+.53*side)
      bar(s*5.775,0,-.455,.239,edge*2+2.86,1.35,iron)
      bar(s*5.771,0,-.426,.137,edge*2+2.633,.41,copper)
      bar(s*5.771,0,-.42,.091,edge*2+2.613,.237,gold)
      screw(b,s*5.758,side*(edge+1.779),-1.298,.169,.57*s)
    }
    const cy=side*(edge+1.77)
    bar(0,cy,-.844,8.275,1.771,.79,shadow)
    bar(0,cy,-.785,8.16,1.675,.73,blue)
    bar(0,cy,-.714,8.013,1.54,.68,enamel)
    bar(0,cy,-.693,7.773,1.443,.673,charcoal)
    bar(0,cy,-.658,7.48,1.213,.6,iron)
    bar(0,cy,-.62,6.9,1.023,.474,shadow)
    for(let j=-8;j<=8;j++){
      if(Math.abs(j)<4)continue
      bar(j*.395,cy,-.588,.29,.852,.26,iron)
      bar(j*.395,cy,-.468,.055,.815,.206,blue)
    }
    for(const s of [-1,1])screw(b,3.661*s,cy,-.627,.112,1.73*s-.1)
    for(let i=-1;i<=1;i++){
      const x=i*.816
      const control=(r:number,a:number,d:number,s:Surface,h=r)=>
        b.rod([x,cy,a],[x,cy,a+d],r,s,48,h)
      control(.413,-.687,.137,shadow)
      control(.377,-.553,.107,copper,.327)
      control(.328,-.445,.09,champagne)
      control(.289,-.35,.062,black)
      control(.245,-.292,.065,i===side?scarlet:blue,.237)
      control(.225,-.223,.09,i===side?lit:i===0?green:iron,.174)
    }
  }
  return b.geometry()
}
