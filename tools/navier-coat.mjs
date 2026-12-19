// Torso, paws, legs and bandana. Both the player and the baker bind
// points to the wrist in the same space and use the same camera.
import {model,texture,bake,bell,color,lerp,blend,sat} from './navier-mesh.mjs'
import {bind,view,coatSheet,pawSheet,bodyBasis} from '../src/september/pose.ts'

const {loft,shapes}=model()
const {sa,ca,st,ct}=bodyBasis
const heroAt=await texture('public/september/witness.webp',820)

function skin(name,rows,n=80,m=90){
  loft(name,rows,n,m,([v,x,r,l,h],s,c)=>{
    const u=(h+l-c*(h-l))*.5
    return bind(x+r*(ca*-c+sa*s),u,v)
  })
}

// Leave both thighs visible under the chest at the low angle. Splay the
// far ankle toward the outside of the rail, so its toe meets the near
// ankle only as the camera reaches the profile.
skin('Coat',[
  [316,-95,45,349,413],[338,-95,59,342,416],[373,-95,76,312,434],[411,-95,89,301,448],
  [456,-95,95,299,447],[498,-96,100,305,450],[532,-97,111,301,467],
  [562,-98,111,305,481],[587,-96,105,313,476],[613,-96,88,332,449],
  [629,-96,63,350,422],[644,-98,7,376,391]
])
skin('Far leg',[
  [538,-153,20,408,442],[588,-156,51,390,482],[632,-165,51,404,486],
  [663,-178,43,422,487],[700,-187,35,445,490],[716,-188,33,436,494],
  [731,-188,29,437,492],[738,-187,6,462,478]
])
skin('Far foot',[
  [700,-187,16,431,467],[708,-188,29,418,491],[717,-190,37,411,494],
  [722,-190,38,412,494],[731,-188,32,428,492],[737,-186,16,446,488],[738,-184,1,473,475]
],68,44)
skin('Haunch',[
  [530,-51,25,330,396],[563,-50,55,318,410],[606,-47,57,298,424],
  [637,-47,57,293,414],[669,-46,45,305,390],[703,-45,35,324,375],
  [722,-44,34,324,377],[741,-44,34,314,380],[747,-44,6,345,366]
])
skin('Toe',[
  [706,-33,8,291,307],[713,-37,25,275,346],[726,-41,43,267,377],
  [735,-39,42,271,379],[742,-41,34,300,378],[749,-43,18,335,375],[751,-42,1,356,365]
],70,48)
skin('Far arm',[
  [376,-170,12,397,433],[419,-186,31,423,468],[458,-195,26,433,484],[481,-194,23,436,477],
  [493,-188,4,447,455]
],48,40)
// One continuous loft from knuckles to shoulder.
loft('Arm',[
  [187,-1,2,460,468],[193,0,17,452,480],[199,0,25,448,486],[206,0,28,446,490],
  [222,1,29,453,491],[231,3,25,459,492],[261,10,26,451,500],
  [279,11,30,442,503],[294,10,32,422,507],[317,2,34,394,493],
  [334,-6,37,380,475],[361,-14,39,370,451],[378,-22,34,368,439],
  [394,-26,24,371,431],[406,-30,3,397,407]
],76,94,([u,x,w,t,b],s,c)=>bind(x+s*w,u,(t+b+(b-t)*c)*.5))

// Three curled fingertips over the brass rail. They stay on the paw
// as the camera crosses it. Positive z points into the pool.
for(let i=-1;i<=1;i++){
  loft('Finger'+i,[
    [0,-9,-6,4],[1,-5,-11,11],[2,4,-12,11],[3,14,-7,11],
    [4,17,1,10],[5,13,7,7],[6,7,8,1.2]
  ],32,34,([t,z,y,w],s,c)=>{
    const a=(t/6-.42)*3.15
    const offset=blend(0,3,t)
    const x=i*(16.7+offset*1.77)+(i<0?1:0)
    return [x+s*w,y+(.37+2.2*offset)*i-2*offset+Math.sin(a)*w*c,z+Math.cos(a)*w*c-offset*(i*6+Math.abs(i)*2)]
  })
}

