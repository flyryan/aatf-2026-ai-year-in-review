import {Group,Mesh} from 'three'
import {pleats,puff} from '../../opus/town.ts'
import {rand} from '../../stage/math.ts'
import {Flex,skin,lay,piece,cutout,disc,strip,round,pop,crease,ramp,mix,range,show,size,dim,warm,asked,beside,blend,stock,red,teal,gold,greens,spring,cream,white,dark,bark,wood,iron,water,pane,hand,
  sin,cos,PI,TAU,max,hypot,type Colour,type Face,type Fold,type Inks,type Made,type Sheets,type Stock,type V2,type V3} from './card.ts'

// Three honeycomb balls, the kind that come flat and are opened all the way
// round until the two covers meet.
export function snowman(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=ink.home(),snow=asked(stock(0xfbf6ea,0x9db4c4),colour),shade=dim(snow,.93),n=20,rows=6
  const balls:[number,number][]=[[.5,.42],[.36,1.04],[.27,1.5]]
  const ball=([r,y]:number[],open:number,lift:number)=>range(rows+1).map(i=>range(n+1).map((j):V3=>{
    const a=PI+open*j/n*TAU,v=i/rows*PI,q=r*sin(v)*(j%2?1:.9)
    return [sin(a)*q,max(.01,(y-cos(v)*r*.94)*lift),cos(a)*q]
  }))
  const body=balls.map(o=>new Flex(paint,skin(ball(o,1,1),(_,j)=>j%2?snow:shade,{closed:false})))
  const face=piece(paint,[0,1.5,0],s=>{
    const coal=colour==='black'?cream:stock(0x2b2226,0x100c0e)
    for(const x of [-1,1])s.tube([x*.09,.07,.2],[x*.092,.075,.262],.036,.03,7,coal,0,true,false)
    for(let i=0;i<5;i++){const a=(i-2)*.36;s.tube([sin(a)*.13,-.02-cos(a)*.1,.2],[sin(a)*.13,-.02-cos(a)*.105,.262-.02*cos(a)],.018,.015,5,coal,0,true,false)}
    s.tube([0,0,.22],[.015,-.015,.56],.052,.004,7,stock(0xf08030,0x94400f))
  })
  const buttons=piece(paint,[0,0,0],s=>{for(const [y,z] of [[1.17,.31],[1.02,.345],[.87,.315]])s.tube([0,y,z],[0,y,z+.05],.036,.03,7,red,0,true,false)})
  const hat=piece(paint,[0,1.71,0],s=>{
    const felt=stock(0x3a2a44,0x170f1e)
    lay(s,skin([round(0,.33,12),round(.035,.33,12),round(.036,.2,12),round(.13,.2,12)],i=>i===2?red:felt));lay(s,skin([round(.13,.2,12),round(.4,.215,12)],felt,{ends:[false,true]}))
    s.leaf([...round(0,.33,12)].reverse(),felt,[0,1,2,3])
  })
  const scarf=piece(paint,[0,1.285,0],s=>lay(s,skin([round(-.07,.27,12),round(0,.3,12),round(.07,.25,12)],(_,j)=>j%3===2?cream:teal)))
  const ends=[0,1].map(i=>piece(paint,[.13+.1*i,1.27,.24-.03*i],s=>{
    const long=[.5,.4][i],m=5
    strip(s,range(m+1).map((j):V3=>[0,-long*j/m,.035*sin(j/m*PI)+.05*j/m]),[.055,0,0],j=>j===m-1?red:j%2?cream:teal)
  }))
  const arms=[-1,1].map(x=>piece(paint,[x*.3,1.08,.03],s=>{
    const e:V3=[x*.5,x>0?.34:.12,.06];s.tube([0,0,0],e,.028,.018,5,bark)
    for(const [u,v] of [[.17,.03],[.1,.15],[.0,.13]])s.tube(e,[e[0]+x*u,e[1]+v,e[2]+.03],.014,.007,4,bark)
  }))
  const lean=new Group();lean.add(...body.map(o=>o.mesh),face,buttons,hat,scarf,...ends,...arms)
  const pose:Fold=(k,b,wind)=>{
    body.forEach((o,i)=>{
      const up=ramp(.02+i*.1,.2+i*.12,k),open=max(.012,crease(.12+i*.12,.5+i*.12,k,.03));show(o.mesh,up)
      o.bend(ball(balls[i],Math.min(1,open),max(.01,up)).flat())
    })
    const f=pop(.66,.9,k,.25);show(face,f);size(face,f,f,f)
    const t=pop(.7,.94,k,.25);show(buttons,t);size(buttons,1,1,mix(.6,1,t))
    const w=pop(.6,.86,k,.2);show(scarf,w);size(scarf,w,mix(.3,1,w),w)
    ends.forEach((g,i)=>{const o=pop(.68+i*.06,.96,k,.25);show(g,o);g.scale.y=max(.01,o);g.rotation.set(-.1-(.09+.09*sin(b*.9+i))*wind,.1,(.09-.18*i)+.1*sin(b*.7+i*1.3)*wind)})
    arms.forEach((g,i)=>{const x=i?1:-1,o=pop(.56+i*.08,.88+i*.06,k,.3);show(g,o);size(g,o);g.rotation.z=x*(-.9*(1-o)+(i?.12*sin(b*.8)*wind:0))})
    // The hat drops from above and lands a little crooked.
    const h=ramp(.74,.88,k);show(hat,ramp(.72,.76,k));hat.position.y=1.71+.9*(1-h*h);hat.rotation.set(.04,0,-.13+.5*(1-h)+.12*(pop(.86,1,k,.4)-1))
    lean.rotation.z=.022*sin(b*.45)*wind
  }
  return {parts:[lean],pose}
}

