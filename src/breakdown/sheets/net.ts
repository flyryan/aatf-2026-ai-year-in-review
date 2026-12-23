import {Matrix4,Vector3} from 'three'
import {type V2,type V3} from '../../opus/kit.ts'
import {type HouseShape} from '../../opus/town.ts'
import {type BuildingId} from '../api.ts'

// How each building is cut and folded. Lengths are the town's own units.
// A piece lies flat in x and y with its printed side towards +z, and every
// face keeps those flat coordinates. Folding only turns it about its hinge.
export type Face={
  id:string
  // Counterclockwise. A shared edge appears in both faces, run the other way.
  outline:V2[]
  // The face it hangs on, the edge of its own outline that is the hinge, and
  // how far it folds. Above zero is a mountain: away from the printed side.
  on?:string,hinge?:number,turn:number
  // The town's walls are thick card. This is how far the thickness moves a
  // folded face, and it is gone when the sheet is flat.
  slip?:V3
  tab?:Tab
}
// Where a glue tab goes. The edge is in the flat coordinates of its piece.
// A line lies inside a face, everything else is an edge of the outline. The
// number stands outside the edge, or at near: a place and the way out from it.
export type Tab={n:number,piece:string,face:string,edge:[V2,V2],line?:boolean,near?:[V2,V2]}
export type Piece={id:string,name:string,faces:Face[],base:Matrix4}
export type Mark={piece:string,face:string,n:number,at:V2[],label:V2,out?:V2}
export type Net={id:BuildingId,shape:HouseShape,pieces:Piece[],marks:Mark[],roofAt:(x:number)=>number}

