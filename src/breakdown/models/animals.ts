import {Group} from 'three'
import {rgb} from '../../opus/kit.ts'
import {Flex,skin,lay,piece,cutout,disc,strip,round,pop,crease,ramp,mix,lerp,range,show,size,dim,asked,blend,stock,red,gold,cream,white,dark,hand,
  sin,cos,TAU,max,type Colour,type Face,type Fold,type Inks,type Made,type V2,type V3} from './card.ts'

// Animals keep most of the snow off their coats.
const coat=(ink:Inks,small:number)=>hand(ink.home(),small,.3)
const oval=(z:number,w:number,h:number,y=0,n=8):V3[]=>range(n).map((i):V3=>{const a=(i+.5)/n*TAU;return [cos(a)*w,y+sin(a)*h,z]})

// It sits up in one stretch, and the tail comes last.
export function cat(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=coat(ink,1.45),fur=asked(stock(0x74497a,0x2c1430),colour),deep=dim(fur,.9),tip=cream
  const ribs:[number,number,number,number][]=[[.01,.31,.38,-.08],[.16,.37,.44,-.11],[.4,.34,.4,-.11],[.68,.25,.3,-.03],[.9,.175,.2,.03],[1.04,.13,.15,.05]]
  const body=(k:number,b:number,wind:number)=>ribs.map(([y,w,d,z],i)=>{
    const up=crease(i*.03,.36+i*.045,k,.16),breath=1+.018*sin(b*.8)*wind*(i>0&&i<4?1:0)
    return round(max(.012,y*up),w*breath*mix(1.18,1,up),8,TAU/16,d*breath*mix(1.18,1,up)).map(([x,Y,Z]):V3=>[x,Y,Z+z])
  }).flat()
  const trunk=new Flex(paint,{points:body(1,0,0),faces:skin(range(6).map(i=>body(1,0,0).slice(i*8,i*8+8)),(i,j)=>j===7&&i>1?cream:(i+j)%2?fur:deep).faces})
  // Paws together, and the haunches folded beside them.
  const legs=[-1,1].map(x=>piece(paint,[x*.1,0,.2],s=>{
    s.tube([0,.56,-.02],[x*.02,.07,.1],.085,.062,6,x>0?fur:deep,.3,false);s.box(x*.02,0,.14,.13,.085,.19,cream)
  }))
  const hips=[-1,1].map(x=>piece(paint,[x*.3,0,-.04],s=>{
    const n=7,rim=(i:number):V3=>{const a=i/n*TAU+.4;return [x*(.02+.03*sin(a)),.25+sin(a)*.24,cos(a)*.27]}
    for(let i=0;i<n;i++)s.leaf(x>0?[rim(i+1),rim(i),[.13,.2,.03]]:[rim(i),rim(i+1),[-.13,.2,.03]],i%2?fur:deep)
    s.box(x*.05,0,.2,.13,.08,.26,cream)
  }))
  const head=piece(paint,[0,0,0],s=>{
    lay(s,skin([oval(-.24,.1,.09),oval(-.14,.24,.19),oval(.05,.3,.225),oval(.17,.235,.17,-.01),oval(.235,.13,.09,-.03)],(i,j)=>(i+j)%2?fur:deep,{ends:[true,true]}))
    // A cream muzzle, a red nose and three whiskers a side.
    lay(s,skin([oval(.17,.15,.1,-.075),oval(.265,.115,.075,-.075),oval(.295,.05,.03,-.07)],cream,{ends:[false,true]}))
    s.leaf([[0,-.075,.315],[.04,-.03,.302],[-.04,-.03,.302]],red,[0,1,2,3])
    for(const x of [-1,1]){
      const smile:V3[]=[[0,-.1,.302],[x*.022,-.125,.298],[x*.052,-.128,.29],[x*.08,-.105,.28]];strip(s,x>0?smile:smile.reverse(),[0,.006,0],dark)
      for(const i of [-1,0,1]){const w:V3[]=[[x*.09,-.075+i*.018,.275],[x*.34,-.07+i*.07,.24]];strip(s,x>0?w:[...w].reverse(),[0,.006,0],white)}
      // Wide open, the way they are in the evening.
      const e:V3=[x*.1,.05,.228]
      s.tube([e[0],e[1],.13],e,.07,.068,12,dim(fur,.8),0,true,false);disc(s,[e[0],e[1],.23],[.06,0,0],[0,.06,0],12,stock(0xf6c14b,0xf6c14b,0,.55))
      disc(s,[e[0],e[1],.233],[.038,0,0],[0,.05,0],12,dark);disc(s,[e[0]+.013,e[1]+.021,.236],[.015,0,0],[0,.015,0],7,white);disc(s,[e[0]-.014,e[1]-.02,.236],[.008,0,0],[0,.008,0],5,white)
    }
  })
  const ears=[-1,1].map(x=>piece(paint,[x*.17,.13,.03],s=>{
    const a:V3=[-.105,-.03,0],b:V3=[.105,-.03,0],t:V3=[x*.045,.25,-.02],r:V3=[0,-.02,-.12]
    s.leaf([a,b,t],fur);s.leaf([b,r,t],deep);s.leaf([r,a,t],deep)
    s.leaf([[-.06,-.01,.012],[.06,-.01,.012],[x*.036,.17,-.002]],stock(0xf2b49a,0xa85a4a))
  }))
  const neck=new Group();neck.add(head,...ears)
  const collar=piece(paint,[0,0,0],s=>{
    s.tube([0,-.035,0],[0,.035,0],.165,.155,10,red,0,false,false);s.tube([0,-.075,.165],[0,-.02,.185],.035,.035,8,gold,0,true,false)
  })
  // Up behind, with a hook at the end.
  const line:V3[]=[[.1,.1,-.4],[.4,.09,-.5],[.6,.26,-.5],[.62,.54,-.46],[.56,.8,-.43],[.6,1.02,-.41],[.75,1.1,-.4],[.85,1.02,-.39]]
  const wide=[.075,.08,.078,.075,.07,.066,.058,.012],m=6
  const tail=(k:number,b:number,wind:number)=>{
    const flat=line.map((p,i):V3=>{
      const o=crease(.42+i*.03,.74+i*.03,k,.1),sway=wind*.07*(i/7)**1.6*sin(b*.9-i*.45)
      return lerp([.1+i*.13,.03,-.42-.02*i],[p[0]+sway,p[1],p[2]],o)
    })
    return flat.map((p,i)=>{
      const a=flat[max(0,i-1)],c=flat[Math.min(7,i+1)],d=[c[0]-a[0],c[1]-a[1]],l=Math.hypot(...d)||1,n=[-d[1]/l,d[0]/l]
      const w=wide[i]*ramp(.36,.6,k)
      return range(m).map((j):V3=>{const t=j/m*TAU;return [p[0]+n[0]*cos(t)*w,max(.012,p[1]+n[1]*cos(t)*w),p[2]+sin(t)*w]})
    })
  }
  const curl=new Flex(paint,skin(tail(1,0,0),(i,j)=>i>4?tip:(i+j)%2?fur:deep,{along:true}))
  // A ball of wool, with an end that got away.
  const wool=piece(paint,[-.62,.15,.42],s=>{
    const n=9,m=5,at=(i:number,j:number):V3=>{const a=i/n*TAU,v=j/m*Math.PI;return [cos(a)*sin(v)*.15,-cos(v)*.15,-sin(a)*sin(v)*.15]}
    lay(s,skin(range(m+1).map(j=>range(n).map(i=>at(i+j*.5,j)).reverse()),(i,j)=>(i+j)%3?red:dim(red,.8)))
  })
  const loose=piece(paint,[-.62,.0,.42],s=>strip(s,[[-.02,.012,.12],[.1,.012,.2],[.24,.012,.17],[.33,.012,.24],[.46,.012,.27]],[0,0,-.012],red),false)
  const pose:Fold=(k,b,wind)=>{
    const y=pop(.66,.98,k,.3),to=.05*sin(b*.6)*wind;show(wool,y);size(wool,y);wool.position.x=-.62+to-.5*(1-y);wool.rotation.z=-to/.15+3*(1-y);show(loose,ramp(.8,.86,k));size(loose,ramp(.8,1,k),1,1)
    trunk.bend(body(k,b,wind));curl.bend(tail(k,b,wind).flat())
    const o=pop(.4,.86,k,.18),high=1.2*crease(.15,.58,k,.16)
    show(neck,o);size(neck,1.1*o,1.1*o,1.1*mix(.08,1,o))
    const look=wind*(.34*sin(b*.17)+.1*sin(b*.41))
    neck.position.set(0,max(.05,high),.1);neck.rotation.set(.9*(1-o),look,.07*sin(b*.23+1)*wind)
    ears.forEach((e,i)=>{const u=pop(.62+i*.06,.96,k,.3),flick=wind*max(0,sin(b*.52+i*2.4)-.93)*5;show(e,u);size(e,1,u,1);e.rotation.set(-1.2*(1-u),0,(i?1:-1)*flick)})
    collar.position.set(0,max(.03,.985*crease(.15,.56,k,.16)),.075);collar.rotation.x=.16;size(collar,pop(.5,.9,k,.2))
    legs.forEach((g,i)=>{const u=pop(.24+i*.07,.7+i*.07,k,.16);show(g,u);g.rotation.x=-1.5*(1-u);g.scale.y=max(.02,u)})
    hips.forEach((g,i)=>{const u=pop(.3+i*.06,.76,k,.16);show(g,u);g.rotation.z=(i?-1:1)*1.4*(1-u)})
  }
  return {parts:[trunk.mesh,curl.mesh,neck,collar,...legs,...hips,wool,loose],pose}
}

