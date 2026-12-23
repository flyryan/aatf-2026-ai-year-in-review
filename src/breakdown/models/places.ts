import {Group,Vector3} from 'three'
import {pleats} from '../../opus/town.ts'
import {rand} from '../../stage/math.ts'
import {ripple} from './water.ts'
import {skin,lay,piece,cutout,disc,strip,round,pop,crease,ramp,mix,range,show,size,dim,warm,asked,beside,stock,red,teal,gold,plum,cream,white,dark,bark,iron,stone,pane,ember,water,foam,hand,
  sin,cos,PI,TAU,max,type Colour,type Fold,type Inks,type Made,type Sheets,type Stock,type V2,type V3} from './card.ts'

// Tower stages slide up out of each other, half a turn at a time. Then the
// lamp comes on, and a wedge of yellow paper goes round.
export function lighthouse(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=ink.home(),tiles=ink.roof(),light=ink.moon(),n=8,turn=TAU/16
  const rock=piece(paint,[0,0,0],s=>{
    const ring=(y:number,r:number,o:number)=>range(9).map((i):V3=>{const a=i/9*TAU,q=r*(.84+.32*rand(i*3.1+o));return [sin(a)*q,y*(.8+.4*rand(i*1.7+o)),cos(a)*q]})
    const slate=stock(0x5e7682,0x25353f)
    lay(s,skin([ring(0,.86,1),ring(.17,.76,2),ring(.3,.58,3),range(9).map((i):V3=>[sin(i/9*TAU)*.42,.34,cos(i/9*TAU)*.42])],(i,j)=>dim(slate,.86+.14*((i+j)%2)),{ends:[false,true]}))
  })
  const band=asked(red,colour),high=.38,r=(y:number)=>.43-.092*y,bands=range(5).map(i=>piece(paint,[0,0,0],s=>{
    const y=i*high,k=warm(i%2?beside(cream,colour):band,.24)
    lay(s,skin([round(0,r(y),n,turn),round(high,r(y+high),n,turn)],(_,j)=>j%2?k:dim(k,.95)))
    // A door, and a window on each side as you climb.
    const face=(a:number,w:number,h:number,up:number,s0:Stock,out=.012)=>{
      const q=r(y+up+h/2)*cos(turn)+out,at=(x:number,Y:number):V3=>[sin(a)*q+cos(a)*x,Y,cos(a)*q-sin(a)*x]
      s.leaf([at(-w/2,up),at(w/2,up),at(w/2,up+h),at(-w/2,up+h)],s0)
    }
    if(!i){face(0,.27,.34,0,white,.014);face(0,.2,.3,0,teal,.03)}
    for(const [row,a] of [[1,PI/2],[1,-PI/2],[2,0],[3,PI],[3,PI/2],[4,-PI/2]])if(row===i){face(a,.18,.22,.08,white,.014);face(a,.12,.16,.11,pane,.03)}
  }))
  const top=.33+5*high,deck=piece(paint,[0,top,0],s=>{
    lay(s,skin([round(-.05,.2,n,turn),round(0,.36,n,turn),round(.05,.36,n,turn)],i=>i?cream:dim(cream,.8),{ends:[false,true]}))
    const posts=round(.05,.335,n,turn)
    posts.forEach((p,i)=>{
      const q=posts[(i+1)%n]
      s.tube(p,[p[0],.21,p[2]],.013,.013,3,iron,0,false,false);s.tube([p[0],.2,p[2]],[q[0],.2,q[2]],.013,.013,3,iron,0,false,false)
    })
  })
  const lamp=piece(paint,[0,top+.05,0],s=>{
    lay(s,skin([round(0,.2,n,turn),round(.3,.2,n,turn)],pane))
    for(const p of round(0,.208,n,turn))s.tube(p,[p[0],.3,p[2]],.017,.017,3,iron,0,false,false)
  })
  const cap=piece(tiles,[0,top+.35,0],s=>{
    lay(s,skin([round(0,.29,n,turn),round(.03,.29,n,turn),round(.3,.03,n,turn)],(_,j)=>j%2?band:dim(band,.86)))
    s.leaf([...round(0,.29,n,turn)].reverse(),dark,[0,1,2,3]);s.tube([0,.28,0],[0,.36,0],.035,.05,6,gold);s.tube([0,.36,0],[0,.52,0],.012,.004,4,iron)
  })
  // It has a little sea of its own, and a gull that goes round the other way.
  const sea=ink.home(),swell=[0,1].map(i=>piece(sea,[0,0,0],s=>ripple(s,[.86,1.1][i],[.2,.07][i],18,i?foam:water,.02+.005*i,1),false)),gull=new Group()
  const gullOf=stock(0xfffaf0,0x9db4c4),flaps=[-1,1].map(x=>piece(sea,[0,0,0],s=>{
    const q=1.5,b=(p:V3[]):V3[]=>p.map(([X,y,z])=>[X*q,y*q,z*q])
    const p:V3[]=b([[x*.01,0,.07],[x*.17,.05,.05],[x*.17,.05,-.02],[x*.01,0,-.05]]),t:V3[]=b([[x*.17,.05,.05],[x*.36,.0,-.05],[x*.17,.05,-.02]])
    s.leaf(x>0?p:[...p].reverse(),gullOf);s.leaf(x>0?t:[...t].reverse(),stock(0x7f95a3,0x3a4c58))
  }))
  const bird=piece(sea,[0,0,0],s=>{s.tube([0,-.015,-.23],[0,0,.03],.012,.066,5,gullOf,0,false,false);s.tube([0,0,.03],[0,.03,.2],.066,.036,5,gullOf,0,false,false);s.tube([0,.03,.2],[0,.018,.29],.03,.002,4,gold,0,false,false)})
  gull.add(bird,...flaps)
  const ray=stock(0xffe9a8,0xb87a24,0,.8),beam=piece(light,[0,top+.2,0],s=>{
    for(const x of [1,-1]){
      const w:V3[]=[[x*.22,-.035,0],[x*1.5,-.25,0],[x*1.5,.25,0],[x*.22,.035,0]],uv:V2[]=[[.02,.45],[.95,.3],[.95,.7],[.02,.55]]
      s.leaf(x>0?w:[...w].reverse(),ray,[],x>0?uv:[...uv].reverse())
      const v:V3[]=[[x*.22,0,.02],[x*1.42,0,.16],[x*1.42,0,-.16],[x*.22,0,-.02]]
      s.leaf(x>0?v:[...v].reverse(),dim(ray,.93),[],x>0?uv:[...uv].reverse())
    }
  },false)
  const pose:Fold=(k,b,wind)=>{
    const g=pop(0,.4,k,.16);show(rock,g);size(rock,mix(.7,1,g),g,mix(.7,1,g))
    swell.forEach((o,i)=>{const u=pop(.0+i*.08,.44+i*.08,k,.12)*(1+.03*sin(b*.6-i*1.4)*wind);show(o,u);size(o,u,1,u)})
    const fly=ramp(.7,1,k),a=1.1+b*.16*wind,beatOf=b*1.4;show(gull,fly);gull.position.set(cos(a)*1.02,mix(.3,1.62,fly)+.12*sin(b*.31)*wind,-sin(a)*1.02);gull.rotation.set(0,a+PI,.28,'YXZ')
    flaps.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(.12+.42*sin(beatOf)*max(0,sin(b*.2))*wind)})
    const up=(i:number)=>crease(.1+i*.09,.34+i*.09,k,.12)
    let y=.33*g
    bands.forEach((o,i)=>{const u=up(i);show(o,ramp(.06,.12,k));o.position.y=y;o.scale.y=max(.004,u);o.rotation.y=(1-u)*PI*(i%2?.5:-.5);y+=high*u})
    const u=pop(.52,.86,k,.2);show(deck,u);size(deck,u);deck.position.y=y
    const l=pop(.6,.9,k,.2);show(lamp,l);size(lamp,1,l,1);lamp.position.y=y+.05
    const c=pop(.66,.96,k,.3);show(cap,c);size(cap,1,c,1);cap.position.y=y+.05+.3*l+.5*(1-c)
    const on=ramp(.84,1,k);paint.uniforms.power.value=.12+.68*on;light.uniforms.power.value=.4
    show(beam,on);size(beam,on);beam.position.y=y+.2;beam.rotation.y=-.5-b*.24*wind
  }
  return {parts:[...swell,rock,...bands,deck,lamp,cap,beam,gull],pose}
}

