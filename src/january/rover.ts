import {type C, type Point, type Ink, TAU, oval, spot, tint, paint} from '../overture/paint.ts'

// The illustration has a high, oblique view down the valley. Invert the
// ground plane first so wheels can roll and steer in metres, even as the
// apparent size of the rover changes in the foreground.
type V = [number,number,number]
const rise=.524, reach=Math.sqrt(1-rise*rise), focal=880
const far=focal/29, cx=548, cy=318
const radius=.268, axle=1.185
const edge='#33242a', iron='#403337', alloy='#968373'
const {sin,cos,atan2}=Math

function ground(x:number,y:number):Point {
  const d=far/(focal + reach*(y-cy)/rise)
  return [(x-cx)*d,(y-cy)*d/rise]
}

function project(x:number,y:number,z:number):Point {
  const m=focal/(far-y*reach-z*rise)
  return [cx+x*m, cy+(y*rise-z*reach)*m]
}

export function station(u:number,v:number,slope:number){
  const [x,y]=ground(u,v), [a,b]=ground(u+1,v+slope)
  return {x,y,yaw:atan2(b-y,a-x)}
}
type Station=ReturnType<typeof station>
export function wheelMark(p:Station,side:number):Point {
  return project(p.x-axle*side*sin(p.yaw),p.y+axle*side*cos(p.yaw),0)
}

