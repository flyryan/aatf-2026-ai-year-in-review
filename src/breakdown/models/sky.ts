import {Group} from 'three'
import {rand} from '../../stage/math.ts'
import {Flex,skin,lay,piece,cutout,disc,round,pop,crease,ramp,mix,lerp,range,show,size,dim,warm,asked,beside,stock,red,teal,gold,plum,cream,white,bark,wood,iron,pane,hand,
  sin,cos,PI,TAU,max,min,type Colour,type Face,type Fold,type Inks,type Made,type Stock,type V2,type V3} from './card.ts'

// Everything here starts on the page and ends in the air. lift says how high.
export type Lift=()=>number

// Five stars, each folded shut along its middle. Their threads take them up
// one after another, and they open on the way.
export function star(ink:Inks,lift:Lift,colour?:Colour):Made{
  const face=ink.moon(),cord=ink.plain(),lit=asked(stock(0xffeab0,0xa86a1c,0,.8),colour),low=colour?dim(lit,.82):stock(0xf2c263,0x8a5414,0,.8)
  cord.uniforms.power.value=.42;face.uniforms.power.value=.38
  const half=(x:number)=>{
    // Ridges run out to the points, valleys to the notches between them.
    const rim=range(11).map((i):V2=>{const a=PI/2-i*PI/5,r=i%2?.42:1;return [cos(a)*r,sin(a)*r]}).slice(0,6)
    return piece(face,[0,0,0],s=>{
      for(const z of [1,-1])for(let i=0;i<5;i++){
        const t:V3[]=[[0,0,z*.24],[x*rim[i][0],rim[i][1],0],[x*rim[i+1][0],rim[i+1][1],0]],out=x*z>0
        const p=out?[t[0],t[2],t[1]]:t
        s.leaf(p,(i%2?1:0)===(z>0?1:0)?lit:low,[],p.map(([X,Y]):V2=>[X*.42+.5,Y*.42+.5]))
      }
    })
  }
  const stars=([[-.05,.35,.1,.6],[1.0,1.15,-.35,.4],[-1.05,1.0,-.2,.46],[.72,-.55,.3,.32],[-.82,-.42,.25,.28]] as [number,number,number,number][]).map(([x,y,z,r],i)=>{
    const g=new Group(),left=half(-1),right=half(1),spin=new Group(),swing=new Group()
    spin.add(left,right);spin.scale.setScalar(r);spin.position.y=-r-.02;swing.add(spin)
    const thread=piece(cord,[0,0,0],s=>s.tube([0,-.03,0],[0,16,0],.013,.013,3,stock(0xfff3d6,0xfff3d6,0,.8),0,false,false),false)
    swing.add(thread);g.add(swing)
    return {g,left,right,spin,swing,thread,x,y,z,r,i}
  })
  const pose:Fold=(k,b,wind)=>{
    for(const {g,left,right,spin,swing,thread,x,y,z,r,i} of stars){
      const at=i*.07,open=crease(at+.18,at+.6,k,.22),up=crease(at+.12,at+.72,k,.03),lie=1-ramp(at+.08,at+.3,k)
      show(g,ramp(at*.6,at*.6+.05,k));g.position.set(x,mix(r*.06,lift()+y,up)+r*(1-lie),z)
      left.rotation.y=1.5*(1-open);right.rotation.y=-1.5*(1-open)
      spin.rotation.set(-1.45*lie,.5*sin(b*.27+i*1.7)*wind+(1-up)*(i%2?3:-3),0);spin.position.y=-r*(1-lie)
      swing.rotation.z=(.05*sin(b*.6+i*1.3)*wind+.1*sin(k*14+i)*(1-ramp(.7,1,k))*up);show(thread,ramp(at+.08,at+.14,k))
    }
  }
  return {parts:stars.map(s=>s.g),pose}
}

