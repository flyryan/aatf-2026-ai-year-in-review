import {Group} from 'three'
import {rgb} from '../../opus/kit.ts'
import {Flex,skin,piece,cutout,disc,strip,pop,crease,ramp,mix,lerp,range,show,size,dim,asked,beside,stock,red,gold,cream,white,dark,bark,pane,water,foam,hand,
  sin,cos,PI,TAU,max,type Colour,type Face,type Fold,type Inks,type Made,type Sheets,type Stock,type V2,type V3} from './card.ts'

// The one everybody has folded: a sheet, then a hat, then its two ends are
// pulled apart and the hat turns inside out into a boat.
export function boat(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.7,.5),sail=beside(stock(0xfff3da,0xc08a55),colour),card=asked(red,colour)
  paint.uniforms.own.value=.16
  paint.uniforms.back.value.set(...rgb(0xf3dcb4),1)
  const mirror=(p:V3[]):V3[]=>[...p,...p.map(([x,y,z]):V3=>[x,y,-z])]
  // Bow, stern, rim, keel fore and aft, bilge, then the peak and its two feet.
  const flat=mirror([[-1.1,.012,.001],[1.1,.012,.001],[0,.012,.82],[-.5,.02,.001],[.5,.02,.001],[0,.02,.36],[0,.05,.02],[-.56,.04,.03],[.56,.04,.03]])
  const hat=mirror([[-.98,.02,.001],[.98,.02,.001],[0,.04,.5],[-.44,.55,.001],[.44,.55,.001],[0,.5,.2],[0,1.12,.012],[-.55,.42,.13],[.55,.42,.13]])
  const done=mirror([[-1.02,.66,.001],[1.02,.66,.001],[0,.42,.42],[-.46,0,.001],[.46,0,.001],[0,0,.24],[0,1.24,.014],[-.56,.36,.1],[.56,.36,.1]])
  const side=(o:number,turn:boolean):Face[]=>{
    const f=(c:number[]):number[]=>(turn?[...c].reverse():c).map(i=>i+o)
    return [[f([3,5,2,0]),card],[f([5,4,1,2]),dim(card,.9)],[f([7,8,6]),sail]]
  }
  const hull=new Flex(paint,{points:done,faces:[...side(0,false),...side(9,true)]}),swim=new Group()
  swim.add(hull.mesh)
  // A lantern at the bow, for coming home late.
  const lamp=piece(paint,[-.93,.6,0],s=>{
    s.tube([0,-.02,0],[-.03,.3,0],.014,.012,4,bark,0,false,false);s.tube([-.03,.3,0],[-.17,.33,0],.012,.01,4,bark,0,true,false);s.tube([-.155,.33,0],[-.155,.27,0],.005,.005,3,bark,0,false,false)
    s.tube([-.155,.13,0],[-.155,.24,0],.05,.06,6,pane,0,true,false);s.tube([-.155,.24,0],[-.155,.29,0],.075,.015,6,gold);s.tube([-.155,.105,0],[-.155,.13,0],.06,.06,6,gold)
  })
  swim.add(lamp)
  const pose:Fold=(k,b,wind)=>{
    const up=crease(.04,.44,k,.06),out=pop(.42,1,k,.2)
    hull.bend(done.map((d,i)=>lerp(lerp(flat[i],hat[i],up),d,out)))
    const calm=wind*ramp(.7,1,k),l=pop(.76,1,k,.3);show(lamp,l);size(lamp,l);paint.uniforms.power.value=.1+.75*ramp(.9,1,k)
    swim.position.y=-.05*out+.035*sin(b*.8)*calm
    swim.rotation.set(.07*sin(b*.62+1)*calm,.1*sin(b*.21)*calm,.055*sin(b*.8+.9)*calm)
  }
  return {parts:[swim],pose}
}