// Six walls lie round the middle like petals. They close, the cap drops on
// and the four sails open out of one.
export function windmill(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=ink.home(),tiles=ink.roof(),lo=.56,hi=.36,h=1.32,flat=cos(PI/6),lean=Math.atan((lo-hi)*flat/h),tall=h/cos(lean)
  const wall=warm(asked(stock(0xfbe3bd,0xa8683a),colour)),walls=range(6).map(i=>{
    const g=new Group();g.rotation.y=i*PI/3
    g.add(piece(paint,[0,0,lo*flat],s=>{
      s.board([[-lo/2,0,0],[lo/2,0,0],[hi/2,tall,0],[-hi/2,tall,0]],.04,wall)
      const window=(y:number,w:number,t:number)=>{
        s.box(0,y-.04,.01,w+.08,t+.08,.04,white);s.leaf([[-w/2,y,.034],[w/2,y,.034],[w/2,y+t,.034],[-w/2,y+t,.034]],pane);s.box(0,y,.036,.02,t,.01,white)
      }
      if(!i){
        s.box(0,0,.02,.34,.6,.04,white);s.board([[-.13,0,.055],[.13,0,.055],[.13,.55,.055],[-.13,.55,.055]],.03,teal);s.box(.08,.27,.06,.035,.035,.03,gold)
        window(.82,.15,.2)
      }else if(i!==1&&i!==5)window(.56,.18,.24)
    }))
    return g
  })
  const cap=piece(tiles,[0,h-.02,0],s=>{
    pleats(s,0,.5,.56,12,red,PI/12,.9);s.leaf([...round(0,.45,12,0)].reverse(),bark,[0,1,2,3])
    s.tube([0,.5,0],[0,.66,0],.035,.02,5,gold)
  })
  const hub=piece(paint,[0,h+.14,0],s=>{s.tube([0,0,.2],[0,0,.62],.05,.05,6,bark);s.tube([0,0,.6],[0,0,.68],.1,.075,8,gold)})
  // Two sacks by the door, tied at the neck.
  const flour=stock(0xf0d9ae,0x8a5a2a),sacks=([[.5,.62,.0],[.74,.42,.5]] as V3[]).map(([x,z,t])=>piece(paint,[x,0,z],s=>{
    const at=(y:number,r:number,n=8)=>round(y,r,n,t+PI/8,r*.8)
    lay(s,skin([at(0,.13),at(.09,.165),at(.23,.145),at(.31,.05),at(.38,.085)],(i,j)=>i===2&&j%2?dim(flour,.93):flour));s.tube([0,.295,0],[0,.325,0],.062,.062,8,red,0,false,false)
  }))
  const mill=new Group(),long=1.02,sailing=hand(ink.home(),1.4);sailing.uniforms.own.value=.16
  const sails=range(4).map(i=>piece(sailing,[0,0,0],s=>{
    s.box(0,0,0,.05,long,.04,bark)
    const l=.03,r=.29,a=.2,b=long
    s.leaf([[l,a,-.012],[r,a,-.012],[r,b,-.012],[l,b,-.012]],i%2?cream:red)
    // The lattice in front of the cloth.
    for(const x of [r,(l+r)/2])s.box(x,a,0,.02,b-a,.02,bark)
    for(let q=0;q<=5;q++)s.box((l+r)/2,mix(a,b-.02,q/5),.004,r-l,.02,.02,bark)
  }))
  mill.add(...sails);mill.position.set(0,h+.14,.63)
  const pose:Fold=(k,b,wind)=>{
    walls.forEach((g,i)=>{const u=crease(.02+i*.035,.4+i*.035,k,.1);g.children[0].rotation.x=mix(PI/2-.02,-lean,u)})
    const c=pop(.52,.84,k,.26);show(cap,c);size(cap,mix(.5,1,c),c,mix(.5,1,c));cap.position.y=h-.02+.7*(1-ramp(.5,.62,k))
    const u=pop(.62,.88,k,.2);show(hub,u);size(hub,u);show(mill,u);size(mill,mix(.3,1,u))
    // They leave the first one a quarter turn at a time.
    sails.forEach((g,i)=>{g.rotation.z=i*PI/2*crease(.66+i*.01,.86+i*.045,k,.16)})
    mill.rotation.z=-.42-b*.17*wind
    sacks.forEach((g,i)=>{const o=pop(.7+i*.08,.94+i*.06,k,.3);show(g,o);size(g,1.06-.06*o,o,1.06-.06*o);g.rotation.z=i?-.1:.04})
    paint.uniforms.power.value=.1+.72*ramp(.8,1,k)
  }
  return {parts:[...walls,cap,hub,mill,...sacks],pose}
}

