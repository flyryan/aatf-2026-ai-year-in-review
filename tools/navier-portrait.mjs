// Head loft and hand-registered texture coordinates. Run with --bake to
// update the film, or without it to check ten angles on a contact sheet.
import {model,texture,bake,bell,color,lerp,blend,sat} from './navier-mesh.mjs'
import {portraitSheet} from '../src/september/pose.ts'

const {loft,shapes}=model()
const heroAt=await texture('public/september/witness.webp',820)
const sample=await texture('art/september/september-portrait.webp',460,'height')
const deg=Math.PI/180
const high=13*deg,rearAngle=106
const endSin=Math.sin(deg*rearAngle),endCos=Math.cos(deg*rearAngle)
const dx=.57*Math.cos(32*deg),dy=.57*Math.sin(32*deg)
// The final painting and the front sheet share a coordinate system.
// u is the projection on the horizontal axis of the final camera.
function profile(u,y){
  const px=392+dx*u-dy*(y-230),py=248+dy*u+dx*(y-230)
  if(px<235||px>536||py<112||py>339||py>326&&px>459)return null
  return heroAt(px,py)
}

// Sections are indexed by height on the profile so the little concavity
// under the muzzle survives in silhouette. Front and side measurements
// determine each point's depth. This mesh is fixed for the whole turn.
loft('Fur',[
 // height, width, silhouette, temple, back, lip width calibration
 [74,.2,-5,-4,-3,100],[82,34,-27,-17,23,100],[110,74,-71,-18,76,100],
 [139,112,-102,-14,112,100],[165,130,-123,-9,130,100],
 [180,137,-133,-7,141,100],[207,143,-142,-3,147,100],
 [235,148,-143,-2,149,100],[266,155,-146,2,149,100],
 [274,159,-151,4,148,100],[280,164,-164,5,148,100],
 [288,170,-176,6,146,100],[305,177,-180,8,144,96],
 [323,178,-183,8,141,89],[335,178,-182,9,124,82],
 [343,176,-178,10,108,75],[350,174,-172,10,96,65],
 [355,172,-167,10,88,53],[360,169,-159,9,81,54],
 [363,166,-150,8,76,53],[365,164,-131,7,72,52],
 [367,162,-119,6,70,51],[370,158,-112,4,66,50],
 [375,151,-111,0,59,47],[381,143,-110,-7,48,42],
 [387,132,-111,-13,39,34],[392,120,-113,-21,31,25],
 [398,102,-114,-32,23,17],[403,87,-111,-37,14,14],
 [411,46,-101,-57,-2,14],[414,23,-85,-66,-37,14],
 [414.5,.2,-71,-70,-69,14]
],230,256,([v,r,left,right,back,lip],s,c)=>{
  const x=r*s,a=Math.abs(x),q=Math.abs(s)
  const fore=left+(right-left)*(1-c)
  let u=right-(back-right)*c
  if(c>0){
    const socket=lerp(left,Math.max(left,-143),blend(1,37,a))+.223*a+.0038*a*a
    const slope=blend(145,197,v)*blend(324,307,v)
    const flatter=Math.max(-143,left)+2.8+.288*a+.00239*a*a
    const ridge=lerp(socket,flatter,slope*blend(2,37,a))
    const orbital=lerp(ridge,fore,blend(.64,.981,q))
    // Each half of the smile recedes into the side of a round muzzle.
    const t=Math.min(1,a/lip),g=t*t*(1.37-.37*t)
    const corner=lerp(-95,-106,blend(379,397,v))
    const lobe=blend(310,350,v)*blend(380,365,v)
    const m=blend(345,360,v)
    const cheek=Math.min(31,.57*lip)
    const outward=Math.max(0,(a-cheek)/(lip-cheek))
    const tip=left+(13+21*m)*blend(cheek,0,a)
    let jaw=lerp(lerp(left,corner,g),lerp(tip,corner,Math.pow(outward,1.51)),lobe)
    if(a>lip)jaw=lerp(corner,right,Math.pow((a-lip)/(r-lip),.96))
    u=lerp(fore,orbital,blend(136,180,v)*blend(318,296,v))
    u=lerp(u,jaw,blend(293,322,v)*blend(407,393,v))
  }
  const z=(a*endCos-u)/endSin-30*blend(81,157,-x)*blend(211,276,v)*blend(369,326,v)*blend(-.24,.24,c)
  const rounded=.00119*Math.max(0,52-a)**2*blend(400,414,v)
  const y=230+(v-230-Math.sin(high)*(a*endSin+z*endCos))/Math.cos(high)-rounded
  return [x,y,z]
})
loft('Nose',[
 [302,.6,174,175],[306,21,171,193],[312,31,166,198],[320,36,165,201],
 [329,32,167,198],[338,24,171,194],[345,11,177,189],[347,.6,184,185]
],68,46,([y,r,b,f],s,c)=>[s*r*1.057,y,(b+f)*.5+c*(f-b)*.5])
for(const side of [1,-1]){
  loft('Ear',[
    [92,.5,135,1],[98,22,135,13],[111,35,135,21],[133,41,132,25],
    [157,40,128,26],[180,33,124,17],[198,17,125,10],[200,1,123,1]
  ],82,52,([y,r,x,h],s,c)=>side<0
    ?[-x-r*s,143+(y-143)*.91,-86-r*s*.54+h*c*1.19]
    :[x+r*s,y,-50-1.19*r*s+h*c*1.5+(y-142)*.275])
}
function locks(rows,side=1,stock='Locks'){
  loft(stock,rows,42,40,([t,x,y,z,r,h,theta],s,c)=>{
    const a=theta*deg
    const w=x+r*s
    return [side*w,y+h*c*Math.cos(a),z+h*c*Math.sin(a)-(side<0?49*blend(94,167,w)*blend(-77,-25,z):0)]
  })
}