// Right, forward and up in the chassis frame. Outboard steering knuckles
// and the three dark tyres on each side share a rocker and a two-wheel bogie.
export function drawRover(c:C,where:Station,distance:number,curvature:number,look:number){
  const {x:X,y:Y,yaw}=where, B=sin(yaw), A=cos(yaw)
  const size=focal/(far-Y*reach)
  const k=size/30
  const view=(x:number,y:number,z:number)=>project(X-B*x+A*y,Y+A*x+B*y,z)
  const draw=(points:Point[],fill?:Ink,width=0,stroke=edge)=>{
    c.beginPath()
    c.moveTo(...points[0])
    for(let i=1;i<points.length;i++)c.lineTo(...points[i])
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(width){c.lineWidth=width*k;c.strokeStyle=stroke;c.stroke()}
  }
  const line=(points:V[],width:number,color:string)=>draw(points.map(p=>view(...p)),undefined,width,color)
  const dot=(p:V,r:number,color:string,w=.7,stroke=edge)=>oval(c,...view(...p),r*k,r*k,color,0,w*k,stroke)
  const beam=(points:V[],d:number,color:string,glint='#fff0be')=>{
    const path=points.map(p=>view(...p))
    draw(path,undefined,d+1.9,edge)
    draw(path,undefined,d,color)
    draw(path.map(([x,y])=>[x-.15*d*k,y-.23*d*k]),undefined,Math.max(.52,d*.16),glint)
  }
  type Material=[string,string,string]
  const white:Material=['#fff8d9','#d3c1a5','#a5937f']
  const dark:Material=['#9a826b','#594641','#463436']
  const silver:Material=['#ece0c6','#bead97','#81706a']
  // Boxes are painted back to front. Face selection uses the eye's position
  // in local space, also valid for the turning camera head.
  function box(x:number,y:number,z:number,w:number,l:number,h:number,
               mat:Material=white,angle=0,stroke=.95){
    const a=cos(angle),b=sin(angle)
    const side=(A*(far*reach-Y)+B*X-x)*a - (B*(far*reach-Y)-A*X-y)*b>0?1:-1
    const front=(B*(far*reach-Y)-A*X-y)*a + (A*(far*reach-Y)+B*X-x)*b>0?1:-1
    const u=w*side*.5,v=l*front*.5
    const p=(r:number,s:number,t:number)=>view(x+r*a+s*b,y+s*a-r*b,z+t)
    const tl=p(-u,-v,h),tr=p(u,-v,h),br=p(u,v,h),bl=p(-u,v,h),base=p(u,v,0)
    draw([tr,br,base,p(u,-v,0)],mat[1],stroke)
    draw([bl,br,base,p(-u,v,0)],mat[2],stroke)
    draw([tl,tr,br,bl],mat[0],stroke)
  }
  const wheels=[-1.08,-.075,1.09]
  function terrain(i:number,side:number){
    const u=distance+wheels[i]+side*.44
    return .024*sin(u*8)+.016*sin(u*14.1)+.012*sin(u*4.1)
  }
  c.save()
  c.lineJoin='round';c.lineCap='round'
  // Cast the hull, mast, arm and wheels onto the same ground as their
  // contact patches. The flat end of the shadow moves with the camera head.
  const cast=(x:number,y:number,z:number)=>project(X-B*x+A*y+z*.69,Y+A*x+B*y+z*.68,0)
  const head:V=[.47,.64,2.04]
  const [rx,ry]=view(0,0,0)
  spot(c,rx,ry,1.87*size,.86*size,'#411d1ab8','#37152200')
  // A single nonzero fill keeps overlapping silhouettes at equal density.
  const umbra=new Path2D()
  function shadow(points:Point[]){
    const area=points.reduce((p,[x,y],j)=>{
      const [u,v]=points[(j+1)%points.length]
      return p+x*v-u*y
    },0)
    if(area<0)points.reverse()
    umbra.moveTo(...points[0])
    for(let i=1;i<points.length;i++)umbra.lineTo(...points[i])
    umbra.closePath()
  }
  function castBeam([x,y]:Point,[u,v]:Point,r:number){
    const a=atan2(v-y,u-x),dx=sin(a)*r*k,dy=cos(a)*r*k
    shadow([[x-dx,y+dy],[u-dx,v+dy],[u+dx,v-dy],[x+dx,y-dy]])
  }
  const body:V[]=[[-.8,-1.14,.67],[-.84,1.16,1.08],[-.7,1.16,1.08],[-.7,1.51,.95],
    [-.26,1.51,.95],[-.26,1.36,.95],[.53,1.36,.95],[.69,1.31,.9],[.85,1.17,1.08],
    [.85,-1.15,1.08],[.42,-1.15,1.08],[.42,-1.69,1.24],[-.39,-1.69,1.24]]
  shadow(body.map(p=>cast(...p)))
  const [mx,my]=cast(...head)
  castBeam(cast(.47,.64,.75),[mx,my],2.9)
  shadow([[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,y])=>
    cast(.47+x*.42*cos(look)+y*.21*sin(look),.64+y*.21*cos(look)-x*.42*sin(look),2.09)))
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const x=side*axle,y=wheels[i]
    const [sx,sy]=cast(x,y,.26)
    umbra.moveTo(sx+cos(.39)*.408*size,sy+sin(.39)*.408*size)
    umbra.ellipse(sx,sy,.408*size,.19*size,.39,0,TAU)
    castBeam(cast(x,y,.25),cast(.6*side,y,.69),1.85)
  }
  paint(c,umbra,tint(c,rx,ry,mx,my,'#43151bc9','#47202497','#55273078'))
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const [x,y]=view(axle*side,wheels[i],0)
    spot(c,x,y,.535*size,.19*size,'#301518e6','#411e2200')
  }

  function tyre(side:number,i:number){
    const x=side*axle,y=wheels[i],z=radius+terrain(i,side)
    const steer=Math.atan2(curvature*y,1-curvature*x)
    const a=cos(steer),b=sin(steer)
    // The rolling phase is integrated along each axle's parallel curve.
    const turn=(distance-x*yaw)/radius+.47*i
    const rim=(angle:number,r:number,w:number):Point=>{
      const u=r*sin(angle)
      return view(x+a*w+b*u,y+a*u-b*w,z+r*cos(angle))
    }
    const face=(w:number,r:number)=>Array.from({length:24},(_,j)=>rim(TAU*j/24,r,w))
    const outer=.166
    // A darker rear circle remains visible where the tread exits the light.
    draw(face(-outer,radius),'#1e1c21',1.2)
    const top=view(x,y,z+radius),base=view(x,y,z-radius)
    const band=tint(c,...top,...base,'#aa8d71','#665453','#4c393a','#2a2228','#1f1b22')
    const eyeF=(B*(far*reach-Y)-A*X-y)*a + (A*(far*reach-Y)+B*X-x)*b
    const middle=atan2(eyeF,far*rise-z)
    const arc=(w:number)=>Array.from({length:15},(_,j)=>rim(middle+Math.PI*(j/14-.5),radius,w))
    draw([...arc(-outer),...arc(outer).reverse()],band,1.05)
    // Paired cleats resolve as one painted stroke at this scale.
    for(let j=0;j<24;j++){
      const ang=TAU*j/24+turn,glow=cos(ang-middle)
      if(glow<0)continue
      const tread=[rim(ang,radius+.012,-outer),rim(ang-.08,radius+.016,0),rim(ang,radius+.012,outer)]
      draw(tread,undefined,1.3,edge)
      draw(tread.map(([u,v])=>[u-.4*k,v-.25*k]),undefined,.56,cos(ang)>.3?'#efd0a1':'#917461')
    }
    draw(face(outer,radius),'#695446',1.22)
    draw(face(.17,.215),'#28242b',.7)
    for(let j=0;j<6;j++){
      const u=turn+TAU*j/6
      draw([rim(u,.072,.182),rim(u+.22,.141,.182),rim(u,.212,.182)],undefined,1.09,'#988271')
    }
    draw(face(.19,.09),'#d3bda3',.85)
    draw(face(.20,.043),'#3c3635')
  }
  function runningGear(side:number){
    for(let i=0;i<3;i++)tyre(side,i)
    const armX=.98*side
    const bogie:V=[armX,-.53,.52+(terrain(0,side)+terrain(1,side))/2]
    const hinge:V=[armX,.08,.81+terrain(1,side)*.6]
    beam([[.65*side,.08,.81],hinge],4.4,alloy)
    beam([bogie,hinge,[armX,.6,.79],[armX,1.09,.61+terrain(2,side)]],3.25,'#685e56')
    beam([[armX,-1.08,.62+terrain(0,side)],bogie,[armX,-.075,.44+terrain(1,side)]],2.92,'#968470')
    for(const p of [hinge,bogie]){dot(p,3.25,'#a38b74',1.1);dot(p,1.2,iron,.48)}
    for(let i=0;i<3;i++){
      const x=armX,y=wheels[i],d=terrain(i,side)
      const joint:V=[x,y,(i===1?.45:.614)+d]
      beam([[axle*side,y,radius+d],[x,y,radius+d],joint],2.9,iron)
      if(i!==1){
        box(x,y,.5+d,.19,.21,.19,dark,0,.94)
        dot([x,y,.69+d],1.9,'#d7b38c')
      }
    }
  }

  runningGear(-1)
  const bounce=(terrain(0,1)+terrain(2,1)+terrain(1,-1)+terrain(0,-1))*.25
  const pitch=(terrain(2,1)-terrain(0,1))*.36
  const front=.94+bounce+pitch
  // Radiator fins and gold insulation around the aft power supply.
  box(0,-1.19,.74+bounce,.88,.66,.43,silver)
  box(0,-1.44,.84+bounce,.57,.68,.45,dark)
  for(let i=-2;i<=2;i++){
    const u=i*.138
    beam([[u,-1.03,1.26+bounce],[u,-1.67,1.53+bounce]],1.55,'#f9e8c5')
  }
  box(.04,-1.18,1.155+bounce,.88,.18,.18,['#fee5a2','#c58735','#ab5c24'])
  box(0,.02,.57+bounce,1.53,2.21,.41,silver)
  box(0,.02,.926+bounce,1.68,2.26,.162)
  for(let i=0;i<4;i++){
    const y=-.845+i*.525
    box(.774,y,.648+bounce,.094,.472,.27,i===0?dark:white,0,.63)
    line([[.829,y-.15,.86+bounce],[.829,y+.046,.86+bounce]],.8,alloy)
    for(const dy of [-.17,.17])dot([.829,y+dy,.73+bounce],.58,iron,0)
  }
  line([[.83,-1.02,.99+bounce],[.83,1.08,.99+bounce]],1.14,'#fbefd0')
  // Deck ports, UHF antenna, instrument housings and cabling.
  const deck=1.092+bounce
  for(const v of [-.34,.42,.97]){
    line([[-.77,v,deck],[.035,v,deck],[.16,v-.12,deck],[.79,v-.12,deck]],.54,'#ab815c')
  }
  for(const u of [-.737,.737]){
    line([[u,-1.05,deck],[u,1.05,deck]],.62,'#bf996e')
    for(let i=0;i<6;i++)dot([u,-1+i*.4,deck],.59,'#534337',0)
  }
  line([[.25,-1.06,deck],[.14,-.91,deck],[.14,.09,deck],[.24,.23,deck],[.24,1.07,deck]],.57,'#ab815c')
  // Foreshortened shadows of the two antennae and the mast on the deck.
  draw([[.43,.61],[.48,.59],[.8,.76],[.8,.84]].map(([u,v])=>view(u,v,deck)),'#77533a6e')
  for(const u of [-.62,.52]){
    line([[u,-.87,deck],[u+.12,-.68,deck]],2.1,'#77533a65')
  }
  for(const [x,y,r] of [[-.49,.31,6],[-.03,.16,3.2],[.45,-.51,4.1]]){
    const [px,py]=view(x,y,1.09+bounce)
    oval(c,px,py,k*r,k*r*.55,'#8a7c66',0,k,iron)
    oval(c,px-.4*k,py-.42*k,k*r*.72,k*r*.32,'#fff3d5')
  }
  box(-.45,-.66,1.083+bounce,.37,.4,.2,white,.07,.79)
  box(.04,-.62,1.085+bounce,.2,.4,.1,silver)
  // The hexagonal high-gain antenna is canted upward in its cradle.
  beam([[-.59,-.64,deck],[-.5,-.64,deck+.27],[-.32,-.64,deck]],2.25,alloy)
  const plate=(r:number,z:number)=>Array.from({length:6},(_,i)=>{
    const a=i*TAU/6
    return view(-.46+r*cos(a),-.62+r*sin(a)*.84,deck+z-r*sin(a)*.54)
  })
  draw(plate(.32,.334),'#867762',.79)
  draw(plate(.32,.389),'#fff5d4',.97)
  draw(plate(.247,.396),'#d6c195',.62,'#806744')
  draw(plate(.169,.397),'#f8e7c5')
  beam([[-.65,-.88,1.097+bounce],[-.65,-.88,1.57+bounce]],2.05,iron)
  beam([[-.65,-.88,1.27+bounce],[-.65,-.88,1.59+bounce]],4.6,silver[1])
  beam([[.516,-.855,1.096+bounce],[.516,-.855,1.41+bounce]],2.15,white[0])
  box(.516,-.855,deck,.15,.17,.067,silver,0,.69)
  line([[.516,-.855,1.41+bounce],[.516,-.855,1.72+bounce]],.98,iron)
  line([[.08,-.52,1.17+bounce],[.16,-.29,1.158+bounce],[.37,-.29,1.158+bounce],[.42,.55,1.18+bounce]],1.23,'#b87938')
  box(-.6,-.157,deck,.242,.37,.122,silver,0,.77)
  box(-.25,-.19,deck,.357,.33,.078,white,0,.72)
  for(let j=0;j<4;j++){
    const v=-.278+.064*j
    line([[-.34,v,deck+.086],[-.177,v,deck+.086]],.69,'#924b27')
  }
  box(-.37,.84,1.086+bounce,.59,.19,.087,silver,.11)
  box(.06,.87,deck,.219,.29,.11,dark,0,.68)
  for(const u of [-.54,-.29,.09])dot([u,.915,deck+.12],.93,'#3d302f',.5,'#ddc7ac')
  line([[-.14,.41,deck+.02],[-.14,.59,deck+.03],[.071,.59,deck+.03],[.09,.79,deck+.08]],1.32,'#645043')
  // The folded robotic arm spans the front of the vehicle.
  box(0,1.166,front-.25,1.21,.17,.24,dark)
  beam([[-.73,1.17,front-.12],[-.57,1.43,front+.12],[.53,1.38,front+.07]],4.8,white[1])
  beam([[.53,1.38,front+.07],[.66,1.34,front-.07],[-.19,1.39,front-.2]],3.8,alloy)
  line([[-.38,1.47,front-.1],[-.18,1.44,front-.09],[.48,1.43,front+.021]],1.49,iron)
  dot([.53,1.38,front+.07],3.2,'#c1ab8e')
  dot([.53,1.38,front+.07],1.64,'#54443b',.54)
  box(-.50,1.29,front-.20,.46,.4,.34,silver,-.16)
  box(-.52,1.294,front+.14,.26,.31,.116,dark,-.16,.7)
  for(let j=0;j<3;j++)dot([-.67+j*.153,1.464,front-.09],1.44,iron)
  dot([-.49,1.493,front+.046],2.4,iron,.73)
  dot([-.49,1.514,front+.072],.83,'#deb67c',0)
  for(const side of [-1,1]){
    box(side*.71,1.13,front+.014,.23,.15,.174,dark,0,.71)
    dot([side*.71,1.215,front+.103],1.39,'#231a25',.46,'#c0a387')
  }

  runningGear(1)
  // Mastcam-Z pair and SuperCam lens pivot together about the top bearing.
  const [hx,hy]=head, hz=head[2]+bounce+pitch*.6
  box(hx,hy,1.06+bounce,.35,.35,.19,silver)
  beam([[hx,hy,1.15+bounce],[hx,hy,hz]],4.3,'#c7b696')
  beam([[hx,hy,1.44+bounce],[hx,hy,1.60+bounce]],5.6,dark[0])
  line([[hx+.1,hy,1.12+bounce],[hx+.1,hy,1.58+bounce],[hx+.04,hy,hz-.12]],1.21,iron)
  const a=cos(look),b=sin(look)
  const local=(x:number,y:number,z:number):V=>[hx+a*x+b*y,hy+a*y-b*x,hz+z]
  box(hx,hy,hz-.2,.78,.29,.174,white,look)
  box(hx,hy,hz-.038,.53,.357,.241,white,look)
  for(const x of [-.299,.299,0]){
    const z=x===0?.075:-.117
    beam([local(x,.16,z),local(x,.24,z)],3.15,iron)
    dot(local(x,.247,z),x?2.4:2.8,'#25212a',.74,'#15121b')
    dot(local(x-.021,.258,z+.024),.79,'#a9dbda',0)
  }
  box(...local(.313,-.022,-.038),.095,.135,.134,dark,look,.83)
  c.restore()
}