// A paper lantern: rings of the envelope lie in each other on the page, the
// top is pulled up and the others follow. Then the basket leaves the ground.
export function balloon(ink:Inks,lift:Lift,colour?:Colour):Made{
  const paint=hand(ink.home(),1.3,.25),n=12,rows:[number,number][]=[[.02,.17],[.12,.27],[.32,.48],[.56,.65],[.82,.72],[1.06,.67],[1.26,.51],[1.4,.28],[1.45,.02]]
  // In one colour the band, the crown and every third panel are shades of it.
  const one=asked(red,colour),shade=(own:Stock,k:number)=>colour?dim(one,k):own
  const tone=(i:number,j:number):Stock=>warm(i===3?shade(teal,.7):i>5?shade(gold,1):j%3===0?one:j%3===1?beside(cream,colour):shade(stock(0xf2a93c,0x8a4f12),.86),.4)
  const shape=(k:number,b:number,wind:number)=>rows.map(([y,r],i)=>{
    const o=crease(.02+(8-i)*.035,.34+(8-i)*.035,k,.12),wide=mix(.55+.45*(8-i)/8,1,o)*r*(1+.012*sin(b*.7+i*.6)*wind)
    return round(mix(.012+.006*i,y,o),wide,n,PI/n)
  }).flat()
  const skinned=skin(range(9).map(i=>shape(1,0,0).slice(i*n,i*n+n)),(i,j)=>j%2?tone(i,j):dim(tone(i,j),.95)),bag=new Flex(paint,{points:shape(1,0,0),faces:skinned.faces})
  const skirt=piece(paint,[0,0,0],s=>lay(s,skin([round(-.1,.13,n,PI/n),round(.03,.17,n,PI/n)],(_,j)=>warm(j%2?one:cream,.4))))
  const flame=ink.plain(),fire=piece(flame,[0,-.24,0],s=>{for(const t of [0,1]){const o:V2[]=[[-.035,0],[.035,0],[.06,.08],[0,.24],[-.06,.08]];cutout(s,o,stock(t?0xffc65c:0xff8f2e,0,0,.95),{depth:0,at:(x,y)=>t?[0,y,x]:[x,y,0]})}},false)
  const basket=new Group(),y0=-.62,w=.17,h=.26
  // Four woven sides on a floor. They swing up like the walls of a box.
  const sides=range(4).map(i=>{
    const g=new Group();g.rotation.y=i*PI/2
    g.add(piece(paint,[0,0,w],s=>{
      const u=.02;s.board([[-w,0,0],[w,0,0],[w+u,h-.05,0],[-w-u,h-.05,0]],.03,i%2?wood:dim(wood,.93),[2]);s.board([[-w-u-.01,h-.05,.014],[w+u+.01,h-.05,.014],[w+u+.01,h,.014],[-w-u-.01,h,.014]],.05,gold,[0])
      for(const q of [.07,.14])s.leaf([[-w-.005,q,.006],[w+.005,q,.006],[w+.005,q+.018,.006],[-w-.005,q+.018,.006]],bark,[0,1,2,3])
    }))
    return g
  })
  basket.position.y=y0;basket.add(...sides,piece(paint,[0,.012,0],s=>s.box(0,-.012,0,w*2,.02,w*2,bark)))
  const ropes=piece(paint,[0,0,0],s=>{for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]])s.tube([x*w*1.05,y0+h,z*w*1.05],[x*.11,-.04,z*.11],.009,.009,3,bark,0,false,false)})
  const bags=piece(paint,[0,y0+.17,0],s=>{for(const [x,z] of [[w+.05,.07],[-w-.05,-.06],[.06,w+.05],[-.07,-w-.05]])s.tube([x,-.13,z],[x,0,z],.042,.022,6,stock(0xe6c186,0x8a5a2a),0,true,false)})
  const all=new Group();all.add(bag.mesh,skirt,fire,basket,ropes,bags);all.rotation.y=.2
  const air=new Group();air.add(all)
  const pose:Fold=(k,b,wind)=>{
    bag.bend(shape(k,b,wind))
    const up=ramp(.42,1,k),hang=ramp(.4,.62,k)
    air.position.set(.12*sin(b*.19)*wind*up,mix(0,.72,hang)+(lift()-.72)*up+.06*sin(b*.37)*wind*up,0)
    show(skirt,ramp(.3,.4,k));skirt.scale.y=max(.01,ramp(.34,.5,k))
    show(ropes,ramp(.44,.5,k));ropes.scale.y=max(.01,hang);show(basket,ramp(.44,.5,k));basket.position.y=y0*hang
    sides.forEach((g,i)=>{g.children[0].rotation.x=1.5*(1-pop(.5+i*.04,.82+i*.04,k,.2))})
    const c=pop(.74,.96,k,.3);show(bags,c);size(bags,1,c,1)
    const f=pop(.6,.8,k,.3)*(1+wind*(.14*sin(b*2.9)+.1*sin(b*4.7)));show(fire,f);size(fire,1,f,1)
    all.rotation.set(.025*sin(b*.41)*wind*up,.2+b*.035*wind,.035*sin(b*.37+1)*wind*up)
    flame.uniforms.power.value=.44;paint.uniforms.power.value=.12+.5*ramp(.6,.9,k)*(1+.12*sin(b*.9)*wind)
  }
  return {parts:[air],pose}
}