// A lock grows from a rounded pad at the crown to a fine point. Its
// cross-section is elliptical in the plane normal to the sweep.
function tuft(slices,kind='Locks'){
  loft(kind,slices,64,44,([t,x0,u0,v0,w,h,a],s,c)=>{
    const x=x0+w*s
    const u=u0+h*c*Math.sin(deg*a)
    const v=v0+h*c*Math.cos(deg*a)
    const z=(endCos*x-u)/endSin
    const y=230+(v-230-Math.sin(high)*(endSin*x+endCos*z))/Math.cos(high)
    return [x,y,z]
  })
}
// Sweep the crown back behind the ears, with a pair of raised points.
tuft([[0,2,92,123,5,1,0],[1,0,44,103,58,26,-27],[2,0,-6,91,68,32,0],[3,-2,-53,96,66,32,8],[4,-28,-89,124,33,22,33],[5,-31,-108,151,.5,.3,52]])
tuft([[0,5,65,103,12,3,-42],[1,12,29,86,38,21,-34],[2,10,-5,62,29,15,-28],[3,10,-31,49,14,7,-18],[4,27,-49,34,.4,.3,-12]])
tuft([[0,28,82,131,6,2,-48],[1,29,69,99,25,15,-38],[2,21,55,75,14,10,-36],[3,-5,49,48,.5,.1,-52]])
// Three tips define the silhouette from the gallery. Their depth keeps
// the fringe above the brow in the much lower, head-on view from the pool.
tuft([[0,9,52,106,6,1,-9],[1,5,4,91,45,22,0],[2,1,-60,73,35,15,2],[3,-13,-101,76,18,10,17],[4,-26,-145,94,.2,.2,28]])
tuft([[0,7,31,112,8,1,-21],[1,16,-23,102,47,22,-12],[2,12,-83,99,39,17,15],[3,-14,-121,115,19,12,33],[4,-17,-157,145,.32,.24,57]])
tuft([[0,21,26,108,7,2,-14],[1,20,-31,118,41,26,0],[2,6,-95,125,24,21,21],[3,-8,-132,144,14,11,34],[4,-7,-164,170,.35,.21,45]])
tuft([[0,44,10,127,12,2,-18],[1,23,-25,120,41,27,-13],[2,38,-79,116,29,20,8],[3,34,-115,129,18,13,22],[4,30,-141,153,.51,.15,45]])
tuft([[0,40,32,119,4,2,-25],[1,46,7,110,38,28,-18],[2,53,-46,111,44,28,-12],[3,56,-84,123,24,14,12],[4,51,-118,161,.37,.3,34]])
tuft([[0,21,28,158,10,2,-36],[1,47,21,116,46,31,-22],[2,58,-15,114,40,26,10],[3,64,-54,132,24,12,20],[4,70,-77,155,.5,.2,28]])
// The short strands over his temples splay sideways.
tuft([[0,43,65,132,6,3,8],[1,64,56,132,19,24,-27],[2,58,15,116,20,25,-20],[3,68,-26,132,16,14,-6],[4,96,-51,150,.4,.2,31]])
tuft([[0,37,64,127,5,1,-21],[1,12,33,86,15,24,-20],[2,-22,2,73,29,17,-13],[3,-67,-11,80,19,11,11],[4,-89,-21,97,.4,.3,32]])
tuft([[0,23,43,116,4,1,0],[1,7,26,88,25,14,5],[2,-21,-6,69,33,14,-3],[3,-62,-28,56,20,12,12],[4,-80,-48,51,.5,.2,32]])
tuft([[0,30,60,105,5,2,-24],[1,4,-9,85,33,26,-16],[2,-27,-47,91,37,28,-22],[3,-52,-99,113,12,19,-41],[4,-49,-119,140,.21,.3,-57]])
tuft([[0,3,-16,104,5,3,18],[1,26,-66,115,27,15,33],[2,19,-109,119,21,14,36],[3,17,-137,136,.23,.4,43]])
// Darker locks break up the back edge of the stripe.
tuft([[0,-56,106,180,11,1,0],[1,-25,149,182,42,23,-25],[2,-19,166,209,24,12,-27],[3,-28,195,236,.5,.3,20]],'Cowl')
tuft([[0,-44,129,204,10,2,-8],[1,-29,150,222,44,26,-23],[2,-8,169,250,28,16,-10],[3,-22,182,278,.47,.25,14]],'Cowl')
tuft([[0,-60,112,245,9,4,22],[1,-40,135,252,36,19,2],[2,-29,146,279,39,20,13],[3,-26,127,319,27,11,16],[4,-36,109,337,.4,.5,43]],'Cowl')
tuft([[0,13,33,98,4,2,0],[1,4,-14,87,34,17,-10],[2,-32,-26,68,34,12,-6],[3,-69,-48,65,20,9,25],[4,-92,-56,68,.2,.2,0]])
tuft([[0,44,-65,343,23,4,20],[1,25,-58,382,31,19,0],[2,9,-40,404,24,11,0],[3,-1,-24,410,.5,.4,30]],'Nape')
// Small tapered wisps grow out of the cheekbone and turn towards the ear.
for(const side of [-1,1]){
  locks([[0,123,278,34,8,5,4],[1,145,268,36,21,17,12],[2,158,260,-11,25,6,23],[3,190,254,-45,.28,.3,0]],side,'Cheek')
  locks([[0,122,292,46,21,11,2],[1,141,281,12,42,18,2],[2,169,279,-18,18,11,1],[3,191,302,-65,.23,.27,1]],side,'Cheek')
  locks([[0,92,300,51,15,8,4],[1,124,302,37,53,31,4],[2,152,306,-24,27,21,16],[3,173,341,-64,.4,.3,0]],side,'Cheek')
}