// A castle out of a pop-up book. The walls swing up from the middle, the
// towers open at the corners, and every roof opens like an umbrella.
export function castle(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=ink.home(),tiles=ink.roof(),wall=warm(asked(stock(0xf3dcb8,0xa2683a),colour),.24),shade=dim(wall,.93),x0=.8,z0=.62,h=.72
  // Battlements are part of the cut.
  const crown=(w:number,n:number):V2[]=>{
    const p:V2[]=[[-w/2,0],[w/2,0]],u=w/(2*n-1)
    for(let i=n-1;i>=0;i--){const l=-w/2+2*i*u;p.push([l+u,h+.12],[l,h+.12]);if(i)p.push([l,h],[l-u,h])}
    return p
  }
  const front=piece(paint,[0,0,z0],s=>{
    cutout(s,crown(x0*2,6),wall,{depth:.06})
    // The gate is an arch with a lit yard behind it, and a grille.
    const arch:V2[]=[[-.2,0],[.2,0],[.2,.3],[.14,.43],[0,.5],[-.14,.43],[-.2,.3]]
    cutout(s,arch.map(([x,y]):V2=>[x*1.28,y*1.13]),white,{depth:0,at:(x,y)=>[x,y,.012]});cutout(s,arch,ember,{depth:0,at:(x,y)=>[x,y,.02]})
    for(const x of [-.12,-.04,.04,.12])s.box(x,.16,.032,.022,x*x>.01?.28:.32,.012,dark)
    for(const y of [.2,.32])s.box(0,y,.034,.38,.022,.012,dark)
    for(const x of [-.5,.5]){s.leaf([[x-.055,.3,.012],[x+.055,.3,.012],[x+.055,.5,.012],[x-.055,.5,.012]],pane);s.box(x,.27,.02,.17,.03,.04,white)}
  })
  const back=piece(paint,[0,0,-z0],s=>cutout(s,crown(x0*2,6),shade,{depth:.06,at:(x,y,d)=>[-x,y,-d]}))
  const flanks=[1,-1].map(x=>piece(paint,[x*x0,0,0],s=>{
    cutout(s,crown(z0*2,5),shade,{depth:.06,at:(z,y,d)=>[x*d,y,-x*z]})
    s.leaf(([[-.055,.28],[.055,.28],[.055,.48],[-.055,.48]] as V2[]).map(([z,y]):V3=>[x*.012,y,-x*z]),pane)
  }))
  const bridge=piece(paint,[0,.02,z0+.02],s=>{for(let i=0;i<5;i++)s.box(0,0,.045+i*.092,.42,.03,.082,i%2?stock(0xd99a58,0x6a3a1a):stock(0xc88548,0x5b2f16))})
  const flagOf=(s:Sheets,k:Stock)=>{s.tube([0,0,0],[0,.36,0],.013,.01,4,dark,0,false,false);strip(s,[[0,.28,0],[.13,.29,.03],[.26,.27,-.01]],i=>[0,[.075,.055,.01][i],0],k)}
  const tower=(x:number,z:number,r:number,H:number,roof:Stock,long:number,flag:Stock,sides=8)=>{
    const t=PI/sides,body=piece(paint,[x,0,z],s=>{
      lay(s,skin([round(0,r,sides,t),round(H,r*.94,sides,t),round(H+.05,r*1.2,sides,t),round(H+.17,r*1.2,sides,t)],(i,j)=>i===1?dim(wall,.8):j%2?wall:shade))
      for(const a of [0,PI/2,-PI/2,PI])for(const y of H>1.2?[.86,1.2]:[H*.66]){
        const q=r*.95*cos(t)+.012,p=(u:number,v:number):V3=>[sin(a)*q+cos(a)*u,v,cos(a)*q-sin(a)*u]
        s.leaf([p(-.05,y),p(.05,y),p(.05,y+.17),p(-.05,y+.17)],pane)
      }
    })
    const hat=piece(tiles,[x,H+.16,z],s=>{pleats(s,0,r*1.42,long,8,roof,.2,.9);s.leaf([...round(0,r*1.26,8,0)].reverse(),dim(roof,.6),[0,1,2,3])})
    return {body,hat,long,flag:piece(paint,[x,H+.1+long,z],s=>flagOf(s,flag)),H}
  }
  const towers=[tower(-x0,-z0,.215,1.02,teal,.5,red),tower(x0,-z0,.215,1.02,teal,.5,red),tower(0,-.12,.36,1.5,plum,.72,gold),tower(-x0,z0,.215,.94,red,.5,gold),tower(x0,z0,.215,.94,red,.5,gold)]
  const pose:Fold=(k,b,wind)=>{
    const stand=(i:number)=>crease(.02+i*.05,.34+i*.05,k,.12)
    back.rotation.x=-1.52*(1-stand(0));flanks.forEach((g,i)=>{g.rotation.z=(i?1:-1)*1.52*(1-stand(1))});front.rotation.x=1.52*(1-stand(2))
    towers.forEach((t,i)=>{
      const u=pop(.26+i*.05,.66+i*.05,k,.16),o=pop(.5+i*.05,.82+i*.035,k,.28),f=pop(.66+i*.05,.94+i*.015,k,.3)
      show(t.body,u);size(t.body,mix(1.35,1,u),u,u)
      show(t.hat,o);size(t.hat,o,mix(1.25,1,o),o);t.hat.position.y=(t.H+.16)*u
      show(t.flag,f);size(t.flag,1,f,1);t.flag.position.y=(t.H+.1)*u+t.long*t.hat.scale.y;t.flag.rotation.y=-.3+.4*sin(b*.9+i*1.7)*wind
    })
    const d=crease(.72,.94,k,.12);bridge.rotation.x=-1.5*(1-d);show(bridge,ramp(.6,.66,k))
    paint.uniforms.power.value=.1+.75*ramp(.8,1,k)
  }
  return {parts:[front,back,...flanks,bridge,...towers.flatMap(t=>[t.body,t.hat,t.flag])],pose}
}