// Cut in one piece and creased along the back, so that it stands on its legs.
export function dog(ink:Inks,_:unknown,colour?:Colour):Made{
  const paint=coat(ink,1.8),fur=asked(stock(0xe3a24a,0x84480f),colour),deep=dim(fur,.9)
  // Black dogs and white ones have brown ears as well.
  const patch=colour&&colour!=='black'&&colour!=='white'?dim(fur,.7):stock(0x8b5230,0x43220f)
  const top=.78,half=.15,side:V2[]=[[-.6,0],[-.43,0],[-.41,.2],[-.3,.35],[.2,.33],[.3,.2],[.31,0],[.48,0],[.51,.28],[.6,.52],[.56,top],[.3,top-.02],[-.38,top-.02],[-.58,top-.08],[-.68,.44]]
  const flank=(z:number)=>piece(paint,[0,0,z*half],s=>{
    const at=(x:number,y:number,d:number):V3=>[x,y-top,(z>0?d:-d)]
    const o=z>0?side:side.map(([x,y]):V2=>[x,y])
    if(z>0)cutout(s,o,fur,{depth:.05,at})
    // The other side is the same cut, turned over.
    else cutout(s,o.map(([x,y]):V2=>[-x,y]).reverse(),fur,{depth:.05,at:(x,y,d)=>[-x,y-top,-d]})
    for(const [x,w] of [[-.515,.19],[.395,.19]])s.box(x,-top,z*.0,w,.09,.1,cream)
    // A saddle, and a freckle on the hip.
    const q=z*.012,saddle:V3[]=[[-.36,-.02,q],[-.26,-.24,q],[.02,-.27,q],[.18,-.02,q]]
    s.leaf(z>0?saddle:[...saddle].reverse(),patch)
  })
  const sides=[flank(1),flank(-1)]
  const ridge=piece(paint,[0,0,0],s=>strip(s,[[-.68,.44,0],[-.58,top-.08,0],[-.38,top-.02,0],[.2,top-.02,0],[.3,top-.02,0],[.56,top,0],[.6,.52,0],[.51,.28,0]],[0,0,-half],i=>i===2?patch:i>4?cream:i%2?fur:deep))
  const neck=piece(paint,[.44,.66,0],s=>{
    s.tube([-.02,-.06,0],[.14,.24,0],.17,.135,8,fur,0,false);s.tube([.075,.1,0],[.105,.165,0],.17,.165,10,red,0,false,false)
    s.tube([.17,.04,.06],[.19,.045,.07],.045,.045,8,gold,0,true,false)
  })
  const skull=[oval(-.23,.12,.1),oval(-.13,.215,.18),oval(.07,.225,.19),oval(.17,.14,.115,-.045)],nose=[oval(.13,.125,.1,-.07),oval(.33,.11,.085,-.075),oval(.4,.07,.05,-.065)]
  const head=piece(paint,[0,0,0],s=>{
    lay(s,skin(skull,(i,j)=>j===0||j===1?i===1&&j===0?patch:fur:(i+j)%2?fur:deep,{ends:[true,true]}))
    lay(s,skin(nose,(i,j)=>j%2?cream:dim(cream,.95),{ends:[false,true]}))
    s.tube([0,-.02,.375],[0,-.025,.435],.055,.042,8,dark,0,true,false)
    for(const x of [-1,1]){
      const e:V3=[x*.095,.065,.135]
      if(x>0)s.tube([e[0],e[1],.08],[e[0],e[1],.137],.088,.078,9,patch,0,true,false)
      s.tube([e[0],e[1],.1],[e[0],e[1],.152],.047,.042,9,dark,0,true,false);disc(s,[e[0]+.014,e[1]+.017,.157],[.014,0,0],[0,.014,0],5,white)
    }
  })
  // Ears that hang from a crease of their own.
  const ears=[-1,1].map(x=>piece(paint,[x*.115,.165,-.02],s=>{
    const o:V2[]=[[-.07,0],[-.11,-.17],[-.075,-.31],[.0,-.36],[.085,-.29],[.11,-.13],[.07,0]]
    // Over the brow first, then straight down.
    const out=(y:number)=>.135*(1-Math.exp(y*11))
    cutout(s,x>0?o:o,patch,{depth:.03,at:(z,y,d)=>[x*(out(y)+d+.03),y+.04*Math.exp(y*11),-x*z]})
  }))
  const tongue=piece(paint,[.0,-.135,.33],s=>strip(s,[[0,.0,0],[0,-.015,.075],[0,-.12,.105]],[-.042,0,0],i=>i?red:dim(red,.8)))
  const face=new Group();face.add(head,...ears,tongue)
  const tail=piece(paint,[-.6,top-.09,0],s=>{s.tube([.03,-.04,0],[-.13,.13,0],.07,.055,6,fur,0,false);s.tube([-.13,.13,0],[-.15,.32,0],.055,.045,6,deep,0,false);s.tube([-.15,.32,0],[-.07,.45,0],.045,.006,6,cream,0,false)})
  // Its ball, which it would like you to throw.
  const ball=piece(paint,[.86,.12,.5],s=>{const n=9,m=6;lay(s,skin(range(m+1).map(j=>round(-cos(j/m*Math.PI)*.12,sin(j/m*Math.PI)*.12,n)),j=>j===2||j===3?cream:red))})
  const all=new Group();all.rotation.y=-.28;all.add(...sides,ridge,neck,face,tail,ball)
  const pose:Fold=(k,b,wind)=>{
    const y=pop(.7,1,k,.3),hop=Math.abs(sin(k*13))*(1-ramp(.72,1,k));show(ball,y);size(ball,y);ball.position.y=.12+.5*hop;ball.rotation.set(.2,0,.5-3*(1-y))
    // Flat on the page like a skin, then the back lifts and the legs come under it.
    const up=crease(.02,.44,k,.12),open=mix(1.5,.13,Math.min(1.06,up)),high=max(.035,top*cos(open)/cos(.13)),pant=wind*.012*sin(b*2.6)
    sides.forEach((g,i)=>{g.position.y=high+pant*.3;g.rotation.x=(i?1:-1)*open})
    ridge.scale.y=high/top;ridge.position.y=0
    const n=pop(.34,.78,k,.18);show(neck,n);neck.position.y=high-.12;neck.rotation.z=-1.3*(1-n)
    const h=pop(.46,.9,k,.2),tilt=wind*.16*max(-1,Math.min(1,2.2*sin(b*.19)))
    show(face,h);size(face,mix(.4,1,h));face.position.set(.62-.05*(1-h),high+.3*n-.22*(1-h)+pant,.06);face.rotation.set(1.1*(1-h),.26+.14*sin(b*.27)*wind,tilt)
    ears.forEach((e,i)=>{const o=pop(.6+i*.05,1,k,.4);show(e,o);e.rotation.set(0,i?-.62:.62,(i?1:-1)*(1.9*(1-o)+.04+.05*sin(b*2.6+i)*wind),'YXZ')})
    const t=pop(.7,.98,k,.3);show(tongue,t);size(tongue,1,t*(1+.14*sin(b*2.6)*wind),t)
    const w=pop(.5,.92,k,.25);show(tail,w);tail.position.y=high-.09;tail.rotation.set(.62*sin(b*3.1)*wind,0,1.3*(1-w))
  }
  return {parts:[all],pose}
}

