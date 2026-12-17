import * as T from 'three'
import { PI, cos, group, inst, sin, type Designer, type SetDesign } from './set.ts'
import { mix, out, pop, rand, sat, smooth, sprint, TAU } from './math.ts'
import { Casting, dial, halo, lacquer, printSurface } from './press-casting.ts'

const midnight=0x101c34, iron=0x2b4563, seam=0x060f21, copper=0xba5d26
const brass=0xf5af40, warm=0xffe59b, red=0xec3034, jade=0x47ebdb
const rows=[6,9,9,7]

function keycap(set:SetDesign,parent:T.Group,metal:T.Material) {
  const base=group(parent)
  const key=group(base)
  const socket=new Casting()
  socket.box(seam,0,0,-.44,2.8,2.8,.45,.23)
  socket.box(iron,0,0,-.3,2.76,2.76,.31,.14)
  socket.box(brass,0,0,-.12,2.59,2.59,.12,.06)
  socket.box(midnight,0,0,-.045,2.5,2.5,.11,.055)
  for(const a of [-1,1])for(const b of [-1,1])socket.rivet(1.08*a,1.08*b,.04,.075)
  socket.pin(iron,0,0,.1,.72,.26)
  for(let i=0;i<4;i++)socket.ring(i===3?warm:copper,0,0,.22+i*.08,.65,.065)
  set.obj(base,socket.geometry(),metal)
  const cap=new Casting()
  cap.box(0x61162a,0,0,-.155,2.23,2.23,.54,.17)
  cap.box(0xc51931,0,0,.046,2.16,2.16,.48,.18)
  cap.box(0xff9f69,0,0,.245,2.055,2.055,.26,.13)
  cap.box(red,0,0,.28,2.01,2.01,.24,.12)
  set.obj(key,cap.geometry(),metal)
  const {c,face}=printSurface(set,256,256)
  c.textAlign='center';c.textBaseline='middle';c.font='800 208px Gotham, sans-serif'
  c.fillStyle='#891c2c';c.fillText('C',127,145)
  c.fillStyle='#fff5c7';c.fillText('C',127,135)
  set.plane(key,1.82,1.82,face,0,0,.406)
  return (t:number)=>{
    const down=smooth(2.12,2.45,t)-out((t-2.51)/.33)
    const turn=sprint((t-2.52)/1.45)
    base.visible=t<3.97
    base.scale.setScalar((.6+.89*pop(t/.82))*(1-turn))
    base.rotation.set(.55+sin(.9*t)*.11+turn*1.9,-.49+.21*t+turn*3,.2-.09*t-.3*turn)
    base.position.set(0,mix(-1,.18,pop(t/.76))+.11*sin(t*2)-.12*down,0)
    key.position.z=.68-.34*down+.045*sin(4*t)
  }
}

function pedestal(set:SetDesign,p:T.Group,metal:T.Material) {
  const b=new Casting()
  b.box(seam,0,0,0,6.42,.58,2.02,.14)
  b.box(iron,0,.24,0,6.46,.17,2.05,.08)
  b.box(copper,0,-.18,0,6.34,.21,2.04,.075)
  b.box(brass,0,-.11,0,6.32,.045,2.055)
  b.box(midnight,0,-.265,0,6.21,.22,1.96,.09)
  for(const s of [-1,1]){
    b.box(iron,2.69*s,-.36,0,.64,.25,1.63,.09)
    b.box(seam,2.69*s,-.48,0,.76,.11,1.63,.045)
    b.box(red,2.91*s,.036,.01,.43,.39,2.08,.09)
    b.rivet(2.91*s,.04,1.06,.057)
    for(let i=0;i<9;i++)b.box(warm,s*(1.12+.159*i),.025,1.03,.066,.15,.026,0,-.45)
  }
  b.box(seam,0,0,1.02,2.01,.74,.19,.08)
  b.box(brass,0,0,1.1,1.93,.66,.14,.06)
  set.obj(p,b.geometry(),metal)
  const total=dial(set,384,128)
  set.plane(p,1.79,.55,total.face,0,0,1.175)
  return total
}