// Rings on the water, cut from the same blue as the river.
export const ripple=(s:Sheets,r:number,w:number,n:number,k:Stock,y=.03,long=.8)=>{
  for(let i=0;i<n;i++){
    const at=(j:number,q:number):V3=>{const a=j/n*TAU;return [cos(a)*q,y,sin(a)*q*long]}
    s.leaf([at(i+1,r),at(i,r),at(i,r+w),at(i+1,r+w)].reverse(),k,[0,2])
  }
}
// A pleated fan in the plane of the page, from one angle to another.
export function fan(s:Sheets,r:number,from:number,to:number,n:number,ink:Stock,{deep=.035,inner=.06,notch=.9}={}){
  const at=(i:number,q:number):V3=>{const a=mix(from,to,i/n);return [cos(a)*q,sin(a)*q,i%2?deep*q/r:-deep*q/r]}
  for(let i=0;i<n;i++)s.leaf([at(i,inner),at(i,i%2?r:r*notch),at(i+1,i%2?r*notch:r),at(i+1,inner)],i%2?ink:dim(ink,.86),[3])
}
// Out of the water and over. The body opens like a concertina from the tail.
export function fish(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.6,.12),wet=hand(ink.home(),1.6,0),leap=new Group(),orange=asked(stock(0xe5562f,0x7c1c10),colour),fin=gold
  paint.uniforms.own.value=.08;wet.uniforms.own.value=.3
  const path=(t:number):[V2,V2]=>{
    const [a,c,b]:V2[]=[[-.24,.46],[-.3,1.36],[.6,1.24]],u=1-t
    const p:V2=[u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]
    const d:V2=[u*(c[0]-a[0])+t*(b[0]-c[0]),u*(c[1]-a[1])+t*(b[1]-c[1])],l=Math.hypot(...d)
    return [p,[d[0]/l,d[1]/l]]
  }
  const ribs=[[0,.055,.03],[.14,.11,.055],[.32,.24,.12],[.52,.31,.165],[.7,.31,.175],[.86,.22,.14],[.96,.11,.08],[1,.055,.045]]
  const body=(open:number,b:number,wag:number)=>ribs.map(([t,h,w]):V3[]=>{
    const [p,d]=path(t*open),bend=wag*(1-t)**2*sin(b*1.7-t*2)
    return range(8).map((j):V3=>{const a=j/8*TAU,q=cos(a)*h*(cos(a)<0?.92:1.05);return [p[0]-d[1]*q,p[1]+d[0]*q,sin(a)*w+bend]})
  })
  // Two pale bands, and a pale belly.
  const scale=(i:number,j:number)=>i===2||i===5?beside(cream,colour):j===3||j===4||i>5?stock(0xffe2b0,0xc07a35):i%2?orange:dim(orange,.92)
  const flesh=new Flex(paint,skin(body(1,0,0),scale,{along:true,ends:[false,true]}))
  const tail=piece(paint,[0,0,0],s=>{fan(s,.46,2.35,3.65,7,fin,{notch:.84});fan(s,.46,3.9,5.1,7,fin,{notch:.84})})
  const crest=piece(paint,[0,0,0],s=>fan(s,.34,1.5,2.9,7,fin,{inner:.02}))
  const fins=[1,-1].map(z=>piece(paint,[0,0,z*.17],s=>fan(s,.3,3.3,4.6,5,fin)))
  const [e,ed]=path(.865),face=piece(paint,[0,0,0],s=>{
    for(const z of [1,-1]){
      const c:V3=[e[0]-ed[1]*.055,e[1]+ed[0]*.055,z*.1]
      s.tube(c,[c[0],c[1],z*.158],.085,.078,10,white,0,true,false)
      disc(s,[c[0]+.012,c[1],z*.166],[.045,0,0],[0,z*.045,0],8,dark);disc(s,[c[0]+.026,c[1]+.018,z*.172],[.014,0,0],[0,z*.014,0],5,white)
    }
  })
  const [tip,td]=path(1),lips=piece(paint,[0,0,0],s=>s.tube([tip[0]-td[0]*.02,tip[1]-td[1]*.02,0],[tip[0]+td[0]*.025,tip[1]+td[1]*.025,0],.05,.036,8,red,0,true,false));face.add(lips)
  leap.add(flesh.mesh,tail,crest,...fins,face)
  // The splash stands up around it, petal by petal.
  const n=11,petals=range(n).map(i=>{
    const g=new Group(),high=.3+.13*((i*7)%5)/4
    g.rotation.y=i/n*TAU;g.position.x=-.12
    const p=piece(wet,[0,.02,.3],s=>strip(s,[[0,0,0],[0,high*.55,.07],[0,high*.9,.17],[0,high,.28]],i=>[[.1,.085,.05,.004][i],0,0],i%2?water:foam))
    g.add(p);return {g,p}
  })
  const rings=[.44,.74,1.02].map((r,i)=>piece(wet,[0,0,0],s=>ripple(s,r,.1-.02*i,16,i%2?foam:water,.022+.004*i),false))
  rings.forEach(r=>{r.position.x=-.12})
  const drops=range(5).map(i=>piece(wet,[[-.66,.72,.18],[.22,.6,.32],[.5,.62,-.1],[-.2,.5,-.4],[.74,.8,.12]][i] as V3,s=>{
    const r=.06+.02*(i%3)
    for(const t of [0,1])s.leaf(([[0,-r,0],[r*.7,0,0],[0,r*1.7,0],[-r*.7,0,0]] as V3[]).map(([x,y,z]):V3=>t?[z,y,x]:[x,y,z]),i%2?foam:water)
  }))
  const pose:Fold=(k,b,wind)=>{
    rings.forEach((r,i)=>{const o=pop(.0+i*.07,.5+i*.07,k,.1);show(r,o);const w=1+.05*sin(b*.9-i*1.3)*wind;size(r,o*w,1,o*w)})
    petals.forEach(({p},i)=>{const o=pop(.1+(i*5%n)*.018,.62+(i*5%n)*.018,k,.2);show(p,o);p.rotation.x=1.5*(1-o)+.05*sin(b*1.1+i*2)*wind;p.scale.y=max(.02,.3+.7*o)})
    const open=mix(.03,1,crease(.22,.74,k,.05)),wag=.075*wind,out=ramp(.2,.42,k)
    leap.visible=out>.01
    flesh.bend(body(open,b,wag).flat().map(([x,y,z]):V3=>[x,max(.02,y*out),z*out]))
    const [p,d]=path(0),swing=wag*sin(b*1.7)
    tail.position.set(p[0],p[1]*out,swing);tail.rotation.set(0,.5*sin(b*1.7-.9)*wind,Math.atan2(d[1],d[0]));size(tail,pop(.3,.75,k,.2))
    const [q,f]=path(.5*open);crest.position.set(q[0]-f[1]*.24,q[1]+f[0]*.24,0);crest.rotation.z=Math.atan2(f[1],f[0]);size(crest,pop(.6,.95,k,.2))
    const [m,g]=path(.62*open)
    fins.forEach((o,i)=>{const z=i?-1:1;o.position.set(m[0]+g[1]*.06,m[1]-g[0]*.06,z*.165);o.rotation.set(z*(-.75-.22*sin(b*1.7+1)*wind),0,Math.atan2(g[1],g[0]),'ZXY');size(o,pop(.64,.98,k,.2))})
    const see=pop(.7,.96,k,.2);show(face,see);size(face,1,1,see)
    leap.position.y=.05*sin(b*.85)*wind;leap.rotation.z=.05*sin(b*.85+.7)*wind
    drops.forEach((o,i)=>{const up=pop(.5+i*.05,.9+i*.02,k,.3);show(o,up);size(o,up);o.position.y=[.72,.6,.62,.5,.88][i]*(.2+.8*up)+.05*sin(b*1.2+i*1.9)*wind;o.rotation.y=b*.3*wind+i})
  }
  return {parts:[leap,...petals.map(p=>p.g),...rings,...drops],pose}
}