// Three on one patch of grass. Each stem comes up, then its petals let go.
export function flower(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.5,.25),leaf=hand(ink.tree(),1.4,.4),green=stock(0x6fae62,0x2c5a35),stems:Group[]=[]
  paint.uniforms.own.value=.1;leaf.uniforms.own.value=.12
  type Bloom={at:V2,high:number,bend:number,face:number,draw:(open:number)=>V3[],faces:Face[],heart:(s:Sheets)=>void,nod:number,start:number}
  // Petals round a middle. Each has a crease down it. tip leans from straight ahead to flat open.
  const daisy=(n:number,layers:[number,number,number,Stock][],r0:number)=>{
    const faces:Face[]=[];let o=0
    for(const [,,,ink] of layers)for(let i=0;i<n;i++){faces.push([[o,o+1,o+2],ink,[2]],[[o,o+2,o+3],dim(ink,.88),[0]]);o+=4}
    const draw=(open:number)=>layers.flatMap(([long,wide,lay],l)=>range(n).flatMap((i):V3[]=>{
      const a=(i+l*.5)/n*TAU,e:V3=[cos(a),sin(a),0],side:V3=[-sin(a),cos(a),0],t=mix(.12,lay,open)
      const at=(d:number,w:number,z:number):V3=>{const u=r0*mix(.7,1,open)+d*sin(t),f=d*cos(t)+z;return [e[0]*u+side[0]*w,e[1]*u+side[1]*w,f]}
      return [at(0,0,-.01*l),at(long*.55,-wide,.035-.01*l),at(long,0,-.01*l),at(long*.55,wide,.035-.01*l)]
    }))
    return {draw,faces}
  }
  // Asked for in one colour, all three have it.
  const petal=(paper:number,ink:number,shade=1)=>colour?dim(asked(red,colour),shade):stock(paper,ink)
  const sun=daisy(13,[[.33,.072,1.5,petal(0xf4b63c,0xa2560f)],[.4,.075,1.66,petal(0xe8932a,0x8f430c,.86)]],.17)
  const white2=daisy(11,[[.23,.05,1.42,petal(0xfff6e2,0xb98a5a)]],.07)
  // A tulip never opens all the way.
  const cup=()=>{
    const faces:Face[]=[],n=6
    for(let i=0;i<n;i++){const o=i*5,k=i%2?petal(0xe5492f,0x7a170d):petal(0xc93a26,0x6a130b,.87);faces.push([[o,o+1,o+2,o+3],k,[2]],[[o+3,o+2,o+4],k,[0]])}
    const draw=(open:number)=>range(n).flatMap((i):V3[]=>{
      const a=i/n*TAU,w=TAU/n*.62,r=(q:number)=>q*mix(.35,1,open)*(i%2?1:.94),at=(t:number,q:number,z:number):V3=>[cos(t)*r(q),sin(t)*r(q),z]
      return [at(a-w*.7,.07,0),at(a+w*.7,.07,0),at(a+w,.17,.2),at(a-w,.17,.2),at(a,mix(.05,.165,open),.42)]
    })
    return {draw,faces}
  }
  const blooms:Bloom[]=[
    {at:[-.05,-.12],high:1.5,bend:.12,face:1.2,...sun,nod:.09,start:.06,heart:s=>{
      lay(s,skin([.02,.075,.1].map((z,i)=>range(12).map((j):V3=>{const a=j/12*TAU,r=[.2,.18,.1][i];return [cos(a)*r,sin(a)*r,z]})),(i,j)=>(i+j)%2?stock(0x6b3b22,0x2f170b):stock(0x5a2f1c,0x2f170b),{ends:[false,true]}))
      for(let i=0;i<9;i++){const a=i*2.4,r=.03+.045*Math.sqrt(i);disc(s,[cos(a)*r*.9,sin(a)*r*.9,.106],[.011,0,0],[0,.011,0],4,gold)}
      s.leaf(range(9).map((j):V3=>{const a=-j/9*TAU;return [cos(a)*.21,sin(a)*.21,-.03]}),green)
    }},
    {at:[.5,.16],high:.98,bend:-.05,face:.1,...cup(),nod:.05,start:.2,heart:s=>s.tube([0,0,-.02],[0,0,.03],.03,.075,6,green)},
    {at:[-.5,.24],high:.74,bend:-.1,face:1.02,...white2,nod:.1,start:.3,heart:s=>{
      lay(s,skin([.0,.05,.07].map((z,i)=>range(9).map((j):V3=>{const a=j/9*TAU,r=[.09,.08,.035][i];return [cos(a)*r,sin(a)*r,z]})),gold,{ends:[false,true]}));s.leaf(range(7).map((j):V3=>{const a=-j/7*TAU;return [cos(a)*.08,sin(a)*.08,-.02]}),green)
    }}
  ]
  const parts=blooms.map((f,i)=>{
    const g=new Group(),head=new Group(),petals=new Flex(paint,{points:f.draw(1),faces:f.faces}),heart=piece(paint,[0,0,0],f.heart)
    g.position.set(f.at[0],0,f.at[1])
    const m=6,line=(t:number):V3=>[f.bend*sin(t*PI*.5)*f.high*.5,t*f.high,0]
    const stem=piece(leaf,[0,0,0],s=>{for(let j=0;j<m;j++)s.tube(line(j/m),line((j+1)/m),mix(.04,.026,j/m),mix(.04,.026,(j+1)/m),5,green,0,false)})
    const leaves=[-1,1].map((x,q)=>{
      const t=.24+.2*q,p=line(t),l=[.5,.4,.34][i]*(q?.85:1)
      return piece(leaf,p,s=>{
        const c:V3[]=[[0,0,0],[x*l*.42,l*.46,.0],[x*l,l*.42,0]],w=.12
        for(const z of [1,-1]){const e:V3=[x*l*.45,l*.3,z*w];const t1=z*x>0?[c[0],e,c[1]]:[c[0],c[1],e],t2=z*x>0?[c[1],e,c[2]]:[c[1],c[2],e];s.leaf(t1,z>0?green:dim(green,.86),[z*x>0?2:0]);s.leaf(t2,z>0?green:dim(green,.86),[z*x>0?2:0])}
      })
    })
    head.position.set(...line(1));head.add(petals.mesh,heart);g.add(stem,...leaves,head);stems.push(g)
    return {f,g,head,petals,stem,leaves,top:line(1)}
  })
  const turf=piece(leaf,[0,0,0],s=>{
    // They grow out of a scrap of meadow, with tufts where the stems come up.
    const edge=(q:number,y:number)=>range(14).map((i):V3=>{const a=i/14*TAU,r=q*(.9+.2*rand(i*3.7));return [sin(a)*r*1.1,y,cos(a)*r*.78+.04]})
    lay(s,skin([edge(.86,.004),edge(.8,.05),edge(.4,.09)],stock(0x8fbb7c,0x2f6244),{ends:[false,true]}))
    for(let i=0;i<15;i++){
      const [cx,cz]=[[-.05,-.12],[.5,.16],[-.5,.24]][i%3],a=i*2.1,x=cx+cos(a)*.13,z=cz+sin(a)*.1+.05,h=.16+.16*rand(i*3.3),l=cos(a)*.13,w=.032,k=i%2?green:spring[0]
      s.leaf([[x-w,.05,z],[x+w,.05,z],[x+l*.4+w*.7,.05+h*.62,z+.02],[x+l*.4-w*.7,.05+h*.62,z+.02]],k,[2]);s.leaf([[x+l*.4-w*.7,.05+h*.62,z+.02],[x+l*.4+w*.7,.05+h*.62,z+.02],[x+l,.05+h,z+.05]],k,[0])
    }
  })
  const pose:Fold=(k,b,wind)=>{
    const g=pop(0,.4,k,.2);show(turf,g);size(turf,mix(.4,1,g),g,mix(.4,1,g))
    parts.forEach(({f,g,head,petals,stem,leaves,top},i)=>{
      const up=crease(f.start,f.start+.36,k,.1),o=pop(f.start+.3,Math.min(1,f.start+.68),k,.22);show(g,ramp(f.start,f.start+.04,k))
      stem.scale.y=max(.01,up);head.position.set(top[0]*up,top[1]*up,0)
      petals.bend(f.draw(max(0,o)));size(head,mix(.25,1,ramp(f.start+.1,f.start+.4,k)))
      const sway=f.nod*wind
      head.rotation.set(-(PI/2-f.face)+sway*sin(b*.7+i*2),.25*sin(b*.33+i)*wind*.6,0);if(i===1)head.rotation.x=-PI/2+.12+sway*sin(b*.8)
      g.rotation.set(sway*.3*sin(b*.5+i),0,sway*.6*sin(b*.6+i*1.4)+(i===1?-.08:0))
      leaves.forEach((l,q)=>{const u=pop(f.start+.2+q*.08,Math.min(1,f.start+.62),k,.25);show(l,u);size(l,u);l.rotation.z=(q?-1:1)*1.1*(1-u);l.position.y=(.24+.2*q)*f.high*up})
    })
  }
  return {parts:[turf,...stems],pose}
}