// A flat sheet with a pointed end. It rolls itself up, stands, puts out its
// fins and goes.
export function rocket(ink:Inks,lift:Lift,colour?:Colour):Made{
  const paint=hand(ink.home(),1.35,.4),fire=ink.plain(),smoke=hand(ink.home(),1.6,0),n=14,R=.3
  const rows:[number,number][]=[[0,.25],[.12,.29],[.5,.31],[.95,.3],[1.05,.292],[1.28,.235],[1.48,.145],[1.64,.012]]
  const roll=(c:number)=>rows.flatMap(([y,r])=>range(n+1).map((i):V3=>{
    const a=-PI+i/n*TAU,q=max(.02,c);return [sin(a*q)*r/q,y,(cos(a*q)-1)*r/q+r+(R-r)*(1-c)]
  }))
  const shell=asked(cream,colour),tone=(i:number,j:number):Stock=>i>4||i===0?j%2?red:dim(red,.92):i===3?gold:j%2?shell:dim(shell,.96)
  const hull=new Flex(paint,{points:roll(1),faces:skin(rows.map((_,i)=>roll(1).slice(i*(n+1),i*(n+1)+n+1)),tone,{closed:false}).faces})
  const port=piece(paint,[0,.74,R],s=>{s.tube([0,0,-.03],[0,0,.045],.13,.115,12,teal,0,true,false);disc(s,[0,0,.05],[.085,0,0],[0,.085,0],12,pane);for(let i=0;i<6;i++){const a=i/6*TAU;disc(s,[cos(a)*.1,sin(a)*.1,.049],[.01,0,0],[0,.01,0],4,gold)}})
  const rear=piece(paint,[0,.74,-R],s=>{s.tube([0,0,.03],[0,0,-.045],.1,.09,12,teal,0,true,false);disc(s,[0,0,-.05],[-.062,0,0],[0,.062,0],12,pane)})
  const stripe=range(2).map(i=>piece(paint,[0,0,0],s=>s.tube([0,.27+i*.07,0],[0,.3+i*.07,0],.312,.313,n,i?teal:red,0,false,false)))
  const fins=range(4).map(i=>{
    const g=new Group();g.rotation.y=i*PI/2+PI/4
    g.add(piece(paint,[0,0,R*.9],s=>cutout(s,[[0,.02],[.2,-.2],[.31,-.24],[.29,.08],[.17,.36],[0,.56]],i%2?red:dim(red,.9),{depth:.035,at:(x,y,d)=>[d+.017,y,x]})))
    return g
  })
  const bell=piece(paint,[0,0,0],s=>lay(s,skin([round(-.13,.17,8),round(.02,.11,8)],iron)))
  const flames=([[.15,.62,stock(0xe0452c,0,0,.95)],[.11,.46,stock(0xff8f2e,0,0,.95)],[.06,.3,stock(0xffdf7a,0,0,.95)]] as [number,number,Stock][]).map(([r,h,k],i)=>piece(fire,[0,-.1,0],s=>{
    for(const t of [0,1,2])cutout(s,([[-r*.62,0],[-r,-h*.34],[-r*.42,-h*.6],[-r*.3,-h*.84],[0,-h],[r*.28,-h*.7],[r*.5,-h*.66],[r,-h*.3],[r*.62,0]] as V2[]),k,{depth:0,at:(x,y)=>{const a=t*PI/3+i*.2;return [cos(a)*x,y,sin(a)*x]}})
  },false))
  const body=new Group(),ship=new Group();body.add(hull.mesh,port,rear,...stripe,...fins,bell,...flames);ship.add(body)
  // Cut clouds, one behind another, that slide outwards over the page.
  const cloud=(w:number,h:number,bumps:number,o:number):V2[]=>{
    const p:V2[]=[[-w,0],[w,0]]
    for(let i=bumps-1;i>=0;i--){
      const c=mix(-w,w,(i+.5)/bumps),r=w/bumps*1.22,y=h*(.42+.58*sin((i+.5)/bumps*PI))*(.86+.28*rand(i*3.7+o))
      for(let j=0;j<4;j++){const a=mix(.12,.88,j/3)*PI;p.push([c+cos(a)*r,max(.02,y-r+sin(a)*r)])}
    }
    return p
  }
  const white2=stock(0xfffaf0,0xb9c8d2),clouds=range(8).map(i=>{
    const a=i/8*TAU+.2,g=new Group(),big=i%2;g.rotation.y=a
    const c=piece(smoke,[0,0,0],s=>cutout(s,cloud(big?.34:.27,big?.36:.24,big?4:3,i),i%2?dim(white2,.93):white2,{depth:.025}))
    g.add(c);return {g,c,far:big?.27:.52,i}
  })
  smoke.uniforms.own.value=.3
  const pose:Fold=(k,b,wind)=>{
    const c=crease(.08,.38,k,.04),stand=crease(.3,.58,k,.08),off=ramp(.78,1,k),shake=wind*.01*off
    hull.bend(roll(min(1,c)))
    show(ship,ramp(0,.03,k))
    ship.position.set(shake*sin(b*19),mix(.02,.36,stand)+(lift()-.36)*off+.035*sin(b*.6)*wind*off,mix(-.8,0,stand)+shake*sin(b*23))
    ship.rotation.set(-1.53*(1-stand),0,0);body.rotation.set(0,-.25*stand+.12*sin(b*.3)*wind*off,.035*sin(b*.43)*wind*off);size(ship,mix(.55,1,ramp(0,.14,k)))
    // Lying down it rests on the edges of the sheet, so it rises as it closes.
    const q0=max(.02,min(1,c));body.position.z=((1-cos(PI*q0))*R/q0-R)*(1-stand);
    [port,rear].forEach((o,i)=>{const u=pop(.4+i*.05,.66,k,.3);show(o,u);size(o,u)})
    stripe.forEach((o,i)=>{const u=pop(.36+i*.05,.6+i*.05,k,.2);show(o,u);size(o,mix(.96,1,u),u,mix(.96,1,u))})
    fins.forEach((o,i)=>{const u=pop(.5+i*.035,.76+i*.035,k,.26);show(o,u);o.children[0].rotation.y=1.5*(1-u);o.children[0].scale.z=max(.02,u)})
    const q=pop(.54,.74,k,.2);show(bell,q);size(bell,q)
    flames.forEach((o,i)=>{const u=pop(.74+i*.02,.94,k,.3)*(1+wind*(.12*sin(b*3.7+i*2)+.09*sin(b*6.1+i)));show(o,u);size(o,1,u,1);o.rotation.y=b*.5*wind*(i%2?1:-1)})
    clouds.forEach(({g,c,far,i})=>{
      const u=pop(.7+(i*3%8)*.02,.98,k,.24),t=.5+.5*sin(b*.5+i*2.3)*wind;show(g,u)
      c.position.z=far*(.35+.65*u)+.05*t;c.rotation.x=-1.4*(1-u)+.04+.05*t;size(c,(.9+.12*t)*mix(.4,1,u),max(.01,u*(.9+.16*t)),1)
    })
    fire.uniforms.power.value=.46;paint.uniforms.power.value=.1+.75*ramp(.8,.92,k)
  }
  return {parts:[ship,...clouds.map(c=>c.g)],pose}
}