// The crane. The four corners of the square become a neck, a tail and two
// wings, as they do in the real one.
export function bird(ink:Inks,lift:()=>number,colour?:Colour):Made{
  const paint=hand(ink.home(),1.5,.12),coatOf=colour?dim(asked(red,colour),.93):stock(0xdc4a30,0x94281a),low=dim(coatOf,.9),slim=asked(stock(0xef6a3e,0x8a2412),colour)
  paint.uniforms.own.value=.3
  // The wing nearest to you shows its other side, so that has the colour too.
  paint.uniforms.back.value.set(...rgb(colour?blend(slim.paper,0xffe6c0,.22):0xffe6c0),1)
  // Neck, brow, beak, tail, hump; throat, shoulder and rump, each with a twin
  // on the far side; then a wing's middle crease and its tip.
  const make=(p:Record<string,V3>)=>['neck','brow','beak','tail','hump','throat','keel'].map(n=>p[n]).concat(...[1,-1].map(z=>['shoulder','rump','jaw','fore','hind','tip'].map((n):V3=>[p[n][0],p[n][1],p[n][2]*z])))
  const flat=make({neck:[.86,.02,0],brow:[.88,.022,0],beak:[1,.02,0],tail:[-1,.02,0],hump:[0,.026,0],throat:[.16,.016,.001],keel:[-.16,.016,.001],
    shoulder:[.2,.022,.18],rump:[-.2,.022,.18],jaw:[.86,.02,.03],fore:[.26,.02,.52],hind:[-.26,.02,.52],tip:[0,.02,1]})
  const shut=make({neck:[.24,.92,0],brow:[.25,.94,0],beak:[.27,1.05,0],tail:[-.27,1.05,0],hump:[0,.42,0],throat:[.12,.03,0],keel:[-.12,.03,0],
    shoulder:[.24,.36,.05],rump:[-.24,.36,.05],jaw:[.24,.92,.02],fore:[.2,.66,.09],hind:[-.2,.66,.09],tip:[0,1.02,.12]})
  const wings=(flap:number,late:number)=>{
    const y=.1+.6*sin(flap),z=.09+.6*cos(flap),a=flap+late
    // A long neck with a bent head, a straight tail, and wings as broad as the sheet allows.
    return make({neck:[.74,.74,0],brow:[.8,.8,0],beak:[1.08,.6,0],tail:[-1.08,.5,0],hump:[-.02,.22,0],throat:[.17,-.17,0],keel:[-.15,-.17,0],
      shoulder:[.24,.07,.09],rump:[-.24,.07,.09],jaw:[.72,.67,.04],fore:[.33,y,z],hind:[-.33,y-.03,z],tip:[-.2,y+.72*sin(a)-.02,z+.72*cos(a)]})
  }
  const faces:Face[]=[]
  for(const o of [7,13]){
    const [sh,ru,ja,fo,hi,ti]=range(6).map(i=>i+o),near=o===7
    const add=(c:number[],s=coatOf,open:number[]=[])=>faces.push([near?c:[...c].reverse(),s,near?open:open.map(e=>(2*c.length-2-e)%c.length)])
    add([6,5,sh,ru],low);add([ru,sh,4],coatOf);add([5,0,ja,sh],dim(slim,.9));add([sh,ja,1],slim);add([ja,2,1],slim);add([ja,0,2],dim(slim,.86))
    add([6,ru,3],dim(slim,.9));add([ru,4,3],slim);add([sh,1,4],coatOf)
    add([ru,hi,fo,sh],coatOf,[1]);add([hi,ti,fo],low,[2])
  }
  const sheet=new Flex(paint,{points:wings(.3,-.2),faces}),fly=new Group(),turn=new Group()
  fly.add(sheet.mesh);turn.add(fly)
  const pose:Fold=(k,b,wind)=>{
    const a=crease(.02,.34,k,.06),o=crease(.3,.62,k,.14),up=ramp(.5,1,k),work=1-ramp(.8,1,k)
    // Hard strokes to get off the page, then long lazy ones.
    const beatOf=b*1.25+k*9,flap=mix(.5,.5+.32*sin(beatOf),max(wind,work*o)),late=-.24+.34*sin(beatOf-1.1)*max(wind,work*o)
    sheet.bend(wings(flap,late).map((p,i)=>lerp(lerp(flat[i],shut[i],a),p,o)))
    fly.position.set(.12*sin(b*.31)*wind*up,.18*o+(lift()-.18)*up-.05*sin(beatOf-.4)*wind*up,.1*sin(b*.23+1)*wind*up)
    fly.rotation.set(.08*sin(b*.31+.6)*wind*up,0,.1*up+.04*sin(b*.4)*wind);turn.rotation.y=-.5*o
  }
  return {parts:[turn],pose}
}