function roof(set:SetDesign,p:T.Group,metal:T.Material,i:number) {
  const cap=new Casting()
  cap.box(iron,0,.037,0,1.46,.11,1.33,.036)
  cap.box(brass,0,.085,0,1.37,.069,1.29,.023)
  cap.box(midnight,0,.16,0,1.19,.14,1.03,.041)
  const x=i%2===0?.24:-.24
  const height=[.53,.98,.63,.75][i]
  cap.box(iron,-x,.29,0,.36,.25,.6,.028)
  for(let k=0;k<3;k++)cap.box(seam,-x,.235+k*.056,.31,.29,.024,.02)
  cap.pin(iron,x,.23,0,.16,.28,0,PI/2)
  cap.pin(brass,x,height/2,0,.038,height,0,PI/2)
  for(let j=0;j<3;j++)cap.pin(red,x,.38+j*.087,0,.045,.05,0,PI/2)
  if(i===1||i===3) {
    for(let j=0;j<3;j++)cap.box(warm,x,height-.1-j*.09,0,.23+.13*j,.024,.04)
  }
  set.obj(p,cap.geometry(),metal)
  set.puck(p,.069,.11,set.flat(0xff6138),x,height,0,16)
  return {x,height}
}

type Pane={x:number,y:number,rank:number,tone:T.Color}
function panes(){
  // 125 rows × 8 windows. One pane in each of 16 monitors starts lit.
  const groups:Pane[][]=[]
  const others:Pane[]=[]
  for(let i=0;i<16;i++){
    const group:Pane[]=[]
    const count=rows[i%4]+(i===13?1:0)
    for(let y=0;y<count;y++)for(let x=0;x<8;x++){
      const colour=rand(y*233+i*1009+x)
      const seed=group.length===Math.floor(count/2)*8+3
      const pane={x:(x-3.5)*.147,y:(y-(count-1)/2)*(.83/count),
        rank:seed?i:16+Math.floor(i/4)*9+y+sin(i*5)*2+rand(i*213+y*88+x)*7,
        tone:new T.Color(colour<.48?0xffdb78:colour<.65?0xfffcd0:colour<.83?0xff9946:0x72fff1)}
      group.push(pane)
      if(!seed)others.push(pane)
    }
    groups.push(group)
  }
  others.sort((a,b)=>a.rank-b.rank).forEach((p,i)=>p.rank=i+16)
  return groups
}