// Two sheets lean on each other, the door flaps turn back, and somebody has
// left a fire going.
export function tent(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.3,.7),fire=ink.plain(),w=.66,h=1.02,d=.78,slope=Math.hypot(w,h),tilt=Math.atan(w/h)
  const cloth=warm(asked(stock(0xe2553a,0x7c1c10),colour),.5),trim=warm(beside(cream,colour),.5),camp=new Group();camp.rotation.y=-.42;camp.position.set(-.34,0,-.1)
  const sides=[-1,1].map(x=>piece(paint,[x*w,0,0],s=>{
    // One side in three strips, with a pale hem.
    const at=(z:number,y:number):V3=>[0,y,-x*z],one=(a:number,b:number,k:Stock,open:number[])=>s.board([at(-d,a),at(d,a),at(d,b),at(-d,b)],.03,k,open)
    one(0,.13,trim,[2]);one(.13,slope-.1,cloth,[0,2]);one(slope-.1,slope+.03,trim,[0])
  }))
  const rear=piece(paint,[0,0,-d+.06],s=>s.board([[w-.03,0,0],[-w+.03,0,0],[0,h-.03,0]],.025,dim(cloth,.86)))
  const glow=piece(paint,[0,0,d-.34],s=>s.leaf([[-w*.86,0,0],[w*.86,0,0],[0,h*.86,0]],stock(0xffb54a,0x9a4a10,0,.72)),false)
  // The flaps are folded back on themselves and show their lining.
  const flaps=[-1,1].map(x=>piece(paint,[x*w*.985,0,d-.03],s=>{
    const p:V3[]=[[0,0,0],[-x*.56,0,0],[-x*w*.97,h*.96,0]];s.board(x>0?[p[1],p[0],p[2]]:p,.02,dim(cloth,.94),[],trim)
  }))
  const seam=new Vector3()
  const poles=piece(paint,[0,0,0],s=>{
    for(const z of [d+.02,-d-.02])for(const x of [-1,1])s.tube([x*(w+.02),0,z],[-x*.09,h+.14,z],.022,.018,5,bark,0,true,false)
    s.tube([0,h+.01,-d-.1],[0,h+.01,d+.1],.022,.022,5,bark,0,true,false)
  })
  const ropes=piece(paint,[0,0,0],s=>{
    for(const z of [-1,1]){s.tube([0,h+.02,z*(d+.05)],[0,.03,z*(d+.5)],.006,.006,3,white,0,false,false);s.tube([0,0,z*(d+.48)],[0,.08,z*(d+.54)],.016,.01,4,bark)}
  })
  camp.add(...sides,rear,glow,...flaps,poles,ropes)
  const pit=new Group();pit.position.set(.74,0,.62)
  const stones=range(8).map(i=>piece(paint,[sin(i/8*TAU)*.24,0,cos(i/8*TAU)*.24],s=>s.tube([0,-.01,0],[0,.075+.03*rand(i),0],.075,.045,5,i%2?stone:dim(stone,.85),rand(i*3)*2)))
  const logs=range(3).map(i=>piece(paint,[0,.02,0],s=>{const a=i*TAU/3+.3;s.tube([cos(a)*.17,.02,sin(a)*.17],[-cos(a)*.05,.2,-sin(a)*.05],.035,.03,6,i%2?bark:stock(0x7a4a2c,0x3a1e10))}))
  // Flames are cut, slotted into each other and never quite still.
  const tongue=(r:number,H:number):V2[]=>[[-r*.5,0],[r*.5,0],[r,H*.3],[r*.62,H*.55],[r*.3,H*.5],[r*.08,H],[-r*.34,H*.62],[-r*.55,H*.72],[-r*.95,H*.34]]
  const flames=([[.17,.5,stock(0xe0452c,0,0,.95)],[.125,.38,stock(0xff8f2e,0,0,.95)],[.075,.24,stock(0xffdf7a,0,0,.95)]] as [number,number,Stock][]).map(([r,H,k],i)=>piece(fire,[0,.07,0],s=>{
    for(const t of [0,1])cutout(s,tongue(r,H*(t?.86:1)),k,{depth:0,at:(x,y)=>t?[(i-1)*.004,y,x]:[x,y,(i-1)*.004]})
  },false))
  pit.add(...stones,...logs,...flames)
  // Supper, on a stick.
  const stick=piece(paint,[1.02,.2,.28],s=>{s.tube([0,0,0],[-.29,.34,.33],.012,.008,4,bark,0,false,false);s.tube([-.262,.307,.298],[-.32,.375,.364],.036,.036,7,stock(0xfff8ea,0xcfae86),0,true,false)})
  const seat=piece(paint,[1,0,.12],s=>{
    s.tube([-.26,.1,.06],[.26,.1,-.06],.1,.1,8,bark,0,false,true)
    for(const [x,z] of [[-.262,.06],[.262,-.06]])disc(s,[x,.1,z],[0,.092,0],[x<0?.01:-.01,0,x<0?.092:-.092],8,stock(0xe8c48a,0x8a5a2a))
  })
  const pose:Fold=(k,b,wind)=>{
    const u=crease(.04,.42,k,.12)
    sides.forEach((g,i)=>{g.rotation.z=(i?1:-1)*mix(-1.54,tilt,u)+wind*.012*sin(b*.7+i)})
    const p=pop(.3,.66,k,.16);show(poles,p);size(poles,1,p,1);show(rear,p);rear.rotation.x=1.5*(1-p)
    show(glow,ramp(.5,.6,k));size(glow,1,ramp(.45,.7,k),1)
    flaps.forEach((g,i)=>{const o=crease(.5,.84,k,.18);show(g,ramp(.36,.44,k));g.scale.y=max(.01,ramp(.34,.5,k));g.quaternion.setFromAxisAngle(seam.set((i?-1:1)*w*.97,h*.96,0).normalize(),(i?1:-1)*(3.6*o+.05*sin(b*.9+i*2)*wind))})
    const r=pop(.56,.86,k,.2);show(ropes,r);size(ropes,1,r,mix(.6,1,r))
    stones.forEach((g,i)=>{const o=pop(.42+i*.025,.7+i*.025,k,.3);show(g,o);size(g,o)})
    logs.forEach((g,i)=>{const o=pop(.56+i*.05,.8+i*.05,k,.2);show(g,o);g.rotation.y=2*(1-o);size(g,o)})
    const s=pop(.5,.84,k,.2);show(seat,s);size(seat,s);seat.rotation.y=.5
    const m=pop(.8,1,k,.3);show(stick,m);size(stick,m);stick.rotation.z=.03*sin(b*.7)*wind
    flames.forEach((g,i)=>{const o=pop(.76+i*.04,.98,k,.3),f=wind*(.13*sin(b*2.7+i*2)+.09*sin(b*4.3+i));show(g,o);size(g,o*(1-.4*f),o*(1+f),o*(1-.4*f));g.rotation.y=.5+i*.5+.2*sin(b*1.3+i)*wind})
    fire.uniforms.power.value=.42+.05*sin(b*3.1)*wind;paint.uniforms.power.value=.12+.68*ramp(.76,1,k)
  }
  return {parts:[camp,pit,seat,stick],pose}
}
