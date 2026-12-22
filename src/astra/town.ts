import {rand,mix} from '../stage/math.ts'
import {Build,blue,metal,snow,masonry,light,slate,windowBay,inlay,pathSnow,fir,copper,gold,lamp,iron,type Surface} from './build.ts'
import {rail,type Pt} from './route.ts'
import {embankment,piers,roofs,terrace} from './quayside.ts'
import {station,terminal} from './station.ts'
import {arcade} from './arcade.ts'
import {rooftops} from './roof.ts'

const brick=masonry(0x66566a)
const chalk=0x938998, roof=metal(0x365573)
const hill=0x313956
const shade=0x141e32
const chimney=0x49364a

function spire(b:Build,x:number,y:number,z:number,r:number,h:number,clock=false){
  const stem=(bottom:number,top:number,a:number,c:number,s:Surface,n=8)=>{
    b.rod([x,y+bottom*h,z],[x,y+top*h,z],a*r,s,n,c*r)
  }
  if(clock){
    const y0=y+.111*h
    b.box(x,y0,z,2.06*r,2.06*r,2.06*r,inlay(0),slate)
    b.box(x,y0+r,z,r*2.28,.18*r,r*2.28,copper,snow)
    b.box(x,y0-r,z,2.18*r,.104*r,2.18*r,blue)
  }else{
    stem(0,.22,1,.87,slate)
    stem(.22,.25,.98,.98,snow)
  }
  const waist=Math.max(y+.25*h,clock?y+.111*h+r:0)
  b.rod([x,waist,z],[x,y+h*.511,z],r*.82,clock||rand(x)>.46?light(0xffc269):blue,8,r*.79)
  for(let j=0;j<8;j++){
    const u=x+r*.745*Math.cos(j*Math.PI/4),v=z+r*.745*Math.sin(j*Math.PI/4)
    b.box(u,y+h*.381,v,r*.22,h*.257,r*.22,blue)
  }
  stem(.453,.483,.845,.863,copper)
  stem(.5,.54,.91,.91,copper);stem(.54,.563,1.07,1.02,snow)
  if(rand(z)>.62){
    b.bead(x,y+.55*h,z,r*.91,.11*h,r*.91,blue,12,6)
    b.bead(x,y+.608*h,z,r*.85,.066*h,r*.85,snow,12,6)
    stem(.656,.86,.315,.084,copper)
  }else{
    stem(.562,.65,1.024,.533,roof)
    stem(.645,.756,.565,.228,blue)
    stem(.756,.86,.23,.08,snow)
  }
  stem(.852,.9,.17,.09,copper)
  stem(.89,1,.046,.023,gold,4)
  b.bead(x,y+h,z,.094*r,.124*r,.094*r,lamp,6,4)
}

function house(b:Build,x:number,y:number,z:number,w:number,d:number,floors:number,id:number,far:boolean){
  const r=(n:number)=>rand(id*73+n)
  const bays=Math.max(2,Math.round(d/2.97))
  const top=y+floors*(far?3.17:3.49),attic=(.36+r(2)*.41)*Math.min(w,d)
  const color=Math.floor(r(17)*4)
  const shop=(!far&&r(7)<.58)||far&&y<1.6&&r(26)>.72
  const block=windowBay(color,id)
  if(shop){
    b.taper(x,y,z,w,d,y+3.64,w,d,inlay(2+id%2),slate,Math.round(d/4.56))
    b.box(x,y+3.64,z,w+.62,.32,d+.62,blue,snow)
  }
  const foundation=y+(shop?3.62:0)
  b.taper(x,foundation,z,w,d,top,w,d,block,shade,bays,floors-Number(shop))
  if(!far){
    b.box(x,y+.19,z,w+.44,.38,d+.35,brick)
    b.box(x,top-.28,z,w+.27,.49,d+.27,shade)
    b.box(x,top+.13,z,w+.89,.45,d+.89,chalk,snow)
    for(let j=1;j<floors;j++)b.box(x,y+j*3.49,z,w+.33,.14,d+.33,chalk,snow)
    for(const sign of [-1,1]){
      b.box(x+w*.498*sign,y+(top-y)*.5,z+d*.49,.24,top-y,.42,chalk)
      b.box(x+w*.498*sign,y+(top-y)*.5,z-d*.49,.24,top-y,.42,chalk)
    }
  }
  if(far&&y<1.6&&r(85)<=.82){
    rooftops(b,x,top,z,w,d,attic,id)
    return
  }
  const k=r(20)<.17?.83:.44
  const w1=k*w,d1=mix(.62,k,r(4))*d
  const slope=top+attic*.737
  b.taper(x,top+.18,z,w+.36,d+.36,slope,w1,d1,inlay(1),roof,bays,1)
  b.box(x,slope,z,w1+.39,.184,d1+.39,slate,snow)
  b.taper(x,slope+.052,z,w1+.29,d1+.29,top+attic*.97,w1*.58,d1*.74,snow)
  if(r(85)>(far?.82:.88)){
    const ridge=far?d*.305:Math.min(w,d)*.245
    const clock=x<0&&x>-55&&z>38&&z<48
    const ht=(3.32+3.71*r(11))*ridge
    spire(b,x,top+attic*(clock?.926:.69),z,ridge,ht,clock)
  }else if(!far){
    for(let j=0;j<2;j++){
      const a=x+w*(r(18+j)-.5)*.44,bt=z+d*(r(21+j)-.5)*.62
      const ht=top+attic+r(13+j)*2.26
      b.box(a,(ht+top)*.5,bt,1.14,ht-top,1.43,chimney)
      b.box(a,ht,bt,1.35,.42,1.69,chalk,snow)
    }
    if(z<-345&&y<1.9)roofs(b,x,top,z,w,d,attic,id)
    else if(r(27)<.84)for(let j=-.31;j<=.32;j+=.31){
      const a=x+w*.433,bt=z+d*j,Y=top+.287*attic
      b.box(a,Y,bt,2.01,2.16,1.84,shade)
      b.box(a+1.04,Y,bt,.085,2.01,1.73,windowBay(color,id+Math.round(j*10)))
      b.box(a+.37,Y-1.024,bt,1.87,.206,2.084,chalk,snow)
      b.taper(a,Y+1.01,bt,2.5,2.42,Y+1.77,1.87,.38,snow,snow)
    }
  }
}

