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
 [323,177,-183,8,141,89],[335,174,-182,9,124,82],
 [343,169,-178,10,108,75],[350,164,-172,10,96,65],
 [355,159,-167,10,88,53],[360,151,-159,9,81,54],
 [363,146,-150,8,76,53],[365,143,-131,7,72,52],
 [367,139,-119,6,70,51],[370,135,-112,4,66,50],
 [375,128,-111,0,59,47],[381,118,-110,-7,48,42],
 [387,112,-111,-13,39,34],[392,105,-113,-21,31,25],
 [398,97,-114,-32,23,17],[403,87,-111,-37,14,14],
 [411,64,-101,-57,-2,14],[414,34,-85,-66,-37,14],
 [414.5,.2,-71,-70,-69,14]
],230,256,([v,r,left,right,back,lip],s,c)=>{
  const x=r*s,a=Math.abs(x),q=Math.abs(s)
  const fore=left+(right-left)*(1-c)
  let u=right-(back-right)*c
  if(c>0){
    const socket=lerp(left,Math.max(left,-143),blend(1,37,a))+.223*a+.0038*a*a
    const orbital=lerp(socket,fore,blend(.73,1,q))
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
  const z=(a*endCos-u)/endSin
  const y=230+(v-230-Math.sin(high)*(a*endSin+z*endCos))/Math.cos(high)
  return [x,y,z]
})
loft('Nose',[
 [302,.6,174,175],[306,21,171,193],[312,31,166,198],[320,36,165,201],
 [329,32,167,198],[338,24,171,194],[345,11,177,189],[347,.6,184,185]
],68,46,([y,r,b,f],s,c)=>[s*r,y,(b+f)*.5+c*(f-b)*.5])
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
    return [side*(x+r*s),y+h*c*Math.cos(a),z+h*c*Math.sin(a)]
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
// Three points fan left above the brow.
tuft([[0,13,47,113,4,1,-10],[1,1,-4,97,59,21,-14],[2,-11,-58,80,65,21,-9],[3,-47,-102,76,38,14,12],[4,-103,-145,94,.3,.4,28]])
tuft([[0,9,53,143,4,1,-21],[1,13,-11,110,69,29,-12],[2,0,-74,105,69,26,7],[3,-26,-129,119,37,14,31],[4,-61,-160,146,.5,.25,57]])
tuft([[0,48,13,129,8,2,0],[1,5,-46,120,55,20,0],[2,15,-98,127,51,21,17],[3,4,-130,137,29,16,29],[4,-14,-164,170,.48,.23,47]])
tuft([[0,44,5,116,12,2,0],[1,26,-22,120,38,23,0],[2,39,-71,115,45,21,16],[3,37,-116,132,32,18,24],[4,22,-141,153,.51,.15,45]])

tuft([[0,40,32,119,4,2,-25],[1,46,7,110,38,28,-18],[2,53,-46,111,47,28,-12],[3,60,-84,134,33,15,12],[4,46,-118,163,.37,.3,34]])
tuft([[0,21,28,158,10,2,-36],[1,47,21,116,46,31,-22],[2,58,-15,114,40,26,10],[3,64,-54,132,24,12,20],[4,70,-77,155,.5,.2,28]])
// Darker locks break up the back edge of the stripe.
tuft([[0,-56,106,180,11,1,0],[1,-25,149,182,42,23,-25],[2,-19,166,209,24,12,-27],[3,-28,195,236,.5,.3,20]],'Cowl')
tuft([[0,-44,129,204,10,2,-8],[1,-29,150,222,44,26,-23],[2,-8,169,250,28,16,-10],[3,-22,182,278,.47,.25,14]],'Cowl')
tuft([[0,-60,112,245,9,4,22],[1,-40,135,252,36,19,2],[2,-29,146,279,39,20,13],[3,-26,127,319,27,11,16],[4,-36,109,337,.4,.5,43]],'Cowl')
tuft([[0,13,33,98,4,2,0],[1,4,-14,87,34,17,-10],[2,-32,-26,68,34,12,-6],[3,-69,-48,65,20,9,25],[4,-92,-56,68,.2,.2,0]])
tuft([[0,44,-65,343,23,4,20],[1,25,-58,382,31,19,0],[2,9,-40,404,24,11,0],[3,-1,-24,410,.5,.4,30]],'Nape')
// Small tapered wisps grow out of the cheekbone and turn towards the ear.
for(const side of [-1,1]){
  locks([[0,118,287,32,11,1,9],[1,141,268,27,22,16,1],[2,155,257,-26,24,14,5],[3,187,262,-54,.45,.23,0]],side,'Cheek')
  locks([[0,123,292,45,22,4,2],[1,126,288,31,48,34,1],[2,151,274,-39,31,24,1],[3,188,301,-82,.41,.58,1]],side,'Cheek')
  locks([[0,89,329,65,8,3,1],[1,113,308,30,59,34,5],[2,145,294,-18,36,31,12],[3,167,336,-68,.49,.43,0]],side,'Cheek')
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
  const x=lerp(-108.3,-116.1,focus),y=lerp(273,266,focus)
  const s=(u-x)/lerp(13,9.6,focus),t=(v-y)/lerp(26,29,focus)
  const r=s*s+t*t
  if(r>1)return ivory
  if((s-.27)**2+((t+.46)*1.66)**2<.133)return [255,253,248]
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
    let skin=side
    if(u< -50&&u> -127&&v>190&&v<299&&a>27)skin=gaze(u,v,yaw,skin)
    if(u> -83&&u< -64&&v>345&&v<375&&a<115&&z>15)skin=profile(-61,v)
    if(v<195&&v>103&&z>22){
      const charcoal=color([58,49,48],[43,39,39],blend(55,110,a))
      const fur=(a<32?[55,47,42]:profile(u,v))||charcoal
      if(v<167||a>32)return color(charcoal,fur,blend(161,181,v))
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
    return color(color([40,34,39],face,blend(-58,-23,z+1.1*(a-132))),inside,blend(9,61,yaw)*blend(-92,-24,z+1.185*(a-132)))
  }
  if(group==='Nose'){
    const highlight=sample(230+x*.902,313+(y-324)*.82,[39,24,15])
    const face=color(highlight,[27,17,13],blend(180,166,z))
    const glow=.68*bell((u+182)/8.2,(v-300)/4.83)*blend(0,25,x)
    return color(face,[252,220,163],glow)
  }
  if(group==='Cheek')return profile(Math.max(-65,u),v)||[44,39,46]
  throw new Error('Missing head material '+group)
}
function paint(group,x,y,z,yaw){
  const u=behind(x,z),v=sideHeight(x,y,z)
  let base=lit(group,x,y,z,yaw)
  if(group==='Locks'){
    const cream=sample(230-x,Math.max(y+7,44),base)
    base=color(base,cream,blend(105,194,cream[0])*blend(61,7,yaw)*blend(-51,112,z))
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
  if(name==='Locks'&&below==='Fur'&&yaw<90)return [54,48,48]
  if(gap>348||name==='Nose'&&(gap>81||edge))return [26,20,20]
}

await bake({name:'portrait',sheet:portraitSheet,shapes,project,paint,outline,maximum:rearAngle,quality:87})