// The seat folds down from its back. The post unfolds a third at a time,
// and the lamp comes on when it is up.
export function bench(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.9),seatY=.42,long=1.24
  const iron2=stock(0x25505c,0x0c2a33),slat=(s:Sheets,y:number,z:number,h:number,d:number,i:number)=>{s.origin=[i*.83,i*.21];s.box(0,y,z,long,h,d,i%2?asked(stock(0xd99a58,0x6a3a1a),colour):colour?dim(asked(wood,colour),.9):wood);s.origin=[0,0]}
  const seat=piece(paint,[0,seatY,-.16],s=>{for(let i=0;i<4;i++)slat(s,-.02,.055+i*.105,.04,.09,i)})
  const back=piece(paint,[0,seatY,-.17],s=>{for(let i=0;i<3;i++)slat(s,.12+i*.135,-.02,.11,.035,i+4);for(const x of [-.5,.5])s.box(x,-.02,-.05,.05,.56,.03,iron2)})
  const ends=[-1,1].map(x=>piece(paint,[x*.54,0,0],s=>{
    // Cast feet, cut from one sheet, with an arm rest that curls over.
    const o:V2[]=[[-.3,0],[-.22,0],[-.15,.3],[.2,.3],[.27,0],[.35,0],[.29,.36],[.31,.62],[.36,.68],[.3,.73],[.24,.66],[.22,.62],[-.16,.66],[-.16,.6],[.21,.55],[.2,.4],[-.2,.4]]
    cutout(s,o.map(([z,y]):V2=>[z,y]),iron2,{depth:.05,edge:dim(iron2,1.25),at:(z,y,d)=>[-d-.025,y,-z]})
  }))
  // Somebody has left a book, face down.
  const left=piece(paint,[.28,seatY+.02,.1],s=>{s.board([[-.13,0,.1],[0,.075,.1],[0,.075,-.1],[-.13,0,-.1]],.015,red);s.board([[0,.075,.1],[.13,0,.1],[.13,0,-.1],[0,.075,-.1]],.015,red)})
  // A robin that is waiting for the crumbs.
  const robin=piece(paint,[-.36,seatY+.52,-.24],s=>{
    // Round as a ball, with the head sunk into it: anything taller is an owl.
    const coat=stock(0x7a5a3c,0x3a2414),bib=stock(0xe8562c,0x7c1c10),oval=(y:number,r:number,z:number)=>round(y,r,8,0,r*1.06).map(([x,Y,Z]):V3=>[x,Y,Z+z])
    lay(s,skin([oval(.015,.035,-.01),oval(.055,.086,-.008),oval(.12,.104,.004),oval(.185,.09,.018),oval(.235,.054,.026),oval(.256,.012,.026)],(i,j)=>j<(i===2?1:2)||j>(i===2?6:5)?i===0?cream:i<4?bib:coat:coat,{ends:[true,true]}))
    s.tube([0,.176,.1],[0,.168,.17],.02,.003,4,gold,0,false,false)
    s.board([[.03,.12,-.07],[-.03,.12,-.07],[-.036,.15,-.25],[.036,.15,-.25]],.012,coat)
    for(const x of [-1,1]){
      s.leaf(x>0?[[.106,.15,.02],[.112,.075,-.01],[.05,.09,-.17]]:[[-.106,.15,.02],[-.05,.09,-.17],[-.112,.075,-.01]],dim(coat,.75))
      disc(s,[x*.052,.2,.095],[.013,0,-x*.007],[0,.013,-.003],7,dark);disc(s,[x*.052+.004,.205,.1],[.005,0,0],[0,.005,0],5,white)
      s.tube([x*.03,-.035,.01],[x*.03,.03,.005],.007,.007,3,gold,0,false,false)
    }
  })
  const sit=new Group();sit.position.set(-.26,0,.04);sit.add(seat,back,...ends,left,robin)
  const post=new Group();post.position.set(.68,0,-.12)
  const foot=piece(paint,[0,0,0],s=>{s.tube([0,0,0],[0,.1,0],.15,.13,8,iron2);s.tube([0,.1,0],[0,.24,0],.085,.06,8,iron2);s.tube([0,.24,0],[0,.29,0],.075,.075,8,gold)})
  const third=.5,poles=range(3).map(i=>piece(paint,[0,0,0],s=>{s.tube([0,0,0],[0,third,0],.042-.006*i,.038-.006*i,8,iron2);if(i===2)s.tube([-.17,.36,0],[.17,.36,0],.016,.016,5,iron2);s.tube([0,third-.03,0],[0,third+.015,0],.05,.05,8,gold,0,true,false)}))
  poles[0].position.y=.27;poles[1].position.y=poles[2].position.y=third;poles[0].add(poles[1]);poles[1].add(poles[2])
  const lamp=piece(paint,[0,third,0],s=>{
    const n=6,t=PI/6
    lay(s,skin([round(.03,.085,n,t),round(.3,.145,n,t)],pane))
    const [a,c]=[round(.03,.09,n,t),round(.3,.15,n,t)];a.forEach((p,i)=>s.tube(p,c[i],.012,.012,3,iron2,0,false,false))
    lay(s,skin([round(0,.05,n,t),round(.035,.1,n,t)],iron2));lay(s,skin([round(.295,.19,n,t),round(.32,.19,n,t),round(.43,.06,n,t),round(.45,.02,n,t)],(_,j)=>j%2?iron2:dim(iron2,.85)))
    s.leaf([...round(.295,.19,n,t)].reverse(),iron2,[0,1,2,3]);s.tube([0,.44,0],[0,.5,0],.02,.028,6,gold)
  })
  poles[2].add(lamp);post.add(foot,poles[0])
  const pose:Fold=(k,b,wind)=>{
    ends.forEach((g,i)=>{const o=pop(.02+i*.06,.4+i*.06,k,.16);show(g,o);g.rotation.z=(i?-1:1)*1.5*(1-o)})
    const u=crease(.16,.46,k,.12);show(back,ramp(.14,.2,k));back.rotation.x=mix(1.55,-.16,u);const y=mix(.03,seatY,crease(.08,.36,k,.1));back.position.y=y;seat.position.y=y
    const o=crease(.4,.68,k,.16);show(seat,ramp(.36,.42,k));seat.rotation.x=mix(-1.35,.0,o)
    const l=pop(.8,1,k,.3);show(left,l);size(left,1,l,1)
    // It looks about, and now and then it hops along.
    const r=ramp(.74,.9,k),t=b*.125*wind,n=Math.floor(t),go=ramp(.86,1,t-n),spot=(i:number)=>[-.36,-.02,.3,.08][((i%4)+4)%4]
    show(robin,r);size(robin,1.4);robin.position.set(mix(spot(n),spot(n+1),go),seatY+.515+.9*(1-r)**2+.12*sin(go*PI),-.245);robin.rotation.y=.5*Math.round(sin(b*.83)*1.4)*wind*(1-go)+(spot(n+1)>spot(n)?1.1:-1.1)*sin(go*PI)
    const f=pop(.1,.4,k,.2);show(foot,f);size(foot,1,f,1)
    // A folded ruler, opening.
    const p=range(3).map(i=>crease(.24+i*.14,.5+i*.14,k,.1));show(poles[0],ramp(.2,.26,k))
    poles[0].rotation.z=-1.5*(1-p[0]);poles[1].rotation.z=2.9*(1-p[1]);poles[2].rotation.z=-2.9*(1-p[2])
    const q=pop(.64,.9,k,.25);show(lamp,q);size(lamp,mix(.2,1,q),q,mix(.2,1,q));lamp.rotation.z=.012*sin(b*.8)*wind
    const on=ramp(.88,.92,k)*(1-.7*ramp(.92,.94,k))+.7*ramp(.95,1,k);paint.uniforms.power.value=.04+.86*on+.02*sin(b*2.3)*wind
  }
  return {parts:[sit,post],pose}
}