const quarter=Math.PI/2
export const over=.2,lap=.17
const add=(a:V2,b:V2,k=1):V2=>[a[0]+b[0]*k,a[1]+b[1]*k]
const long=(a:V2,b:V2)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const along=(a:V2,b:V2):V2=>{const l=long(a,b);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
const rect=(l:number,b:number,r:number,t:number):V2[]=>[[l,b],[r,b],[r,t],[l,t]]
const moved=(x:number,y:number,z:number)=>new Matrix4().makeTranslation(x,y,z)

class Cut{
  readonly faces:Face[]=[]
  constructor(readonly id:string,readonly name:string,readonly base:Matrix4){}
  root(id:string,outline:V2[]){this.faces.push({id,outline,turn:0});return this}
  fold(id:string,on:string,outline:V2[],hinge:number,turn:number,slip?:V3){
    this.faces.push({id,on,outline,hinge,turn,slip});return this
  }
  // A glue tab on the edge from a to b of the face it belongs to. Its ends
  // are cut back so that two tabs never meet in a corner.
  tab(on:string,[a,b]:[V2,V2],width:number,turn:number,tab:Tab,slip:V3=[0,0,-.03],ends=.8){
    const u=along(a,b),out:V2=[u[1],-u[0]],cut=Math.min(width*ends,long(a,b)*.34)
    const c=add(add(a,out,width),u,cut),d=add(add(b,out,width),u,-cut)
    this.faces.push({id:on+'-tab'+tab.n+(this.faces.some(f=>f.id===on+'-tab'+tab.n)?'b':''),on,outline:[b,a,c,d],hinge:0,turn,slip,tab})
    return this
  }
}

export const home:HouseShape={w:2.3,d:1.8,h:1.35,peak:1.25,roof:{paper:0xdc4a30,ink:0x74160f,glow:0,tag:0},door:{paper:0x2f8792,ink:0x0b3d4c,glow:0,tag:0},
  windows:[[.18,.52,.52,.56]],doorAt:-.74,doorSize:[.56,.98],chimney:[.55,-.3]}

export function net(id:BuildingId,shape:HouseShape):Net{
  const {w,d,h,peak,chimney,doorAt,doorSize=[.5,.92]}=shape
  const half=w/2,slope=Math.hypot(half,peak),lean=Math.atan2(peak,half),c=Math.cos(lean),s=Math.sin(lean)
  const marks:Mark[]=[],pieces:Cut[]=[]
  let count=0
  const next=()=>++count
  // The town's roof is a slab that lies a little above the walls.
  const lift=.05*c+.045
  const roofAt=(x:number)=>h+peak*(1-Math.abs(x)/half)+.05+.045/c

  // The house: left wall, front, right wall and back in a row, the floor
  // under the front. Each half of the roof hangs on its side wall. The paper
  // runs out under the eave, turns back on itself and climbs to the ridge.
  const a=new Cut('house','House',moved(0,0,d/2)),t=.2,strip=.16
  const from=Math.max((lap+.03)/c,(lap+.03+strip*s)/c-strip),to=slope-.08
  const gable=(x:number):V2[]=>{
    const up=(q:number,k:number):V2=>[x+k*(half-q*c),h+q*s]
    return [[x-half,0],[x+half,0],[x+half,h],up(from,1),up(to,1),[x,h+peak],up(to,-1),up(from,-1),[x-half,h]]
  }
  const right=half+d,back=right+half,eave=h+over,ridge=eave+over+slope
  // Clear of the gable next to it, which steep roofs would otherwise touch.
  const notch=Math.max(0,lap*Math.tan(lean)+.045-over)
  const slab=(l:number,r:number):V2[]=>notch?
    [[l,eave],[r,eave],[r+lap,eave+notch],[r+lap,ridge],[l-lap,ridge],[l-lap,eave+notch]]:
    [[l,eave],[r,eave],[r+lap,eave],[r+lap,ridge],[l-lap,ridge],[l-lap,eave]]
  a.root('front',gable(0))
  a.fold('left','front',rect(-right,0,-half,h),1,quarter)
  a.fold('right','front',rect(half,0,right,h),3,quarter)
  const wall=gable(back)
  a.fold('back','right',wall,wall.length-1,quarter)
  a.fold('floor','front',rect(-half,-d,half,0),2,quarter)
  for(const [side,l,r] of [['left',-right,-half],['right',half,right]] as [string,number,number][]){
    a.fold(side+'-eave',side,rect(l,h,r,eave),0,-(quarter+lean),[0,0,.04-lift])
    a.fold(side+'-roof',side+'-eave',slab(l,r),0,Math.PI,[0,.05*s,.04])
  }
  const own=(face:string,edge:[V2,V2],near?:[V2,V2]):Tab=>({n:next(),piece:'house',face,edge,line:!!near,near})
  a.tab('left',[[-right,h],[-right,0]],t,quarter,own('back',[[back+half,h],[back+half,0]]),[0,0,-.035])
  a.tab('left',[[-right,0],[-half,0]],t,quarter,own('floor',[[-half,-d],[-half,0]]),[0,0,-.02])
  a.tab('right',[[half,0],[right,0]],t,quarter,own('floor',[[half,0],[half,-d]]),[0,0,-.02])
  a.tab('back',[[right,0],[back+half,0]],t,quarter,own('floor',[[half,-d],[-half,-d]]),[0,0,-.02])
  // Under the roof, a gable end meets it in a line over the wall below.
  const meets=(l:number,q0:number,q1:number):[V2,V2]=>[[l,eave+over+q0],[l,eave+over+q1]]
  const hips=(face:string,x:number,ends:[string,number][])=>ends.forEach(([roof,l],i)=>{
    const g=gable(x),edge:[V2,V2]=i?[g[6],g[7]]:[g[3],g[4]]
    // The number goes beside the roof, level with the middle of the tab.
    const k=l===-right||l===half?-1:1
    a.tab(face,edge,strip,quarter,own(roof,i?meets(l,to,from):meets(l,from,to),[[l+k*lap,eave+over+slope*.68],[k,0]]))
  })
  hips('front',0,[['right-roof',half],['left-roof',-half]])
  hips('back',back,[['left-roof',-right],['right-roof',right]])
  a.tab('left-roof',[[-half+lap,ridge],[-right-lap,ridge]],strip,2*lean,own('right-roof',[[half-lap,ridge],[right+lap,ridge]]),[0,0,-.04])
  pieces.push(a)

  // The point of the roof that lies under x and z, in flat coordinates.
  const over1=(x:number,z:number):V2=>{
    const y=eave+over+(half-Math.abs(x))/c
    return x>0?[half+d/2-z,y]:[-half-d/2+z,y]
  }
  const roofs=(x:number)=>x>0?'right-roof':'left-roof'
  const glued=(face:string,x:number,z:number,wide:number,deep:number,n=next())=>{
    const at=[over1(x-wide,z-deep),over1(x+wide,z-deep),over1(x+wide,z+deep),over1(x-wide,z+deep)]
    marks.push({piece:'house',face,n,at,label:over1(x,z)});return n
  }

  if(chimney){
    // Four sides cut to the slope of the roof, and a lid that sits over them.
    const [x,z]=chimney,r=.17,top=h+peak*(1-Math.abs(x)/half)+.78,lo=roofAt(x+r),hi=roofAt(x-r)
    const b=new Cut('chimney','Chimney',moved(x,0,z+r))
    const side=(i:number,p:number,q:number):V2[]=>[[(2*i-1)*r,p],[(2*i+1)*r,q],[(2*i+1)*r,top],[(2*i-1)*r,top]]
    b.root('front',side(0,hi,lo))
    b.fold('right','front',side(1,lo,lo),3,quarter).fold('back','right',side(2,lo,hi),3,quarter).fold('left','back',side(3,hi,hi),3,quarter)
    const seam=next()
    b.tab('front',[[-r,top],[-r,hi]],.12,quarter,{n:seam,piece:'chimney',face:'left',edge:[[7*r,top],[7*r,hi]]})
    const foot=glued(roofs(x),x,z,r,r),drop=quarter+(x>0?lean:-lean),rise=quarter-(x>0?lean:-lean)
    const foots=(q:number):[V2,V2]=>q>0?[over1(x+r,z+r),over1(x+r,z-r)]:[over1(x-r,z-r),over1(x-r,z+r)]
    b.tab('right',[[r,lo],[3*r,lo]],.12,drop,{n:foot,piece:'house',face:roofs(x),edge:foots(1),line:true})
    b.tab('left',[[5*r,hi],[7*r,hi]],.12,rise,{n:foot,piece:'house',face:roofs(x),edge:foots(-1),line:true})
    const R=.23,lid=new Cut('cap','Chimney top',moved(x,top,z).multiply(new Matrix4().makeRotationX(-quarter)))
    const under=next()
    b.tab('front',[[r,top],[-r,top]],.12,quarter,{n:under,piece:'cap',face:'top',edge:[[r,-r],[-r,-r]],line:true,near:[[0,-.35],[0,-1]]})
    b.tab('back',[[5*r,top],[3*r,top]],.12,quarter,{n:under,piece:'cap',face:'top',edge:[[-r,r],[r,r]],line:true,near:[[0,-.35],[0,-1]]})
    tray(lid,R,.12,next,.1)
    pieces.push(b,lid)
  }

  if(id==='school'){
    // A bell tower on four thin corners, astride the ridge.
    const r=.415,post=.11,y=2.05,top=y+1.1,open=y+1
    const b=new Cut('tower','Bell tower',moved(0,0,r))
    const side=(i:number):V2[]=>{
      const x=2*i*r,at=(k:number)=>roofAt(i%2?r:k)
      return [[x-r,at(r)],[x-r+post,at(r-post)],[x-r+post,open],[x+r-post,open],[x+r-post,at(r-post)],[x+r,at(r)],[x+r,top],[x-r,top]]
    }
    b.root('front',side(0))
    b.fold('right','front',side(1),7,quarter).fold('back','right',side(2),7,quarter).fold('left','back',side(3),7,quarter)
    b.tab('front',[[-r,top],[-r,roofAt(r)]],.1,quarter,{n:next(),piece:'tower',face:'left',edge:[[7*r,top],[7*r,roofAt(r)]]})
    const foot=next(),low=roofAt(r)
    for(const [face,i,k] of [['right',1,1],['left',3,-1]] as [string,number,number][]){
      const x=2*i*r
      for(const [l,q,z0,z1] of [[x-r,x-r+post,r,r-post],[x+r-post,x+r,post-r,-r]]){
        b.tab(face,[[l,low],[q,low]],.1,quarter+lean,{n:foot,piece:'house',face:roofs(k),edge:[over1(k*r,k*z0),over1(k*r,k*z1)],line:true},[0,0,-.02],.2)
        const near=over1(k*r,k*z0),far=over1(k*(r-post),k*z1)
        marks.push({piece:'house',face:roofs(k),n:foot,at:[near,[far[0],near[1]],far,[near[0],far[1]]],label:[(near[0]+far[0])/2,(near[1]+far[1])/2]})
      }
    }
    const R=.52,lid=new Cut('lid','Tower lid',moved(0,top,0).multiply(new Matrix4().makeRotationX(-quarter)))
    const under=next()
    for(const [face,i] of [['front',0],['right',1],['back',2],['left',3]] as [string,number][]){
      const x=2*i*r,k=i*quarter,turn=([u,v]:V2):V2=>[u*Math.cos(k)-v*Math.sin(k),u*Math.sin(k)+v*Math.cos(k)]
      b.tab(face,[[x+r,top],[x-r,top]],.12,quarter,{n:under,piece:'lid',face:'top',edge:[turn([r,-r]),turn([-r,-r])],line:true,near:[[0,-.62],[0,-1]]},[0,0,-.05])
    }
    tray(lid,R,.1,next,.1)
    // The spire: four triangles round one point, a little wider than the lid.
    const q=.86*Math.SQRT1_2,rise=.97,tall=Math.hypot(rise,q),edge=Math.hypot(tall,q),tip=Math.atan2(q,tall)
    const point=(i:number):V2=>[Math.sin((2*i-1)*tip)*edge,-Math.cos((2*i-1)*tip)*edge]
    const p=new Cut('spire','Spire',moved(0,y+2.05,0).multiply(new Matrix4().makeRotationX(-Math.atan2(q,rise))))
    const bend=Math.acos((q/tall)**2),names=['front','right','back','left']
    names.forEach((f,i)=>{
      const o:V2[]=[[0,0],point(i),point(i+1)]
      if(i)p.fold(f,names[i-1],o,0,bend);else p.root(f,o)
    })
    p.tab('front',[[0,0],point(0)],.12,bend,{n:next(),piece:'spire',face:'left',edge:[[0,0],point(4)]})
    const seat=next(),fold=quarter+Math.asin(q/tall)
    names.forEach((f,i)=>{
      const k=i*quarter,turn=([u,v]:V2):V2=>[u*Math.cos(k)-v*Math.sin(k),u*Math.sin(k)+v*Math.cos(k)]
      p.tab(f,[point(i),point(i+1)],.24,fold,{n:seat,piece:'lid',face:'top',edge:[turn([-q,-q]),turn([q,-q])],line:true},[0,0,-.01],1.1)
    })
    marks.push({piece:'lid',face:'top',n:seat,at:rect(-.3,-.3,.3,.3),label:[0,0]})
    // The bell hangs as two flat bells from one strip under the lid.
    const g=new Cut('bell','Bell',moved(0,y+.98,.06)),n=next()
    const bellAt=(k:number,o:number):V2[]=>{
      const half:V2[]=[[.05,0],[.13,-.04],[.16,-.16],[.2,-.29],[.26,-.36],[.04,-.36],[.04,-.44]]
      const full=[...half.map(([X,Y]):V2=>[-X,Y]),...[...half].reverse()]
      return full.map(([X,Y]):V2=>[k*X,k*Y+o])
    }
    const one=bellAt(1,0),two=bellAt(-1,.12)
    g.root('front',one)
    g.faces.push({id:'neck',on:'front',outline:rect(-.05,0,.05,.12),hinge:0,turn:quarter,slip:[0,0,-.01],tab:{n,piece:'lid',face:'top',edge:[[-.05,-.06],[.05,-.06]],line:true,near:[[.62,0],[1,0]]}})
    g.fold('rear','neck',two,two.length-1,quarter)
    // The flag is held between the two halves of its pole.
    const pole=new Cut('pole','Flagpole',moved(0,y+1.95,0)),m=.03
    pole.root('front',rect(-m,0,m,1)).fold('rear','front',rect(m,0,3*m,1),3,Math.PI,[0,0,-.004])
    const flag=new Cut('flag','Flag',moved(.03,y+2.5,0))
    flag.root('front',[[0,0],[.75,.12],[.75,.46],[0,.4]])
    flag.tab('front',[[0,.4],[0,0]],.055,0,{n:next(),piece:'pole',face:'front',edge:[[m,.95],[m,.55]],near:[[3*m,.75],[1,0]]},[0,0,-.004],.2)
    pieces.push(b,lid,p,g,pole,flag)
  }

  if(id==='bakery'){
    // Nine stripes with a pointed edge that hangs down in front.
    const l=1.31,rise=Math.hypot(.34,.59),tilt=Math.atan2(.34,.59),y=1.18,z=1.52
    const b=new Cut('awning','Awning',moved(0,y,z).multiply(new Matrix4().makeRotationX(tilt-quarter)))
    b.root('front',rect(-l,0,l,rise))
    const drop=Math.hypot(.14,.03),tip=(.2*.14+.03*.03)/drop,edge:V2[]=[]
    for(let i=0;i<9;i++){const x=-l+(i+.5)*2*l/9;edge.push([x,-tip]);if(i<8)edge.push([x+l/9,-drop])}
    b.fold('edge','front',[[l,0],[-l,0],[-l,-drop],...edge,[l,-drop]],0,Math.atan2(.14,.03)-tilt)
    const n=next(),line:[V2,V2]=[[l,1.52],[-l,1.52]]
    b.tab('front',[[l,rise],[-l,rise]],.18,quarter+tilt,{n,piece:'house',face:'front',edge:line,line:true})
    marks.push({piece:'house',face:'front',n,at:line,label:[l-.1,1.43]})
    // The sign: two loaves back to back, on a folded arm.
    const shapeOf=(k:number,o:number):V2[]=>([[-.36,-.16],[.36,-.16],[.44,.04],[.26,.2],[-.26,.2],[-.44,.04]] as V2[]).map(([X,Y])=>[k*X,k*Y+o])
    const sign=new Cut('sign','Sign',moved(-1.62,1.72,.95)),m=.03
    sign.root('front',shapeOf(1,0)).fold('rear','front',shapeOf(-1,.4),3,Math.PI,[0,0,-.08])
    const arm=new Cut('arm','Arm for the sign',moved(-1.645,2.045,.6).multiply(new Matrix4().makeRotationY(-quarter)))
    arm.root('front',rect(-.4,-m,.4,m)).fold('rear','front',rect(-.4,m,.4,3*m),0,Math.PI,[0,0,-.04])
    arm.tab('front',[[.4,-m],[.4,m]],.2,quarter,{n:next(),piece:'sign',face:'front',edge:[[-.025,.13],[-.025,.19]],line:true,near:[[.35,.12],[.8,.6]]},[0,0,0],.05)
    const hold=next(),low=eave+.09
    marks.push({piece:'house',face:'left-roof',n:hold,at:rect(-half-.42,low-m,-half+lap,low+m),label:[-half-.5,low]},{piece:'arm',face:'rear',n:hold,at:[],label:[-.3,3*m],out:[0,1]})
    pieces.push(b,sign,arm)
  }

  const [wide,tall]=doorSize,g=new Cut('door','Door',moved(doorAt,0,d/2+.035)),n=next()
  g.root('front',rect(0,.03,wide,tall))
  g.tab('front',[[0,tall],[0,.03]],.13,Math.PI,{n,piece:'house',face:'front',edge:[[doorAt,tall],[doorAt,.03]],line:true},[0,0,-.03],.4)
  marks.push({piece:'house',face:'front',n,at:[[doorAt,tall],[doorAt,.03]],label:[doorAt+.13,tall*.5]})
  pieces.push(g)
  return {id,shape,pieces,marks,roofAt}
}

// A shallow square lid. Two of its sides carry the tabs for all four corners.
function tray(lid:Cut,R:number,deep:number,next:()=>number,tab:number){
  lid.root('top',rect(-R,-R,R,R))
  lid.fold('front','top',rect(-R,-R-deep,R,-R),2,quarter).fold('right','top',rect(R,-R,R+deep,R),3,quarter)
  lid.fold('back','top',rect(-R,R,R,R+deep),0,quarter).fold('left','top',rect(-R-deep,-R,-R,R),1,quarter)
  // The numbers stand beside the lid, level with their corners.
  const n=next(),to=(face:string,edge:[V2,V2]):Tab=>{
    const x=edge[0][0]>0?1:-1,y=edge[0][1]>0?1:-1
    return {n,piece:lid.id,face,edge,near:[[x*(R+deep),y*(R-.07)],[x,0]]}
  }
  lid.tab('front',[[R,-R-deep],[R,-R]],tab,quarter,to('right',[[R+deep,-R],[R,-R]]),[0,0,-.02],.25)
  lid.tab('front',[[-R,-R],[-R,-R-deep]],tab,quarter,to('left',[[-R,-R],[-R-deep,-R]]),[0,0,-.02],.25)
  lid.tab('back',[[R,R],[R,R+deep]],tab,quarter,to('right',[[R,R],[R+deep,R]]),[0,0,-.02],.25)
  lid.tab('back',[[-R,R+deep],[-R,R]],tab,quarter,to('left',[[-R-deep,R],[-R,R]]),[0,0,-.02],.25)
}

// Where every face of a piece is when each fold is this much closed.
export function folded(piece:{faces:Face[]},closed:(face:Face)=>number=()=>1,slip=true):Map<string,Matrix4>{
  const out=new Map<string,Matrix4>(),axis=new Vector3()
  for(const f of piece.faces){
    if(!f.on){out.set(f.id,new Matrix4());continue}
    const [a,b]=edge(f),k=closed(f)
    const m=out.get(f.on)!.clone().multiply(moved(a[0],a[1],0))
      .multiply(new Matrix4().makeRotationAxis(axis.set(b[0]-a[0],b[1]-a[1],0).normalize(),-f.turn*k)).multiply(moved(-a[0],-a[1],0))
    if(slip&&f.slip)m.multiply(moved(f.slip[0]*k,f.slip[1]*k,f.slip[2]*k))
    out.set(f.id,m)
  }
  return out
}
export const edge=(f:Face):[V2,V2]=>[f.outline[f.hinge!],f.outline[(f.hinge!+1)%f.outline.length]]

// Every number on the sheet: on the tab, where it is glued, and on the marks.
export type Label={piece:string,n:number,at:V2,out:V2,tab?:boolean}
export function labels({pieces,marks}:Net):Label[]{
  const out:Label[]=[],say=(l:Label)=>{if(!out.some(o=>o.piece===l.piece&&o.n===l.n&&long(o.at,l.at)<1e-6))out.push(l)}
  const marked=(t:Tab)=>marks.some(m=>m.n===t.n&&m.piece===t.piece)
  for(const p of pieces)for(const f of p.faces)if(f.tab){
    const {n,piece,edge:[a,b],near}=f.tab,o=f.outline,u=along(a,b)
    say({piece:p.id,n,at:[o.reduce((s,q)=>s+q[0]/o.length,0),o.reduce((s,q)=>s+q[1]/o.length,0)],out:[0,0],tab:true})
    if(near)say({piece,n,at:near[0],out:near[1]})
    // The mate runs clockwise round its own face, so outside is on its left.
    else if(!marked(f.tab))say({piece,n,at:[(a[0]+b[0])/2,(a[1]+b[1])/2],out:[-u[1],u[0]]})
  }
  for(const m of marks)say({piece:m.piece,n:m.n,at:m.label,out:m.out??[0,0]})
  return out
}