function sideHeight(x,y,z){
  return 230+Math.cos(high)*(y-230)+Math.sin(high)*(endSin*x+endCos*z)
}
function behind(x,z){return x*endCos-endSin*z}
function gaze(u,v,yaw,c){
  if(!c||v<225||u> -86||v>295)return c
  const slope=(v-258)/31
  const outside=-125+7.7*slope*slope
  const upper=225+Math.max(0,u+118)**1.48*.23
  const lower=294-.39*(u+116)
  if(v<=upper||v>=lower||u<outside||u>-94)return c
  const ivory=color([138,132,126],[255,249,232],blend(224,251,v))
  const focus=blend(34,96,yaw)
  const x=lerp(-109.1,-111.98,focus),y=lerp(278,267.9,focus)
  const s=(u-x-lerp(.114,.012,focus)*(v-y))/lerp(11.85,11.66,focus),t=(v-y)/lerp(26,29,focus)
  const r=s*s+t*t
  if(r>1)return ivory
  if((s-.17)**2+((t+.50)*1.62)**2<.091)return [255,253,248]
  if((s-.36)**2+((t+.045)*2.36)**2<.009)return [255,244,213]
  if(r>.77)return [24,16,15]
  if((s+.03)**2/.38+(t+.091)**2/.58>1)return color([34,20,19],[141,70,38],blend(-.2,.91,t))
  return [16,13,17]
}
function lit(group,x,y,z,yaw){
  const a=Math.abs(x)
  const u=behind(a,z)
  const v=sideHeight(a,y,z)
  const side=profile(u,v)
  if(group==='Cowl')return [34,32,40]
  if(group==='Nape')return side||[54,46,42]
  if(group==='Locks'){
    const U=behind(x,z), V=sideHeight(x,y,z)
    const paint=profile(U,V)
    const gold=blend(-103,104,z)
    const fur=color([154,146,154],[254,242,214],.15+gold*.85)
    const hue=paint?color(fur,paint,blend(183,215,paint[0])):fur
    const front=sample(230-x,Math.max(42,y-13),hue)
    return color(hue,front,.74*blend(147,211,front[0])*blend(-11,139,z))
  }
  if(group==='Fur'){
    const temple=blend(19,-4,z)*blend(251,157,v)*blend(62,97,a)*blend(74,39,yaw)
    let skin=side?color(side,[46,40,43],temple):null
    if(z<0&&v<226&&a>106&&skin)skin=color(skin,[51,43,42],blend(207,164,v)*blend(39,-12,z)*blend(88,48,yaw))
    if(u< -50&&u> -127&&v>190&&v<299&&a>27)skin=gaze(u,v,yaw,skin)
    if(u> -83&&u< -64&&v>345&&v<375&&a<115&&z>15)skin=profile(-61,v)
    if(v<215&&v>103&&z>22){
      const charcoal=color([58,49,48],[43,39,39],blend(55,110,a))
      const arch=7.1*bell((a-79)/29,(v-180)/23)*(1-blend(9,81,yaw))
      const fur=(a<32?[55,47,42]:profile(u,v+arch))||charcoal
      if(v<160||a>32)return color(charcoal,fur,blend(147,175,v))
    }
    if(z>0&&a<36&&v<308){
      const x0=230+x*.79,y0=Math.min(289,Math.max(197,y-9))
      const front=color([55,47,43],sample(x0,y0,[47,38,37]),blend(179,221,v))
      const f=blend(12,34,a)
      if(v<270)return color(front,skin||front,f*blend(156,184,v))
      const lower=color(front,[252,244,221],blend(283,303,v))
      return color(lower,skin||lower,f)
    }
    if(u< -135&&v>315&&v<366&&a<56&&a>8)skin=profile(Math.max(-151,u+7),Math.min(v-7,354))||[243,229,208]
    if(z>0&&v>=294&&v<368&&u< -127&&a>55){
      const warm=profile(Math.max(-149,u+14),Math.min(v-5,353))||[248,232,203]
      if(u< -162||!skin||skin[0]<91)return warm
      skin=color(skin,warm,blend(-134,-179,u)*blend(86,0,a))
    }
    if(v>397&&u< -23)return profile(Math.max(-89,u),Math.min(402,v-1))||[209,190,168]
    if(z>0&&v>299&&u< -78&&a<80){
      const center=sample(230+x,Math.min(395,y-7),[204,187,163])
      const muzzle=y<347?color([250,238,212],[253,244,225],blend(32,62,a)):center
      const amount=blend(43,11,a)*blend(300,317,v)*blend(401,394,y)
      const next=skin||profile(Math.max(-141,u+16),v-5)||muzzle
      return color(next,muzzle,amount)
    }
    if(v>395&&u< -68)skin=profile(Math.max(-84,u),Math.min(v,405))||[176,157,140]
    if(skin)return skin
    return v>301&&z>30?[221,205,181]:[43,39,43]
  }
  if(group==='Ear'){
    const inside=side||[36,30,34]
    if(x<0){
      const m=sample(364+(a-132)*.88,139+(y-139)*1.05,[34,28,33])
      return color([36,30,34],m,blend(-88,-66,z+(a-132)*.54))
    }
    const face=sample(363+(a-132)*.87,142+(y-142)*.94,[37,32,40])
    return color(color([40,34,39],face,blend(-58,-23,z+1.1*(a-132))),inside,blend(9,61,yaw)*blend(-70,-25,z+1.18*(a-132)))
  }
  if(group==='Nose'){
    const highlight=sample(230+x*.902,313+(y-324)*.82,[39,24,15])
    const face=color(highlight,[27,17,13],blend(180,166,z))
    const glow=.68*bell((u+182)/8.2,(v-300)/4.83)*blend(0,25,x)
    return color(face,[252,220,163],glow)
  }
  if(group==='Cheek'){
    const colorAtRoot=profile(Math.max(-65,u),v)||[44,39,46]
    return color(colorAtRoot,[170,163,162],.19*blend(21,-83,z)*(1-blend(32,67,yaw)))
  }
  throw new Error('Missing head material '+group)
}
function paint(group,x,y,z,yaw,s,c){
  const u=behind(x,z),v=sideHeight(x,y,z)
  let base=lit(group,x,y,z,yaw)
  if((group==='Fur'||group==='Cheek')&&Math.abs(x)>71&&y>241&&yaw<86){
    const paint=sample(230-x,Math.min(393,y),base)
    const amount=blend(70,104,Math.abs(x))*blend(242,275,y)*blend(32,0,yaw)*blend(-40,27,z)
    base=color(base,paint,amount*blend(111,168,paint[0]))
  }
  if(group==='Locks'){
    const shadow=blend(.18,.93,c)*.41+blend(.75,1,Math.abs(s))*.22
    base=color(base,[102,90,80],shadow*blend(103,69,yaw))
    const cream=sample(230-x,Math.max(y+7,44),base)
    base=color(base,cream,blend(105,194,cream[0])*blend(50,7,yaw)*blend(-51,112,z)*.58)
  }
  if(yaw<71)return base
  // Keep one iris and one eyelid on the same surface throughout the shot.
  if(u> -131&&u< -82&&v>214&&v<302)return base
  const profileColor=profile(u,v)
  if(!profileColor)return base
  if(group==='Locks'&&profileColor[0]<84&&base[0]>166)return base
  const ink=blend(73,105,yaw)
  return color(base,profileColor,ink)
}

function project(yaw){
  const sy=Math.sin(yaw*deg),cy=Math.cos(yaw*deg)
  const alpha=high*blend(10,rearAngle,yaw)
  const cp=Math.cos(alpha),sp=Math.sin(alpha)
  return ([x,y,z])=>{
    const h=y-230,d=z*cy+x*sy
    return [x*cy-z*sy,cp*h+sp*d,d*cp-h*sp]
  }
}

function outline(name,gap,edge,below,yaw){
  if(name==='Locks'&&below==='Fur'&&yaw<90)return [53,43,38]
  if(name==='Locks'&&gap>42&&gap<330)return color([159,140,113],[213,198,177],blend(46,86,yaw))
  if(gap>348||name==='Nose'&&(gap>81||edge))return [26,20,20]
}

await bake({name:'portrait',sheet:portraitSheet,shapes,project,paint,outline,maximum:rearAngle,quality:87})