// Up for air. The back swells out of the page from the head to the tail, and
// the spout uncurls last.
export function whale(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.35,.3),wet=hand(ink.home(),1.6,0),swim=new Group(),skinOf=asked(stock(0x2f8792,0x0b3d4c),colour),throat=beside(stock(0xfbe7c4,0xb07a45),colour)
  // Along the body: where, how high its middle is, how tall and how wide.
  const ribs=[[-1.02,.74,.05,.06],[-.9,.6,.09,.1],[-.7,.38,.16,.18],[-.42,.2,.31,.33],[-.05,.19,.44,.5],[.35,.2,.5,.58],[.72,.2,.48,.56],[.98,.2,.36,.43],[1.12,.2,.2,.25]]
  const n=10,rise=.1,rib=([x,y,h,w]:number[]):V3[]=>range(n).map((j):V3=>{const a=(j+.5)/n*TAU;return [x,max(.015,y+rise+cos(a)*h),sin(a)*w]})
  const shape=ribs.map(rib),tone=(i:number,j:number)=>i>1&&j>1&&j<7?i%2?throat:dim(throat,.93):i%2?skinOf:dim(skinOf,.93)
  const body=new Flex(paint,skin(shape,tone,{along:true,ends:[false,true]}))
  const half:V2[]=[[0,-.03],[.1,.05],[.36,.12],[.56,.34],[.32,.34],[.1,.27],[0,.2]]
  const fluke=piece(paint,[-1.04,.86,0],s=>{
    const big=half.map(([x,y]):V2=>[x*1.12,y*1.12]);cutout(s,big,skinOf,{depth:.03});cutout(s,big.map(([x,y]):V2=>[-x,y]).reverse(),dim(skinOf,.9),{depth:.03})
  })
  const fins=[1,-1].map(z=>piece(paint,[.3,.24,z*.55],s=>{
    const o:V2[]=[[-.16,0],[.1,0],[.02,.24],[-.2,.44],[-.27,.4]]
    cutout(s,z>0?o:o.map(([x,y]):V2=>[x,y]),dim(skinOf,.86),{depth:.03})
  }))
  const face=piece(paint,[0,0,0],s=>{
    for(const z of [1,-1]){
      const at=(x:number,y:number,o:number):V3=>[x,y+rise,z*o]
      s.tube(at(.7,.43,.42),at(.71,.44,.505),.07,.06,9,white,0,true,false)
      disc(s,at(.715,.44,.512),[.04,0,0],[0,z*.04,0],8,dark);disc(s,at(.73,.455,.517),[.013,0,0],[0,z*.013,0],5,white)
      // A long contented mouth.
      const lip:V3[]=[at(1.0,.25,.44),at(.82,.235,.535),at(.62,.27,.585),at(.52,.33,.578)];strip(s,z>0?[...lip].reverse():lip,[0,.012,0],dark)
    }
  })
  swim.add(body.mesh,fluke,...fins,face)
  // The spout is curled paper ribbon, and it is carrying somebody's boat.
  const curls=range(7).map(i=>{
    const g=new Group(),last=i===6,far=.3+.07*(i%2),high=last?.56:.4+.07*(i%3)
    g.rotation.y=i/6*TAU+.3
    const line=range(10).map((j):V3=>{
      const t=j/9;if(last)return [.02*sin(t*9),high*t,0]
      if(t<.7){const u=t/.7;return [far*(1-cos(u*PI*.56)),high*sin(u*PI*.52),0]}
      const u=(t-.7)/.3;return [far*1.18+.075*sin(u*PI*1.25),high*.98-.1*(1-cos(u*PI*1.25)),0]
    })
    g.add(piece(wet,[0,0,0],s=>strip(s,line,j=>[0,0,last?.06:j>8?.006:.05-.02*(j/9)],i%2?foam:water)))
    return g
  })
  const rider=piece(paint,[0,.55,0],s=>{
    for(const z of [1,-1]){
      const f=(p:V3[],k:Stock)=>s.leaf(z>0?p:p.map(([x,y,q]):V3=>[x,y,-q]).reverse(),k)
      f([[-.1,0,0],[0,0,.06],[0,.09,.1],[-.23,.14,0]],red);f([[0,0,.06],[.1,0,0],[.23,.14,0],[0,.09,.1]],dim(red,.9));f([[-.13,.08,.03],[.13,.08,.03],[0,.27,0]],cream)
    }
  })
  const spout=new Group();spout.position.set(.42,.78,0);spout.add(...curls,rider);swim.add(spout)
  const wave=(x0:number,x1:number,count:number,high:number)=>{
    const top:V2[]=[]
    for(let i=0;i<count;i++){const w=(x1-x0)/count,x=x0+i*w;top.push([x,.05],[x+w*.3,high*.72],[x+w*.62,high],[x+w*.8,high*.8])}
    return [[x0,0],[x1,0],[x1,.05],...top.reverse()] as V2[]
  }
  const waves=([[-1.1,1.2,5,.2,.66,foam],[-.9,1.05,4,.17,.84,water],[-1.1,1.2,5,.2,-.64,water]] as [number,number,number,number,number,Stock][])
    .map(([a,c,m,h,z,s])=>{const g=piece(wet,[0,0,z],o=>cutout(o,wave(a,c,m,h),s,{depth:.03}));return g})
  const all=new Group();all.rotation.y=-.38;all.add(swim,...waves)
  const pose:Fold=(k,b,wind)=>{
    const slow=wind*ramp(.8,1,k)
    body.bend(shape.flatMap((r,i)=>{
      const up=crease(.1+(8-i)*.035,.46+(8-i)*.035,k,.14),lift=.05*(1-i/8)**2*sin(b*.7)*slow
      // Never quite flat, or the two sides of the paper show through each other.
      return r.map(([x,y,z]):V3=>[x,.014+(y-.014)*max(.05,up)+lift,z*(1.25-.25*up)])
    }))
    const t=pop(.55,.95,k,.2);show(fluke,t);size(fluke,t);fluke.position.y=.05+.81*crease(.38,.74,k,.14)+.05*sin(b*.7)*slow
    fluke.rotation.set(-.35+1.2*(1-t)+.2*sin(b*.7-.5)*slow,.95,.1)
    fins.forEach((f,i)=>{const o=pop(.45,.85,k,.2);show(f,o);f.rotation.x=(i?-1:1)*mix(1.5,1.05+.12*sin(b*.7+1)*slow,o);size(f,o)})
    const see=pop(.5,.8,k,.2);show(face,see);size(face,1,see*crease(.13,.5,k,.14),1)
    curls.forEach((g,i)=>{const o=pop(.62+i*.025,.94+i*.01,k,.25),puff=1+.09*sin(b*1.3+i)*wind;show(g,o);size(g,o*(1+.05*sin(b*1.3+i+1)*wind),o*puff,o)})
    const r=pop(.8,1,k,.35);show(rider,r);size(rider,1.15*r);rider.position.y=.55*r+.045*sin(b*1.3)*wind;rider.rotation.set(.1*sin(b*.9)*wind,.4+b*.12*wind,.12*sin(b*1.3+.8)*wind)
    swim.position.y=.03*sin(b*.7+1)*slow;swim.rotation.z=.025*sin(b*.7)*slow
    waves.forEach((w,i)=>{const o=pop(i*.06,.4+i*.06,k,.2);show(w,o);w.rotation.x=-1.5*(1-o);w.position.x=.09*sin(b*.6+i*2.2)*wind})
  }
  return {parts:[all],pose}
}