// It stands up shut, and then does what an umbrella does.
export function umbrella(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.roof(),1,.3),plainer=hand(ink.home(),1.6,.5),wet=hand(ink.home(),1.5,.2),n=8,top=1.72,stand=new Group()
  const canopy=(o:number,b=0,wind=0)=>{
    const f1=mix(.09,1.3,o),f2=mix(.03,.92,o),pts:V3[]=[[0,top,0]]
    const ring=(r:number,drop:number,i:number,flap=0):V3=>{const a=(i+.5)/n*TAU;return [sin(a)*r,top-drop+flap,cos(a)*r]}
    const r1=.52*sin(f1)+.02,d1=.52*cos(f1),r2=r1+.5*sin(f2),d2=d1+.5*cos(f2)
    for(let i=0;i<n;i++)pts.push(ring(r1,d1,i))
    for(let i=0;i<n;i++)pts.push(ring(r2,d2,i,.012*sin(b*1.4+i*1.9)*wind))
    for(let i=0;i<n;i++)pts.push(ring(r2*mix(.7,.89,o),d2-.035-.01*o,i+.5,.02*sin(b*1.4+i*1.9+1)*wind))
    return pts
  }
  // The writing on this paper is thick, so in another colour it is fainter.
  const panels=[asked(red,colour),beside(cream,colour)].map(k=>colour?{...k,ink:blend(k.ink,k.paper,colour==='black'?.86:.62)}:k)
  const faces:Face[]=range(n).flatMap((i):Face[]=>{const j=(i+1)%n,k=panels[i%2],[a,c,d,e,m]=[1+i,1+j,1+n+i,1+n+j,1+2*n+i];return [[[a,c,0],k,[0]],[[d,m,a],k,[1]],[[m,c,a],k,[0,1,2]],[[m,e,c],k,[2]]]})
  const cloth=new Flex(paint,{points:canopy(1),faces})
  const stick=piece(plainer,[0,0,0],s=>{
    s.tube([0,.2,0],[0,top-.01,0],.022,.022,6,bark,0,false,false);s.tube([0,top-.02,0],[0,top+.13,0],.03,.008,6,gold)
    // The crook of the handle.
    const at=(i:number):V3=>{const a=i/7*PI*1.12;return [-.105+.105*cos(a),.17-.105*sin(a),0]}
    s.tube([0,.17,0],[0,.36,0],.036,.034,7,gold);for(let i=0;i<7;i++)s.tube(at(i+1),at(i),.036,.036,7,gold,0,i===6)
  })
  const runner=piece(plainer,[0,0,0],s=>s.tube([0,-.04,0],[0,.04,0],.045,.045,7,gold,0,false,false))
  // Struts hold it open from below.
  const strut=(o:number)=>{
    const p=canopy(o),y=mix(.62,1.28,o);return range(n).flatMap((i):V3[]=>{const q=p[1+i],a=(i+.5)/n*TAU,s:V3=[cos(a)*.009,0,-sin(a)*.009];return [[s[0],y,s[2]],[-s[0],y,-s[2]],[q[0]*.97-s[0],q[1]-.015,q[2]*.97-s[2]],[q[0]*.97+s[0],q[1]-.015,q[2]*.97+s[2]]]})
  }
  const struts=new Flex(plainer,{points:strut(1),faces:range(n).map((i):Face=>[[i*4,i*4+1,i*4+2,i*4+3],white])})
  stand.add(cloth.mesh,stick,runner,struts.mesh);stand.position.set(-.08,0,0)
  // Two boots, and the puddle they came for.
  const boots=[0,1].map(i=>piece(plainer,[.52+.2*i,.012,.3-.1*i],s=>{
    s.tube([0,.09,-.05],[0,.36,-.055],.068,.082,8,teal,0,false);s.tube([0,.32,-.054],[0,.375,-.055],.09,.09,8,cream,0,false,false);disc(s,[0,.35,-.055],[.082,0,0],[0,0,-.082],8,dark)
    const rib=(z:number,w:number,h:number):V3[]=>([[w,0],[w,h*.6],[w*.55,h],[-w*.55,h],[-w,h*.6],[-w,0]] as V2[]).map(([x,y]):V3=>[x,y,z])
    lay(s,skin([rib(-.13,.055,.12),rib(-.02,.07,.15),rib(.08,.068,.115),rib(.15,.04,.08)],(_,j)=>j%2?teal:dim(teal,.92),{ends:[true,true]}));s.box(0,-.012,.01,.15,.026,.31,dark)
  }))
  const puddle=piece(wet,[.58,.018,.3],s=>{
    const rim=(q:number,y:number)=>range(13).map((i):V3=>{const a=-i/13*TAU,r=q*(.86+.26*rand(i*2.3));return [cos(a)*r*1.35,y,sin(a)*r]})
    s.leaf(rim(.4,0),water,[0,1,2,3]);s.leaf(rim(.27,.006),dim(water,1.12),[0,1,2,3])
  },false)
  const pose:Fold=(k,b,wind)=>{
    const up=crease(.02,.36,k,.08),o=mix(.0,1,pop(.36,.86,k,.12)),pump=.012*sin(b*.9)*wind*ramp(.86,1,k)
    show(stand,ramp(0,.03,k));stand.rotation.set(.1*up,.35,mix(1.5,.14,up)+.03*sin(b*.6)*wind*ramp(.86,1,k));size(stand,mix(.5,1,ramp(0,.14,k)))
    cloth.bend(canopy(o+pump,b,wind));struts.bend(strut(o+pump));runner.position.y=mix(.62,1.28,o)
    const p=pop(.4,.8,k,.14);show(puddle,p);size(puddle,p,1,p)
    boots.forEach((g,i)=>{const u=pop(.62+i*.08,.92+i*.06,k,.3);show(g,u);g.scale.y=max(.01,u);g.rotation.y=.35+i*.28;g.position.y=.012+.05*max(0,sin(b*.8+i*PI)-.8)*wind*ramp(.9,1,k)*4})
  }
  return {parts:[stand,puddle,...boots],pose}
}