function evergreen(b:Build,x:number,z:number,h:number,id:number){
  const root=2.14
  b.box(x,root+h*.14,z,h*.06,h*.33,h*.06,chimney)
  for(let i=0;i<6;i++){
    const w=(.201-.023*i)*h,lo=root+h*(.122+.136*i)
    const n=11
    const at=(j:number):Pt=>{
      const a=j*Math.PI*2/n+i*1.713
      const r=w*(.64+rand(j*11+i+id)*.4)
      return [x+r*Math.cos(a),lo+h*.042*rand(j*5+21*i),z+r*Math.sin(a)]
    }
    for(let j=0;j<n;j++){
      const p=at(j),q=at((j+1)%n)
      const ht=lo+h*(.212+(5-i)*.018)
      b.tri(p,[x,ht,z],q,fir)
    }
  }
  if(rand(id+34)>.62)for(let i=0;i<9;i++){
    const a=i*1.92
    const w=h*(.177-.0095*i)
    b.box(x+w*Math.cos(a),root+h*(.196+i*.066),z+w*Math.sin(a),.105,.146,.105,lamp)
  }
}

function quay(b:Build,x:number,z:number,dir:number,span:number){
  b.box(x+dir*36,-.98,z,72,6,span,brick,pathSnow)
  b.box(x+dir*.18,1.79,z,1.02,.54,span,chalk,snow)
  b.box(x+dir*.18,.48,z,.53,.36,span,hill)
  for(let i=0;i<span/8;i++){
    const u=z+4+8*i-span/2
    const a=x+dir
    const size=2.3+rand(59+i*32)*6
    const a2=x+dir*(3+rand(99*i)*2.72)
    if(rand(i+36)>.3){
      evergreen(b,a2,u+2.5,size,i*11)
      b.bead(a2,2.06,u+2.5,.117*size,.129,.114*size,slate,6,4)
    }
    b.box(x,2.99,u,.059,.069,8.08,copper)
    b.box(x,2.526,u,.066,.053,8.08,slate)
    for(let m=0;m<4;m++)b.box(x,2.58,u+2*m,.143,1.06,.143,blue)
    b.box(x,3.12,u,.179,.165,.179,copper)
    b.box(a,3.93,u,.178,4,.178,iron)
    b.box(a,2.48,u,.47,.93,.47,blue)
    b.taper(a,5.54,u,.32,.32,6.48,.74,.74,light(0xffd795))
    b.box(a,5.5,u,.61,.11,.61,copper)
    b.taper(a,6.42,u,.87,.87,6.91,.25,.25,iron,snow)
    b.box(x,1.02,u,.74,2.16,.91,slate,snow)
  }
}