// A diamond folded in half. It opens on its cross of sticks and runs out its
// line from a reel on the ground.
export function kite(ink:Inks,lift:Lift,colour?:Colour):Made{
  const paint=hand(ink.home(),1.3,.15),cord=ink.plain(),fly=new Group(),kiteOf=new Group();cord.uniforms.power.value=.1
  paint.uniforms.own.value=.12
  const up=.84,down=-1.14,w=.74,deep=.17
  const wing=(x:number)=>piece(paint,[0,0,0],s=>{
    const t:V3=[0,up,0],m:V3=[0,.08,deep],e:V3=[x*w,.12,-.02],f:V3=[0,down,0],one=asked(red,colour),[a,c]=colour?x>0?[one,dim(one,.8)]:[dim(one,.88),one]:x>0?[red,teal]:[gold,plum]
    s.leaf(x>0?[m,e,t]:[m,t,e],a);s.leaf(x>0?[f,e,m]:[f,m,e],c)
    // Sticks, glued along the creases at the back.
    s.tube([0,.08,deep-.02],[x*w,.12,-.035],.014,.01,4,bark,0,false,false)
  })
  const wings=[-1,1].map(wing);kiteOf.add(...wings,piece(paint,[0,0,0],s=>{s.tube([0,down,-.012],[0,.08,deep-.022],.014,.014,4,bark,0,false,false);s.tube([0,.08,deep-.022],[0,up,-.012],.014,.014,4,bark,0,false,false)}))
  // The tail: a cord with paper bows.
  const m=14,bows=[3,6,9,12]
  const tail=(out:number,b:number,wind:number)=>{
    const at=(i:number):V3=>{const t=i/m;return [(.26*sin(t*5.2-b*.9*wind)*t+.62*t)*out,down-.78*t*out,(-.32*t+.1*cos(t*4-b*.7*wind)*t)*out]}
    const p:V3[]=[]
    for(let i=0;i<=m;i++){const q=at(i);p.push([q[0]-.012,q[1],q[2]],[q[0]+.012,q[1],q[2]])}
    for(const i of bows){const q=at(i),a=.35*sin(b*1.1*wind+i);for(const x of [-1,1])p.push([q[0],q[1],q[2]+.004],[q[0]+x*.19*cos(a),q[1]+.09+x*.19*sin(a),q[2]+.03],[q[0]+x*.19*cos(a),q[1]-.09+x*.19*sin(a),q[2]-.03])}
    return p
  }
  const base=(m+1)*2,flutter=new Flex(paint,{points:tail(1,0,0),faces:[...range(m).map((i):Face=>[[i*2+2,i*2+3,i*2+1,i*2],white,[0,1,2,3]]),
    ...bows.flatMap((_,i):Face[]=>{const o=base+i*6,k=[red,gold,teal,plum][i];return [[[o,o+1,o+2],k],[[o+3,o+5,o+4],dim(k,.88)]]})]})
  kiteOf.add(flutter.mesh);fly.add(kiteOf)
  const reel=piece(paint,[-.72,0,.34],s=>{
    s.tube([-.17,.13,0],[.17,.13,0],.085,.085,9,cream,0,false);for(const x of [-1,1])s.tube([x*.13,.13,0],[x*.17,.13,0],.13,.13,10,red,0,true);s.tube([-.28,.13,0],[.28,.13,0],.025,.025,6,bark)
  })
  const line=(a:V3,c:V3,slack:number)=>range(11).flatMap((i):V3[]=>{const t=i/10,q=lerp(a,c,t),y=q[1]-slack*4*t*(1-t);return [[q[0]-.009,y,q[2]],[q[0]+.009,y,q[2]+.004]]})
  const thread=stock(0xfff3d6,0xfff3d6,0,.8),string=new Flex(cord,{points:line([-.72,.2,.34],[.3,3,0],.3),faces:range(10).map((i):Face=>[[i*2,i*2+1,i*2+3,i*2+2],thread,[0,1,2,3]])},false)
  string.mesh.frustumCulled=false
  const pose:Fold=(k,b,wind)=>{
    const o=crease(.04,.36,k,.12),r=pop(0,.36,k,.2),u=ramp(.32,.94,k),lie=1-ramp(.28,.5,k);show(reel,r);size(reel,r)
    wings.forEach((g,i)=>{g.rotation.y=(i?-1:1)*1.5*(1-o)})
    fly.position.set(.28*u+.16*sin(b*.33)*wind*u,mix(.1,lift(),u)+.1*sin(b*.51)*wind*u,-.1+.06*sin(b*.27)*wind*u)
    kiteOf.rotation.set(mix(-.34,-1.45,lie)+.06*sin(b*.51+1)*wind*u,.3*u,mix(0,-.42,u)+.09*sin(b*.43)*wind*u)
    show(flutter.mesh,ramp(.3,.4,k));flutter.bend(tail(ramp(.36,.86,k),b,wind))
    const p=fly.position,a=kiteOf.rotation.z;show(string.mesh,ramp(.36,.42,k));string.bend(line([-.72,.21,.34],[p.x-sin(a)*.08,p.y+.08,p.z+deep*.9],mix(.02,.22,u)*(1+.2*sin(b*.51)*wind)))
  }
  return {parts:[fly,reel,string.mesh],pose}
}