// It lies there shut. Then the cover goes over, and a hill with a house on
// it stands up out of the middle.
export function book(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=ink.home(),leaf=ink.tree(),tiles=ink.roof(),W=1.06,D=.68,lift=.15,binding=asked(teal,colour),rim=colour?.13:.05,edge=stock(0xf2dfb8,0xb98a5a)
  const curve=(x:number)=>.045+.115*Math.pow(sin(Math.min(1,(x+.04)/.62)*PI*.5),.8)*(1-.32*(x/W)**2),m=7
  // A cover somebody chose shows further round the pages, and stays clear of snow.
  const cover=colour?hand(ink.home(),1,.12):paint
  const back=(x:number)=>piece(cover,[0,0,0],s=>s.board(x>0?[[0,-.12,D+rim],[W-.05+rim,-.12,D+rim],[W-.05+rim,-.12,-D-rim],[0,-.12,-D-rim]]:[[.05-W-rim,-.12,D+rim],[0,-.12,D+rim],[0,-.12,-D-rim],[.05-W-rim,-.12,-D-rim]],.03,binding))
  const half=(x:number)=>piece(paint,[0,lift,0],s=>{
    const at=range(m+1).map((i):V3=>{const q=(i/m)*(W-.07);return [x*q,curve(q)-lift,0]}),line=x>0?at:[...at].reverse()
    strip(s,line,[0,0,-D],white)
    for(const z of [1,-1])for(let i=0;i<m;i++){const [a,c]=[line[i],line[i+1]],q:V3[]=[[a[0],-.12,z*D],[c[0],-.12,z*D],[c[0],c[1],z*D],[a[0],a[1],z*D]];s.leaf(z>0?q:q.reverse(),edge,[1,3])}
    const e=at[m],o:V3[]=[[e[0],-.12,D],[e[0],-.12,-D],[e[0],e[1],-D],[e[0],e[1],D]];s.leaf(x>0?o:o.reverse(),edge,[])
  })
  const right=half(1),left=half(-1);right.add(back(1));left.add(back(-1))
  const spine=piece(cover,[0,0,0],s=>s.box(0,.0,0,.12,.03,(D+rim)*2,binding))
  const ribbon=piece(paint,[.02,.1,D],s=>strip(s,[[0,.0,-.04],[.01,-.01,.05],[.03,-.085,.1],[.05,-.09,.26]],[.035,0,0],asked(red,colour)))
  // The scene is three cut layers in a V, like any good pop-up.
  const vee=(s:Sheets,o:V2[],k:Stock)=>{for(const x of [1,-1])cutout(s,x>0?o:o.map(([u,v]):V2=>[-u,v]).reverse(),k,{depth:.025,at:(u,v,d)=>[u,v,d+Math.abs(u)*.34]})}
  const meadow=stock(0x8fbb7c,0x2f6244),far=piece(leaf,[0,.08,-.3],s=>vee(s,[[0,0],[.78,0],[.7,.16],[.5,.33],[.3,.52],[.12,.62],[0,.64]],greens[1]))
  const hill=piece(leaf,[0,.08,-.05],s=>vee(s,[[0,0],[.72,0],[.62,.12],[.4,.27],[.18,.36],[0,.37]],meadow))
  const near=piece(leaf,[0,.08,.2],s=>vee(s,[[0,0],[.52,0],[.4,.1],[.2,.165],[0,.17]],spring[0]))
  const home=piece(paint,[0,.43,-.1],s=>{
    const w=.17,d=.12,h=.2,c=warm(cream)
    s.box(0,0,0,w*2,h,d*2,c);for(const z of [1,-1]){const g:V3[]=[[-w,h,z*d],[w,h,z*d],[0,h+.17,z*d]];s.leaf(z>0?g:[g[1],g[0],g[2]],c,[0])}
    s.leaf([[.03,.06,d+.006],[.12,.06,d+.006],[.12,.15,d+.006],[.03,.15,d+.006]],pane);s.leaf([[-.12,0,d+.006],[-.03,0,d+.006],[-.03,.14,d+.006],[-.12,.14,d+.006]],teal)
    s.leaf([[-w,.06,-d-.0+.02],[-w,.06,d-.02],[-w,.15,d-.02],[-w,.15,-d+.02]].map(([x,y,z]):V3=>[x-.004,y,z*.4]),pane)
  })
  const roof=piece(tiles,[0,.63,-.1],s=>{for(const x of [1,-1]){const a:V3=[0,.19,.16],b:V3=[x*.225,-.035,.16],q:V3[]=[b,[b[0],b[1],-.16],[0,.19,-.16],a];s.board(x>0?q:[...q].reverse(),.025,asked(red,colour),[x>0?2:0])}s.box(.09,.1,-.04,.055,.15,.055,red)})
  const pines=([[-.42,.24,.0,1],[.4,.27,-.02,.86],[-.27,.13,.24,.6]] as [number,number,number,number][]).map(([x,y,z,q])=>piece(leaf,[x,y+.06,z],s=>{for(let i=0;i<3;i++)pleats(s,(.05+i*.12)*q,(.13-.032*i)*q,.2*q,6,greens[i],i*.4,.74)}))
  // A corner that the wind keeps trying to turn.
  const loose=(air:number)=>range(m+1).flatMap((i):V3[]=>{const q=.3+(i/m)*(W-.38),u=i/m,y=curve(q)+.012;return [[q-.05*air*u*u,y+air*u*u*.7,D-.012],[q-.02*air*u*u,y+air*u*u*.22,-D+.012]]})
  const flap=new Flex(paint,{points:loose(.2),faces:range(m).map((i):Face=>[[i*2,i*2+2,i*2+3,i*2+1],white,[1,3].filter(e=>e===1?i<m-1:i>0)])})
  const all=new Group();all.rotation.y=-.12;all.add(right,left,spine,ribbon,far,hill,near,home,roof,...pines,flap.mesh)
  const pose:Fold=(k,b,wind)=>{
    const thick=pop(0,.26,k,.12),open=crease(.18,.6,k,.05);size(all,1,thick,1)
    left.rotation.z=-PI*(1-Math.min(1.01,open));all.position.x=-W*.5*(1-open)
    show(ribbon,ramp(.5,.56,k));size(ribbon,1,1,ramp(.5,.7,k))
    const up=(a:number,e:number)=>pop(a,e,k,.18);
    [far,hill,near].forEach((g,i)=>{const o=up(.46+i*.06,.82+i*.05);show(g,o);g.rotation.x=-1.45*(1-o);g.position.z=[-.3,-.05,.2][i]})
    const h=up(.64,.94);show(home,h);show(roof,h);size(home,mix(.5,1,h),h,mix(.3,1,h));size(roof,mix(.5,1,h),h,mix(.3,1,h));roof.position.y=.43+.2*h
    pines.forEach((g,i)=>{const o=up(.7+i*.06,1);show(g,o);size(g,mix(.4,1,o),o,mix(.4,1,o));g.rotation.z=.03*sin(b*.8+i*2)*wind})
    const f=ramp(.72,.8,k);show(flap.mesh,f);flap.bend(loose(f*(.16+.12*sin(b*.55)*sin(b*.21+1)*wind+.03*sin(b*2.1)*wind)))
    paint.uniforms.power.value=.1+.7*ramp(.88,1,k)
  }
  return {parts:[all],pose}
}