export const city:Designer=set=>{
  const metal=lacquer(),stage=group(set.root),board=group(stage)
  const playKey=keycap(set,set.root,metal)
  const base=group(board),counter=pedestal(set,base,metal)
  const quads=set.shape('city-quad',()=>new T.PlaneGeometry(1,1))
  const lamp=set.flat(0xffffff),light=halo(set)
  const buildings=new Casting()
  buildings.box(seam,0,0,0,1.39,1.02,1.21,.102)
  buildings.box(iron,0,0,.02,1.37,.98,1.23,.081)
  buildings.box(midnight,0,0,.61,1.28,.91,.104,.045)
  buildings.box(0x071527,0,0,.67,1.185,.833,.042,.02)
  for(const s of [-1,1]){
    buildings.box(0x476687,s*.66,0,0,.061,.97,1.24,.028)
    buildings.box(copper,s*.657,0,.631,.026,.85,.031)
    buildings.box(brass,s*.654,.401,.64,.056,.103,.035)
    buildings.box(0x183253,s*.61,0,.644,.043,.88,.066)
    for(let k=0;k<6;k++)buildings.box(seam,s*.696,.23-k*.09,-.11,.02,.024,.46)
  }
  buildings.box(0x668cab,0,-.471,.361,1.19,.027,.47)
  buildings.box(brass,0,-.449,.656,.53,.031,.031)
  const shells=set.batch(board,buildings.geometry(),metal,16)
  const monitors=set.batch(board,quads,lamp,16)
  const symbols=set.batch(board,quads,lamp,16*8)
  const glass=set.batch(board,quads,light,16)
  const beacons=set.batch(board,quads,light,4)
  const towers=Array.from({length:4},(_,i)=>{
    const head=group(board)
    const {x,height}=roof(set,head,metal,i)
    return {head,x,height}
  })
  const windows=set.batch(board,quads,lamp,1000)
  const scatter=set.batch(board,quads,light,1000)
  const slots=panes()
  const sun=new T.PointLight(0xffc351,1,8,2)
  sun.position.set(-1.5,0,3.4);board.add(sun)
  const tint=new T.Color(),tint2=new T.Color()
  const facing=rows.map(n=>.47+.08*n)
  const fronts=[-.18,.08,-.05,.035]
  const rises=[0,0,-.03,0]
  for(let i=0;i<16;i++){
    const on=i===1?warm:i%3===2?0x7be6ff:jade
    glass.setColorAt(i,tint.set(on).multiplyScalar(.29))
    for(let k=0;k<8;k++)symbols.setColorAt(i*8+k,tint.set(k===4?warm:on))
    for(const w of slots[i]){
      windows.setColorAt(w.rank,w.tone)
      scatter.setColorAt(w.rank,tint.copy(w.tone).multiplyScalar(.33))
    }
  }
  for(let i=0;i<4;i++)beacons.setColorAt(i,tint.set(0xff4924))
  return f=>{
    const nov=f.index===11,t=f.t
    const a=nov?18:t
    const active=nov?(16+Math.floor(984*smooth(.98,5.79,t))):Math.min(16,Math.max(0,Math.floor((a-5.5)/.24)+1))
    const unfold=nov?smooth(.27,1.08,t):0
    const tall=smooth(9.05,12.8,a)
    const rise=pop(sat((a-2.68)/1.16))
    playKey(a)
    stage.visible=rise>0
    if(!stage.visible)return
    stage.position.y=-1.7*(1-rise)+.085*sin(t*.97)
    stage.scale.setScalar((.4+.52*rise)*(1+.07*sin(t*.48)*tall))
    const tilt=f.motion?f.input.x:0
    board.rotation.set(.147+.052*sin(t*.69)+.18*(1-tall),.23*cos(t*.51)+.085*tilt-(1-rise)*1.1,.021*sin(t*.87))
    const floor=-2.33
    base.position.y=floor-.31
    counter.write(active===1000?'1,000':String(active),active===1000?'#ffe592':'#83fff0')
    sun.intensity=nov?1+active*.003:.5
    for(let i=0;i<4;i++){
      const {head,x,height}=towers[i]
      const s=pop(sat((a-10.15-i*.25)/1.48))
      const top=floor+4*mix(1,facing[i],tall)+rises[i]*tall
      head.visible=s>0
      head.position.set((i-1.5)*1.502,top,fronts[i])
      head.scale.set(1,s,1)
      const size=(.43+.21*sin(4*t+i*3))*s
      inst(beacons,i,head.position.x+x,top+height*s,fronts[i]+.076,size,size,1)
    }
    windows.count=scatter.count=nov?active:0
    let lines=0
    for(let i=0;i<16;i++){
      const col=i%4,row=Math.floor(i/4)
      const h=mix(1,facing[col],tall)
      const land=pop(sat((a-3.1-.11*i)/.79))
      const x=(col-1.5)*1.502*land
      const y=mix(-.04,floor+(row+.5)*h+rises[col]*tall,land)
      const z=fronts[col]+.72*(1-land)
      const q=Math.max(.0001,land)
      const bright=sat((a-5.5-.24*i)/.22)
      inst(shells,i,x,y,z,q,q*h,q)
      inst(monitors,i,x,y,z+.695*q,1.16*q,.814*q*h,1)
      monitors.setColorAt(i,tint.set(0x102540).lerp(tint2.set(0x135068),bright*(1-unfold)))
      inst(glass,i,x,y,z+.719*q,2.1*q*bright*(1-unfold),1.69*q*h,1)
      if(bright>0&&unfold<1){
        const scale=bright*(1-unfold)
        const glyph=(dx:number,dy:number,w:number,d:number,angle=0)=>{
          inst(symbols,lines++,x+dx,y+dy*h,z+.703*q,w*scale,d*h*scale,1,0,0,angle)
        }
        const blink=sin((a-i)*8)>-.18?1:.18
        glyph(-.415,.26,.149,.049,-.6)
        glyph(-.415,.18,.149,.049,.6)
        glyph(-.214,.17,.168*blink,.052)
        for(let j=0;j<5;j++){
          const width=(.24+.62*rand(i*26+j+Math.floor(a*2.8)))*smooth(0,1.2,a-5.53-.24*i)
          glyph(-.48+.5*width+(j===1?.11:0),.035-j*.081,width,.03)
        }
      }
      if(nov){
        for(const b of slots[i]){
          if(b.rank>=active)continue
          const s=b.rank<16?unfold:Math.min(1,(active-b.rank)*.16+smooth(5.75,5.94,t))
          const xx=x+b.x,yy=y+b.y*h,zz=z+.702
          inst(windows,b.rank,xx,yy,zz,.097*s,.064*h*s,1)
          inst(scatter,b.rank,xx,yy,zz+.004,.31*s,.225*h*s,1)
        }
      }
    }
    symbols.count=lines
    for(const b of [shells,monitors,symbols,glass,beacons,windows,scatter])b.instanceMatrix.needsUpdate=true
    monitors.instanceColor!.needsUpdate=true
    // Keep zero or very small scales out of the view during the opening swing.
    board.visible=rise>.015
  }
}
