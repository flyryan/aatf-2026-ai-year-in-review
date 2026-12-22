import {Build,blue,slate,black,snow,copper,champagne,iron,gold,light,masonry,metal,windowBay,type Surface} from './build.ts'
import {rail,type Pt} from './route.ts'

// The last two bridge piers support the railway hall. The platforms flank
// the through track. Leave the centre clear all the way to the tunnel.
export const terminal=-336
export const through=-454
export const clearance=2.06
const spring=rail+5.86
const main=6.52
const sandstone=masonry(0x926970), pier=masonry(0x535779)
const rib=metal(0x20445a), glazing=0x22667b
const lamp=light(0xf4b759)
const sides=[-1,1]
export function lanterns():Pt[]{
  const points:Pt[]=[[0,spring,terminal+.469]]
  for(const dir of sides){
    points.push([dir*4,spring-1.64,terminal+.98])
    points.push([dir*8.926,21.36,terminal-.18])
    points.push([8.926*dir,6.81,terminal+2.26])
    for(let j=0;j<3;j++)points.push([12.1*dir,5.76,terminal-.88-4.52*j])
  }
  return points
}

function arch(r:number,u:number,z:number):Pt{
  const angle=Math.PI*u
  return [r*Math.cos(angle),spring+r*Math.sin(angle),z]
}
function barrel(b:Build){
  const count=24
  for(let i=0;i<count;i++){
    const s=i/count,t=(i+1)/count
    const plaster=i<6||i>=18?blue:snow
    b.face(arch(main,s,terminal),arch(main,t,terminal),arch(main,t,terminal-42),arch(main,s,terminal-42),plaster)
    const sun:Surface=i%2?light(0xe3a645):light(0x945124)
    b.tri([0,spring,terminal-.26],arch(main-.056,s,terminal-.26),arch(main-.056,t,terminal-.26),sun)
    b.beam(arch(.31,s,terminal+.02),arch(main,s,terminal+.02),.116,.136,rib,[0,0,1])
    if(i%2)b.beam(arch(3.76,s,terminal+.06),arch(5.9,s+.038,terminal+.06),.085,.086,champagne,[0,0,1])
  }
  const arc=(r:number,z:number,thickness:number,s:Surface)=>{
    const way=Array.from({length:count+1},(_,i)=>arch(r,i/count,z))
    b.wire(way,thickness,s,6)
  }
  for(let j=0;j<=7;j++)arc(main,terminal-6*j,.19,iron)
  for(const [r,d,k,s] of [[main,.02,.35,blue],[main+.31,.046,.107,snow],[6.22,.16,.107,gold],
    [5.82,.064,.069,copper],[3.8,.053,.134,iron],[2.16,.073,.095,blue],[1.2,.177,.102,gold]] as const){
    arc(r,terminal+d,k,s)
  }
  b.rod([0,spring,terminal-.04],[0,spring,terminal+.36],1.02,blue,18)
  b.rod([0,spring,terminal+.36],[0,spring,terminal+.43],.784,lamp,18)
  b.box(0,spring-.11,terminal,13.48,.37,.54,rib)
  b.box(0,spring-.35,terminal,13.69,.13,.72,copper)
  b.box(0,spring-.47,terminal,13.33,.11,.42,lamp)
  for(const side of [-1,1]){
    b.box(side*5.12,rail+2.46,terminal,3.33,5.56,.81,windowBay(1,1287))
    b.box(side*4.051,rail+2.46,terminal+.21,.52,5.56,1.03,rib)
    b.box(side*3.572,rail+2.46,terminal+.21,.185,5.56,.86,gold)
    b.box(side*4.051,rail+.464,terminal+.27,.929,1.121,1.18,copper,snow)
    b.box(side*4,spring-1.64,terminal+.82,.414,.68,.243,lamp)
  }
}