// Two sides stand up, and one long strip goes over them from bumper to
// bumper. The tree is for tonight.
export function car(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=hand(ink.home(),1.35,.7),smoke=ink.plain(),leaf=ink.tree(),half=.41,body=asked(stock(0x3f9dab,0x0d4656),colour),low=dim(body,.9),lit=stock(0xffd07a,0,0,1)
  const line:V2[]=[[-.84,.17],[-.9,.36],[-.86,.52],[-.68,.58],[-.48,.93],[.16,.95],[.42,.6],[.84,.53],[.92,.4],[.88,.17]]
  const tone=(i:number):Stock=>i===4?cream:i===0||i===8?low:body
  // The strip, with the glass set into it.
  const over=(o:(i:number)=>number,y0:number)=>{
    let u=-line.slice(1).reduce((l,p,i)=>l+hypot(p[0]-line[i][0],p[1]-line[i][1]),0)/2
    const at=line.map(([x,y],i):V3=>{if(i)u+=hypot(x-line[i-1][0],y-line[i-1][1]);const k=o(i);return [mix(u,x,k),mix(y0,y,k),0]})
    const pts=at.flatMap(([x,y]):V3[]=>[[x,y,half],[x,y,-half]])
    for(const i of [3,5]){const a=at[i],c=at[i+1],l=hypot(c[0]-a[0],c[1]-a[1])||1,n=[-(c[1]-a[1])/l*.008,(c[0]-a[0])/l*.008];for(const [t,z] of [[.12,1],[.9,1],[.9,-1],[.12,-1]])pts.push([mix(a[0],c[0],t)+n[0],mix(a[1],c[1],t)+n[1],z*half*.86])}
    return pts
  }
  const s0=line.length*2,faces:Face[]=[...range(line.length-1).map((i):Face=>[[i*2,i*2+2,i*2+3,i*2+1],tone(i),[]]),[[s0,s0+1,s0+2,s0+3],lit],[[s0+4,s0+5,s0+6,s0+7],lit]]
  const hood=new Flex(paint,{points:over(()=>1,0),faces})
  const sides=[1,-1].map(z=>piece(paint,[0,.17,z*half],s=>{
    const at=(x:number,y:number,o=0):V3=>[z*x,y-.17,z*o],turn=(p:V2[])=>z>0?p:p.map(([x,y]):V2=>[-x,y]).reverse()
    const outline=[...line].reverse()
    outline.unshift(outline.pop()!)
    cutout(s,turn(outline),body,{depth:.03,at:(x,y,d)=>at(x,y,d)})
    const sheet=(p:V2[],k:Stock,o:number)=>s.leaf(turn(p).map(([x,y])=>at(x,y,o)),k)
    sheet([[-.62,.6],[-.18,.6],[-.18,.88],[-.46,.88]],white,.006);sheet([[-.13,.6],[.36,.6],[.15,.9],[-.13,.89]],white,.006)
    sheet([[-.565,.625],[-.205,.625],[-.205,.855],[-.445,.855]],lit,.012);sheet([[-.105,.625],[.3,.625],[.135,.872],[-.105,.865]],lit,.012)
    sheet([[-.88,.4],[.9,.4],[.9,.44],[-.88,.44]],cream,.008);sheet([[-.02,.5],[.08,.5],[.08,.525],[-.02,.525]],gold,.012)
    for(const x of [-.52,.52]){const a=range(9).map((i):V2=>[x+.215*cos(i/8*PI),.17+.225*sin(i/8*PI)]);s.leaf(turn(a).map(([X,y])=>at(X,y,.014)),dark,[0,1,2,3])}
  }))
  const wheels=([[-.52,1],[.52,1],[-.52,-1],[.52,-1]] as V2[]).map(([x,z])=>piece(paint,[x,.165,z*(half+.0)],s=>{
    const n=12;s.tube([0,0,z*-.09],[0,0,z*.045],.165,.165,n,iron,0,true,false)
    disc(s,[0,0,z*.05],[.115,0,0],[0,z*.115,0],n,cream);for(let i=0;i<5;i++){const a=i/5*TAU,c=cos(a),q=sin(a),w=.02,p:V3[]=[[-q*w,c*w,z*.056],[c*.105-q*w,q*.105+c*w,z*.056],[c*.105+q*w,q*.105-c*w,z*.056],[q*w,-c*w,z*.056]];s.leaf(z>0?p.reverse():p,gold)}
    disc(s,[0,0,z*.062],[.038,0,0],[0,z*.038,0],7,red)
  }))
  const trim=piece(paint,[0,0,0],s=>{
    for(const x of [1,-1]){s.box(x*.915,.17,0,.05,.075,half*2+.06,cream);s.box(x*.945,.245,0,.012,.085,.26,white)}
    for(const z of [1,-1]){
      s.tube([.86,.43,z*.27],[.95,.43,z*.27],.085,.09,10,gold,0,true,false);disc(s,[.955,.43,z*.27],[0,0,-.07],[0,.07,0],9,lit)
      s.tube([-.86,.43,z*.3],[-.91,.43,z*.3],.045,.045,7,red,0,true,false)
    }
    for(let i=0;i<4;i++)s.box(.915,.3+i*.045,0,.012,.018,.3,dark)
    // A rack on the roof.
    for(const x of [-.36,.06])s.box(x,.945,0,.03,.045,half*1.7,dark)
  })
  const load=new Group();load.position.set(-.74,1.1,.02);load.rotation.z=-PI/2+.03
  const tree=piece(leaf,[0,0,0],s=>{s.tube([0,-.1,0],[0,.3,0],.035,.03,6,bark);for(let i=0;i<4;i++)pleats(s,.06+i*.27,.2-.04*i,.42-.04*i,9,greens[i%3],i*.5,.74)})
  const cord=piece(paint,[0,0,0],s=>{for(const y of [.38,.78])s.tube([0,y,0],[0,y+.035,0],.175-.05*(y-.38),.17-.05*(y-.38),9,red,0,false,false)})
  load.add(tree,cord)
  const drive=new Group(),all=new Group();drive.add(hood.mesh,...sides,trim,load);all.rotation.y=-.42;all.add(drive,...wheels)
  const g=puff(),puffs=range(3).map(()=>{const m=new Mesh(g,smoke);all.add(m);return m});smoke.uniforms.power.value=.3
  const pose:Fold=(k,b,wind)=>{
    const u=crease(.02,.34,k,.12);sides.forEach((o,i)=>{o.rotation.x=(i?-1:1)*1.52*(1-u);o.position.y=mix(.02,.17,u)})
    // The strip closes from the roof outwards.
    hood.bend(over(i=>crease(.2+Math.abs(i-4.5)*.05,.44+Math.abs(i-4.5)*.05,k,.08),.012));show(hood.mesh,ramp(.02,.08,k))
    const t=pop(.6,.86,k,.2);show(trim,t);size(trim,mix(.9,1,t),1,t)
    wheels.forEach((o,i)=>{const w=pop(.46+i*.05,.72+i*.05,k,.24);show(o,w);size(o,w);o.position.z=(i<2?1:-1)*(half+.5*(1-w));o.rotation.z=-6*(1-w)})
    const l=pop(.74,.98,k,.2);show(load,l);load.position.y=1.1+.7*(1-ramp(.72,.84,k));size(load,mix(.6,1,l))
    const hop=.09*max(0,sin(ramp(.84,1,k)*PI)),run=wind*ramp(.96,1,k)
    drive.position.y=hop+(.006*sin(b*21)+.008*sin(b*1.1))*run;drive.rotation.z=.006*sin(b*17)*run
    puffs.forEach((m,i)=>{const a=(((b*.34+i/3)%1)+1)%1;m.visible=k>.97&&wind>0;m.position.set(-1-.5*a,.2+.42*a*a,-.25+.05*sin(i*2+b));m.scale.setScalar(max(.001,(.08+.26*a)*Math.min(1,a*8)*(1-a**3)));m.rotation.set(a*2,i,a)})
    paint.uniforms.power.value=.1+.6*ramp(.86,1,k)
  }
  return {parts:[all],pose}
}