// Tie the bandana around the neck. Its point hangs down over the chest.
loft('Bandana',[
 [0,338,57,327,418],[1,337,89,310,442],[2,344,88,305,446],[3,357,90,305,442],
 [4,366,96,300,440],[5,371,98,294,437],[6,368,70,309,412],[7,363,62,320,404]
],118,48,([t,v,r,l,h],s,c)=>{
  const front=blend(-.33,.95,c)*blend(.68,-.36,s)
  const point=1-Math.abs(Math.atan2(s,c)+.61)*.74
  const length=blend(1,5,t)*(26*front+48*Math.max(0,point)**3)
  const u=(l+h-(h-l)*c)*.5-(9*front+12*bell((s+.5)/.37,0)*blend(.3,.87,c))*blend(1,4,t)
  return bind(-95+r*(-ca*c+sa*s),u,v+length)
})
function paint(name,x,y,z,yaw,n,co){
  const u=198+ca*x-sa*z,v=469+ct*y+st*(sa*x+ca*z)
  const textile=heroAt(u,v)
  const diffuse=fabric(name,x,y,z,yaw,n,co,u,v,textile)
  if(!textile||u>425&&v>560||name==='Coat'&&v<435&&u<360)return diffuse
  return color(diffuse,textile,blend(.65,.99,yaw))
}
function fabric(name,x,y,z,yaw,n,co,u,v,tex){
  const dark=[30,28,36]
  const warm=[89,72,59]
  const side=blend(.02,.62,n)
  if(name.startsWith('Finger')){
    const mark=Number(name.slice(6))
    const edge=blend(.57,.95,Math.abs(n))
    const light=.22+.38*blend(14,-17,y)+.21*bell((y+11)/8,(x-18*mark)/8)
    const skin=color(dark,[116,93,69],light*(1-edge*.58))
    const highlight=color(skin,[207,174,122],.44*bell((x-18*mark-4)/4,(y+12)/2.7))
    return tex?color(highlight,tex,blend(.38,.9,yaw)):highlight
  }
  if(name==='Arm'){
    const l=.13+.68*bell((v-420)/64,(x+4)/43)
    const fur=color(dark,[104,81,60],l+.15*blend(-38,13,x))
    const follow=lerp(blend(.41,.93,n),side,blend(226,264,u))
    return tex?color(fur,tex,follow):fur
  }
  if(name==='Bandana'){
    const p=(v-340)/42
    const radius=.46+.41*Math.sin(1.3+p*5.2+n)*blend(0,1,p)+.22*co
    const silk=color([102,10,16],[235,48,31],sat(radius))
    if(!tex||tex[0]<tex[1]*1.54)return silk
    return color(silk,tex,side*blend(.14,.9,n))
  }
  if(name==='Coat'){
    const azimuth=Math.atan2(n,co)
    const d=(v-472)/109
    const local=(azimuth+.52-.22*d)/(.80+.19*d)
    const tufts=.023*Math.max(0,d+1)*(Math.cos(x*.19+y*.15)+.22*Math.cos(x*.52-y*.29))
    const edge=1-local**2-d*d+tufts
    const chest=blend(-.057,.05,edge)
    const amber=bell((v-475)/111,(azimuth+.9)/1.44)
    const fur=color(dark,warm,.12+.65*amber)
    const light=color([155,126,96],[254,242,218],sat(1.12-.54*local**2-.54*d*d))
    const up=blend(450,517,v)
    const belly=color(fur,light,chest)
    const right=blend(321,333,u)
    const value=up*blend(-.4,-.12,n)*blend(.45,.12,n)*blend(603,571,v)*blend(-.5,.3,co)
    const soft=color(belly,[244,225,192],value)
    const front=blend(.09,.34,n)
    const plate=tex?color([250,230,201],tex,Math.max(right,blend(563,592,v),blend(521,485,v))):tex
    const facing=blend(372,403,v)*blend(361,398,u)
    return plate?color(soft,plate,front*lerp(facing,1,blend(472,510,v))):soft
  }
  const toe=name==='Toe'||name==='Far foot'
  const leg=name==='Haunch'||name==='Toe'
  const a=leg?x+39:x+lerp(156,188,blend(588,703,v))
  const high=leg?722:708
  const toeLight=.64*bell((v-high)/13,(a+14)/44)
  const legLight=bell((v-616)/65,(a+16)/81)*.31
  let fur=color(dark,warm,toe?toeLight+.17:legLight+.023)
  if(name==='Haunch')fur=color(fur,dark,blend(600,550,v))
  if(toe){
    const d=leg?u-276:u-421
    const pad=blend(34,15,d)
    const line=bell((Math.abs(a+2)-12.5)/1.93,(v-high-7)/11)
    fur=color(fur,[13,11,14],line*pad)
    return tex?color(fur,tex,blend(.32,.91,n)):fur
  }
  const normal=blend(.16,.81,n)
  if(!tex)return fur
  return color(fur,tex,normal)
}

function project(angle){
  const {map,center}=view(angle)
  return point=>{
    const [x,y,z]=map(point)
    return [x-center,y-53,z]
  }
}

function outline(name,gap,edge){
  if(name.startsWith('Finger')&&edge&&gap>6)return [27,18,16]
  if(gap>122||edge&&(name==='Arm'&&gap>12||name==='Bandana'||gap>67))return [26,19,19]
}

await bake({name:'coat',sheet:coatSheet,shapes,project,paint,outline,quality:86})

// On the pool side the rail is in front of the torso. Keep the small
// part of the hand in front of the metal as an occlusion pass.
function fingers(name,x,y,z,...rest){
  const rgb=paint(name,x,y,z,...rest)
  // Trim the wrist after depth testing. Clipping the triangles here
  // would ink a false outline on the join with the forearm.
  if(name==='Arm')rgb.push(255*blend(41,26,Math.hypot(x,z)))
  return rgb
}
const hand=shapes.filter(s=>s.name==='Arm'||s.name.startsWith('Finger'))
await bake({name:'paw',sheet:pawSheet,shapes:hand,project:angle=>view(angle).map,paint:fingers,outline,quality:89})