export function* town(){
  yield station()
  let id=174
  // Separate runs of closely spaced houses let the frustum drop streets
  // as we turn from the station towards the open water.
  for(const flank of [-1,1]){
    const bank=flank<0?-24:62
    const stop=flank<0?-441:-189
    const b=new Build()
    quay(b,bank,(128+stop)/2,flank,128-stop)
    yield b
    for(let j=0;j<3;j++)for(let chunk=140;chunk>stop;chunk-=108){
      const b=new Build()
      for(let z=chunk;z>Math.max(chunk-101,stop);){
        const d=Math.min(z-Math.max(chunk-108,stop)-.16,9+rand(id+1)*7)
        const w=10.5+rand(id+2)*5
        const x=bank+flank*(6.2+w/2+j*21.6+rand(id+3)*2.8)
        const floors=2+Math.floor(rand(3*id+2)*4.2)+j*2
        if(d>5)house(b,x,2,z-d*.5,w,d,floors,id++,j>0)
        z-=d+.42
      }
      if(b.indices.length)yield b
    }
  }
  for(let j=0;j<3;j++)for(const chunk of piers){
    const b=new Build()
    const water=terrace(chunk,j)
    if(j===0)embankment(b,chunk)
    b.box(chunk+60,-1,water-16,120,5,32,slate,snow)
    for(let i=0;i<9;i++){
      const x=chunk+i*13.33+6.66
      const d=9.2+rand(9*i+21*chunk)*4.7
      const w=12.3+Math.min(j ? .38 : 1,rand(i+9))
      const floors=2+Math.floor(rand(x+j*17)*4.73)+j*3
      // Reserve a through line behind the station down to rail level.
      if(Math.abs(x)-w*.5>6.6)house(b,x,1.46,water-d*.5-rand(id)*6,w,d,floors,id,j!==0)
      id++
    }
    if(j===1&&chunk!==8&&chunk!==128){
      const x=chunk+64
      b.taper(x,1.9,water-10,14.5,14.5,43,10,10,windowBay(0),snow,4,10)
      spire(b,x,43,water-10,5.9,28.6,false)
    }
    yield b
  }
}

function arch(b:Build,z:number,length:number){
  const bottom=.81,high=rail-2.44,r=length*.453
  const trim=.56
  const make=(f:number,d:number,x:number):Pt=>[x,
    bottom+(high-bottom+d)*Math.sin(Math.PI*f),z+(r+d)*Math.cos(Math.PI*f)]
  const crown=rail-1
  const w=3.31
  for(let i=0;i<15;i++){
    const t=i/15,u=(i+1)/15
    for(const side of [-1,1]){
      const x=side*w
      const a=make(t,0,x),e=make(u,0,x)
      const c:Pt=[x,crown,e[2]],d:Pt=[x,crown,a[2]]
      if(side>0)b.face(a,e,c,d,brick);else b.face(e,a,d,c,brick)
      b.face(make(t,0,x+side*.05),make(u,0,x+side*.05),
        make(u,trim,x+side*.05),make(t,trim,x+side*.05),i%2?chalk:0x847682)
    }
    b.face(make(t,0,-w),make(u,0,-w),make(u,0,w),make(t,0,w),shade)
  }
  // Give adjacent spans one shared pier, including one continuous snow
  // cap. Stacking the cap faces produced flicker at glancing angles.
  const pier=(p:number)=>{
    b.box(0,3.1,p,2*w+.07,8,2*(length/2-r)+.714,brick)
    b.box(0,.49,p,8.5,1.4,2.59,slate,snow)
    b.box(0,rail-1.66,p,7.31,1.34,2.33,chalk)
    for(const side of [-1,1])b.box(3.53*side,rail-2.04,p,.18,.23,1.12,lamp)
  }
  if(z+length/2===128||z+length/2===terminal)pier(z+length/2)
  pier(z-length/2)
}

export const spanning=(z:number)=>z<=-128&&z>terminal

export function* viaduct(){
  yield arcade()
  for(let group=-2;group<8;group++){
    const b=new Build()
    const start=-64*group
    // The suspension span and the illuminated arcade have their own supports.
    for(let k=0;k<4;k++){
      const p=start-16*k
      if(!spanning(p))arch(b,p-8,16)
    }
    b.box(0,rail-.74,start-32,6.23,.69,64,slate)
    b.box(0,rail-.41,start-32,6.52,.23,64,hill,masonry(0x475776))
    for(const dir of [-1,1]){
      b.box(dir*3.18,rail-.54,start-32,.22,.66,64,blue,snow)
      b.box(dir*3.324,rail-.456,start-32,.078,.062,64,copper)
      b.box(dir*.892,rail-.102,start-32,.134,.21,64,iron,metal(0x9ab1c6))
      b.box(dir*2.31,rail-.243,start-32,1.36,.112,64,snow)
    }
    for(let k=0;k<64;k++){
      const z=start-k-.5
      b.box(0,rail-.236,z,2.85,.149,.42,0x573731)
      if(!(k%4)){
        const t=16-z/16
        b.box(3.366,rail-.568,z,.096,.164,1.26,light(0xffc06a,t))
      }
    }
    yield b
  }
}