function pavilion(b:Build,x:number){
  const z=terminal-5.8
  b.box(x,3.56,z,5.28,9.158,14,pier)
  b.box(x,.62,z,5.88,1.89,14.6,slate,snow)
  b.box(x,6.95,z,5.71,1.57,14.8,sandstone)
  b.box(x,7.95,z,6.06,.46,15.1,rib,snow)
  // Tide steps at the landing below the platform.
  {
    const v=terminal+1.88
    b.box(x,3.41,v,3.48,5.36,.38,slate)
    b.box(x,2.679,v+.188,2.95,3.54,.294,black)
    b.box(x,4.628,v+.23,2.95,.59,.33,glazing)
    for(const side of sides){
      b.box(x+side*1.86,3.86,v,.293,6.97,.858,sandstone)
      b.box(x+side*1.86,1.15,v,.618,.87,1.238,iron,snow)
      b.box(x+side*1.86,5.65,v,.618,.407,1.238,blue,snow)
    }
    b.box(x,6.81,v+.267,.911,.151,.129,lamp)
  }
  for(let i=0;i<3;i++){
    const v=terminal-.88-i*4.52
    const edge=x+Math.sign(x)*2.71
    b.box(edge,3.36,v,.153,5.6,3.53,slate)
    b.box(edge,3.18,v,.177,4.02,3.08,blue)
    b.box(edge,5.76,v,.198,.134,.92,lamp)
    for(const side of sides){
      b.box(edge,3.53,v+1.76*side,.682,5.94,.33,sandstone)
      b.box(edge,.75,v+1.76*side,.78,.96,.63,slate,snow)
    }
  }
  for(let i=0;i<3;i++)b.box(x,.62-.256*i,terminal+2.62+.25*i,3.52,.278,1.046,slate,snow)
  b.box(x,5.891,terminal+1.934,3.08,.31,.437,sandstone,snow)
  b.box(x,12.222,z,5.53,8.28,13.98,sandstone)
  for(const dir of [-1,1]){
    b.box(x,12.226,z+7.028*dir,4.57,8.01,.22,windowBay(0,888))
    b.box(x+dir*2.813,12.095,z,.202,7.47,13.477,windowBay(2,991))
    b.box(x+dir*2.502,11.873,z+7.047,.74,8.606,.76,rib)
    b.box(x+dir*2.502,12.531,z+7.463,.137,7.588,.14,copper)
  }
  for(const y of [8.36,12.12,16.23])b.box(x,y,z,6.16,.41,14.86,blue,snow)
  b.taper(x,16.421,z,6.33,15.2,18.889,4.62,12.83,metal(0x345e71),snow)
  b.box(x,19,z,4.8,.26,12.97,iron,snow)
  // Snow-capped lanterns frame the glass fan.
  const v=terminal-1.661
  b.rod([x,18.76,v],[x,21.1,v],1.8,iron,8,1.37)
  b.rod([x,20.2,v],[x,22.5,v],1.343,lamp,8)
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4
    b.box(x+1.28*Math.cos(a),21.33,v+1.28*Math.sin(a),.23,2.49,.23,rib)
  }
  b.rod([x,22.44,v],[x,22.91,v],1.46,copper,8,1.96)
  b.rod([x,22.88,v],[x,25.73,v],1.97,blue,8,.36)
  b.rod([x,24.42,v],[x,26.32,v],1.12,snow,8,.096)
  b.rod([x,26.22,v],[x,27.41,v],.146,gold,5,.036)
}

export function station(){
  const b=new Build()
  barrel(b)
  const length=terminal-through
  for(const sign of [-1,1]){
    pavilion(b,sign*8.926)
    b.box(sign*(clearance+2.74),rail+.17,terminal-length*.5,5.48,.55,length,slate,snow)
    b.box(sign*(clearance+.31),rail+.47,terminal-length*.5,.179,.063,length,champagne)
    b.box(sign*6.366,rail+2.806,terminal-length*.5,.4,6.49,length,glazing)
    b.box(sign*7.82,rail*.49-.18,terminal-26,8.01,rail+.82,31,pier,snow)
    for(let j=1;j<=9;j++){
      const z=terminal-4.45*j
      b.box(sign*4.04,rail+2.52,z,.255,5.576,.386,rib)
      b.box(sign*4.04,rail+4.637,z,.513,.15,.579,lamp)
    }
  }
  b.box(0,spring+.07,terminal-80,13,.326,77,black)
  b.box(0,rail+2.71,through-.14,13.11,6.51,.31,black)
  return b
}
