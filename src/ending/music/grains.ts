import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {base,f} from '../swirl/glsl.ts'
import {glowing} from '../swirl/lights.ts'
import {address} from '../../overture/stream.ts'
import type {Kit} from '../station.ts'
import {swing} from './arrive.ts'
import {type Layout,S,cues,drift,far,noseAt,pace,pitch,rail,staff,summit,track,water} from './place.ts'

// 10,000 lights: snow that comes to rest on five strings, then the pixels of a game, then the
// strokes of a drawing. Kinds of strokes: 0 engine, 1 to 3 coaches, 4 far
// town, 5 to 7 driving wheels, 8 rods, 9 sleepers, 10 arches, 11 rails.
export const pano={unit:.165,bank:246}
const townAt=`vec3 townAt(vec2 p){return vec3((p.x-500.-gone*${f(drift/pace)})*${f(pano.unit)}+${f(9)},${f(water)}+(${f(pano.bank)}-p.y)*${f(pano.unit)},${f(far)});}`
// The lights over the river go out with the evening.
const dims=24.4
const vertex=base+`uniform float time,gone;`+townAt+swing+`
uniform float zoom,cols,rows,middle,nose,travel,drumA,drumB;
uniform sampler2D pixels;
attribute float number;
attribute vec4 stroke;
attribute vec2 kind;
varying vec2 box;
varying vec4 ink;
varying vec3 form;
vec3 onTrain(vec2 u){return vec3(nose+${f(S)}*u.x,${f(rail)}-${f(S)}*u.y,${f(track)});}
vec2 turned(vec2 v,float a){return vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));}
void main(){
  float e=1.75;
  float seed=hash(number+.5);
  // The snow, and the five strings on which it comes to rest
  float cx=floor(number/rows),k=number-cx*rows;
  float line=floor(k*5./rows),sub=(mod(k,rows/5.)+.5)/(rows/5.);
  vec3 a=vec3(mix(${f(staff.left)},${f(staff.right)},(cx+sub)/cols),${f(staff.low)}+${f(staff.gap)}*line,${f(staff.z)});
  float rests=mix(-2.5,2.9,pow(hash(number*1.7+.3),.85)),up=max(0.,rests-time),sway=1.-exp(-up),lies=time<rests?0.:ease(0.,.55,time-rests);
  a.y+=up*mix(.55,1.05,hash(number*2.9))+(time<rests?0.:swing(a.x,line));
  a.x+=(.20*sin(up*1.5+seed*40.)+.07*sin(up*3.7+seed*90.))*sway;
  a.z+=((hash(number*4.7)-.5)*4.2+.16*cos(up*1.25+seed*50.))*sway;
  // The screen: column by column, in the steps of an old machine
  vec3 b=vec3((cx+.5-cols*.5)*${f(pitch)}*zoom,${f(rail+1)}+(middle-${f(rail+1)}+(k+.5-rows*.5)*${f(pitch)})*zoom,${f(track+.02)});
  float open=clamp((time-${f(cues.unfold)}-.40*cx/cols)/.38,0.,1.);
  open=floor(open*5.+.001)/5.;
  vec4 dot_=texelFetch(pixels,ivec2(int(cx),int(rows-1.-k)),0);
  // The drawing
  float kd=kind.x,ang=stroke.z,len=stroke.w,scale=${f(S)};
  vec3 c;
  if(kd<.5)c=onTrain(vec2(stroke.x-527.5,stroke.y-208.));
  else if(kd<3.5)c=onTrain(vec2(-519.*kd+12.-527.+stroke.x,stroke.y-180.5));
  else if(kd<4.5){c=townAt(stroke.xy);scale=${f(pano.unit)};}
  else if(kd<7.5){
    float hub=kd<5.5?189.9:kd<6.5?250.9:312.1,turn=travel/30.45;
    float beat_=drumA*(kd<6.5&&kd>5.5?-1.:1.);
    vec2 v=turned(stroke.xy,turn);ang+=turn;
    float r=length(v),t=atan(v.y,v.x);
    // The skin of a drum: it is struck, and the rim rings in waves.
    v*=1.+.11*beat_*cos(4.*t+time*7.)*smoothstep(6.,24.,r)*sin(time*56.)+.09*drumA;
    c=onTrain(vec2(hub-527.5,177.45-208.)+v);
  }else if(kd<8.5){
    float turn=travel/30.45;
    c=onTrain(vec2(189.9-527.5,177.45-208.)+stroke.xy+15.1*vec2(cos(turn),sin(turn)));
  }else if(kd<9.5){float x=mod(stroke.x-travel,1504.)-1000.;c=onTrain(vec2(x,stroke.y));}
  else if(kd<10.5){float x=mod(stroke.x-travel,1488.)-1000.;c=onTrain(vec2(x,stroke.y+drumB*9.*sin(stroke.x*.05)*sin(time*40.)));}
  else c=onTrain(stroke.xy);
  float go=clamp((time-${f(cues.second)}-.30*seed-.25*cx/cols)/.52,0.,1.);
  float m=go*go*(3.-2.*go);
  vec3 p=time<${f(cues.second)}?mix(a,b,open):mix(b,c,m);
  if(time>${f(cues.second)})p+=vec3(sin(seed*40.),cos(seed*57.),.6*seed)*.45*m*(1.-m);
  // The curtain: everything flies apart as light.
  float fly=max(0.,time-${f(cues.third)});
  if(fly>0.){
    vec3 v=vec3((p.x-1.)*.55+(hash(number*3.1)-.5)*7.,1.2+6.5*hash(number*7.7)+.4*(p.y-1.),(hash(number*1.7)-.25)*9.);
    if(kd>3.5&&kd<4.5)v*=2.5;
    p+=v*(1.-exp(-1.9*fly))/1.9;p.y-=1.5*fly*fly;
    p.x-=fly*fly*1.6;
  }
  // On the highest note they come back, all of them: they rise from the river
  // behind the bridge and fill the evening.
  float climb=time-${f(summit)}+.12-1.6*hash(number*9.1)*hash(number*4.3);
  bool rising=time>${f(summit-.15)};
  float glow=0.;
  if(rising){
    float a=hash(number*1.31),b=hash(number*2.17),c1=hash(number*5.3),k=max(0.,climb);
    float deep=mix(-13.5,-62.,pow(b,.7));
    float wide=mix(24.,58.,(-13.5-deep)/48.5);
    p=vec3(mix(-wide,wide,a)+4.,${f(water)}+(3.6+5.5*c1)*(1.-exp(-2.3*k))*1.4+(.40+1.0*c1)*k,deep);
    p.x+=.5*sin(k*(.7+c1)+a*40.)-.30*k*(1.+b);
    p.y+=.22*sin(k*1.7+b*50.);
    glow=smoothstep(0.,.35,k)*(1.-smoothstep(${f(dims)}+1.4*c1,${f(dims+.9)}+1.5*c1,time));
    glow*=.35+.65*pow(.5+.5*sin(time*(1.6+2.6*c1)+a*60.),2.);
  }
  vec4 q=modelViewMatrix*vec4(p,1.);
  float d=max(.05,-q.z);
  float drawn=time<${f(cues.second)}?0.:smoothstep(.15,.8,go);
  float half_=${f(pitch)}*.46*zoom;
  float thin=max(.0088*(kd>3.5&&kd<4.5?5.2:1.),d*.00062);
  vec2 size=time<${f(cues.second)}?mix(mix(vec2(max(mix(.010,.026,pow(hash(number*6.3),3.)),d*.00068)),vec2(${f((staff.right-staff.left)/4000)}*1.6,.0135),lies),vec2(half_),open):mix(vec2(half_*mix(1.,.8,go)),vec2(max(len*scale*.5,thin),thin),drawn);
  // Two of the drawing's strokes make one line: turn into its direction.
  float angle=-ang*drawn;
  // Thousands of them fly through the picture. A little larger or brighter, each of them
  // alone would make the place it passes flash.
  if(fly>0.){size=vec2(.017+.022*hash(number*2.3));angle=0.;}
  if(rising)size=vec2(max(d*.00105,.018)*(.7+1.5*pow(hash(number*6.1),6.)));
  vec2 u=position.xy*e*size;
  u=vec2(u.x*cos(angle)-u.y*sin(angle),u.x*sin(angle)+u.y*cos(angle));
  if(fly>0.)q.xy+=u;
  else q=modelViewMatrix*vec4(p+vec3(u,0.),1.);
  gl_Position=projectionMatrix*q;
  // They start on the very sheet of the train, which must not cut them in half.
  if(fly>0.&&!rising){vec4 n=projectionMatrix*vec4(q.xy,min(q.z+.12,-.06),1.);gl_Position.z=n.z/n.w*gl_Position.w;}
  box=position.xy*e;
  // Cold while it falls, a glint when it touches the string, and gold as it lies
  vec3 staffInk=mix(vec3(.40,.48,.62)*(.55+.45*sin(up*(2.+3.*seed)+seed*60.)),vec3(1.25,.935,.475),lies)+vec3(1.,.8,.45)*(time<rests?0.:.9*exp(-(time-rests)*5.));
  staffInk*=1.-smoothstep(2.6,3.8,a.y-${f(staff.low+2*staff.gap)});
  vec3 lineInk=mix(vec3(1.,.80,.46),vec3(1.,.94,.80),kind.y)*(kd>3.5&&kd<4.5?.42:.95);
  if(kd>4.5&&kd<8.5)lineInk*=1.+1.5*drumA;
  if(kd>9.5&&kd<10.5)lineInk*=.6+1.2*drumB;
  vec3 col=time<${f(cues.second)}?mix(staffInk,dot_.rgb*1.04,step(.01,open)*(open<1.?.8:1.)):mix(dot_.rgb*1.04,lineInk,smoothstep(.1,.7,go));
  float shine=1.;
  // No spark twinkles more than three times a second.
  if(fly>0.)col=mix(vec3(1.,.70,.30),vec3(1.,.95,.8),seed)*1.8,shine=(1.-smoothstep(.5,2.2,fly+.7*seed))*(.45+.55*sin(time*11.*(1.+.7*seed)+seed*50.));
  if(rising)col=mix(vec3(1.,.58,.18),vec3(1.,.86,.52),hash(number*3.3))*1.9,shine=glow;
  if(kd>8.5&&kd<10.5&&!rising&&time>${f(cues.second)})shine*=smoothstep(-1000.,-900.,(p.x-nose)/${f(S)});
  ink=vec4(col*max(0.,shine),1.);
  float round_=time<${f(cues.second)}?(1.-lies)*(1.-step(.01,open)):smoothstep(0.,.35,go);
  if(fly>0.)round_=1.;
  form=vec3(round_,time<${f(cues.second)}?open:1.-drawn,size.x/max(size.y,.0001));
}`
const fragment=tone+`
varying vec2 box;
varying vec4 ink;
varying vec3 form;
void main(){
  vec2 p=abs(box);
  // Square, then round, then a stroke with soft ends
  float ratio=max(1.,form.z);
  vec2 q=vec2(max(0.,(p.x-1.)*ratio+1.),p.y);
  float d=mix(max(p.x,p.y),length(q),form.x);
  float aa=clamp(fwidth(box.y)*.7,.01,1.);
  float s=1.-smoothstep(1.-aa,1.+aa,d);
  float bulge=mix(1.,.80+.30*exp(-1.2*dot(box,box)),form.y);
  gl_FragColor=vec4(light(min(vec3(1.),ink.rgb*bulge))*s+max(vec3(0.),ink.rgb-1.)*s*1.4,1.);
}`

export const kinds={stride:4}
export async function strokes({surely}:Pick<Kit,'surely'>){
  const raw=new Int16Array(await (await surely.file(address('ending/music/lines.bin'))).arrayBuffer())
  const list:number[][]=[]
  for(let i=0;i<raw.length;i+=6){
    const k=raw[i]/1000,row=[raw[i+1]/16,raw[i+2]/16,raw[i+3]/8000,raw[i+4]/256,raw[i+5]/255]
    if(k===0)list.push([0,...row])
    else if(k===1){list.push([1,...row]);list.push([2,...row])}
    else list.push([4,...row])
  }
  const arc=(k:number,x:number,y:number,r:number,n:number,b=1)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2;list.push([k,x+r*Math.cos(a),y+r*Math.sin(a),a+Math.PI/2,Math.PI*2*r/n*1.3,b])}}
  for(const k of [5,6,7]){
    arc(k,0,0,23.6,44);arc(k,0,0,20.6,34,.3);arc(k,0,0,7,12);arc(k,0,0,3,6)
    // Three spokes and, opposite the rod, the counterweight. Ten spokes would be
    // nearly in place again with every picture of a film, and seem to turn back.
    for(let s=0;s<3;s++)for(let i=0;i<5;i++){const a=s*Math.PI*2/3,r=8.5+i*2.6;list.push([k,r*Math.cos(a),r*Math.sin(a),a,3.4,.4])}
    for(const [r,n,wide] of [[17.8,6,.78],[14.6,5,.62],[11.6,4,.44]])for(let i=0;i<n;i++){const a=Math.PI+wide*(2*(i+.5)/n-1);list.push([k,r*Math.cos(a),r*Math.sin(a),a+Math.PI/2,2*wide*r/n*1.15,1])}
    arc(k,15.1,0,4.6,9)
  }
  for(let i=0;i<34;i++)for(const y of [-2.6,2.6])list.push([8,i*3.7,y,0,5,1])
  const left=10_000-list.length
  // Rails, sleepers and arches share what is left.
  const rails=Math.floor(left*.26),ties=Math.floor(left*.24),arch=left-rails-ties
  for(let i=0;i<rails;i++){const n=rails/2,y=i<n?-29:0;list.push([11,-1050+1700*((i%n)/n),y,0,1700/n*1.3,i<n?.3:1])}
  // Sixteen sleepers, each with its two long edges and its near end. They lie so
  // far apart that the eye can follow one from picture to picture.
  for(let i=0;i<ties;i++){
    const s=i%16,k=Math.floor(i/16),x=1504*s/16,n=Math.floor(ties/16),half=Math.ceil((n-1)/2)
    if(k>=2*half){list.push([9,x+3-18.8,20,0,26,.6]);continue}
    const y=-40+60*(Math.floor(k/2)+.5)/half;list.push([9,x+(k%2?16:-10)-.94*y,y,2.325,82/half*.96,.6])
  }
  for(let i=0;i<arch;i++){
    const bay=i%4,u=Math.floor(i/4)/Math.floor(arch/4)
    // One arch: up the pier, round, and down again. It begins below the words.
    const x=u<.14?-104:u>.86?104:-104*Math.cos((u-.14)/.72*Math.PI),y=u<.14?160-42*u/.14:u>.86?118+42*(u-.86)/.14:118-58*Math.sin((u-.14)/.72*Math.PI)
    const du=.004,x1=u<.14||u>.86?x:-104*Math.cos((u+du-.14)/.72*Math.PI),y1=u<.14?y-1:u>.86?y+1:118-58*Math.sin((u+du-.14)/.72*Math.PI)
    list.push([10,186+372*bay+x,y,Math.atan2(y1-y,x1-x),340/(arch/4)*1.25,.5])
  }
  return list.slice(0,10_000)
}
// Each stroke gets the pixel nearest to it, column by column, so that nothing
// has to cross the picture.
export function assign(list:readonly number[][],l:Layout){
  const place=(s:readonly number[])=>{
    const [k,x,y]=s,nose=noseAt(l,cues.second)
    const u=(ux:number,uy:number)=>[nose+S*ux,rail-S*uy]
    if(k===0)return u(x-527.5,y-208)
    if(k<4)return u(-519*k+12-527+x,y-180.5)
    // The far town as it is seen, at the distance of the track
    if(k===4){const d=(track)/(far);return [((x-500)*pano.unit+9)*d,1.6+(water+(pano.bank-y)*pano.unit-1.6)*d]}
    if(k<8)return u((k===5?189.9:k===6?250.9:312.1)-527.5+x,177.45-208+y)
    if(k===8)return u(189.9-527.5+x,177.45-208+y)
    return u(k===11?x:x-1000,y)
  }
  const at=list.map(place),order=at.map((_,i)=>i).sort((a,b)=>at[a][0]-at[b][0])
  const stroke=new Float32Array(40_000),kind=new Float32Array(20_000)
  for(let c=0;c<l.cols;c++){
    const column=order.slice(c*l.rows,(c+1)*l.rows).sort((a,b)=>at[a][1]-at[b][1])
    column.forEach((i,k)=>{
      const n=c*l.rows+k,s=list[i]
      stroke.set([s[1],s[2],s[3],s[4]],n*4);kind.set([s[0],s[5]],n*2)
    })
  }
  return {stroke,kind}
}
export function grains(uniforms:Record<string,T.IUniform>){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3])
  g.setAttribute('number',new T.InstancedBufferAttribute(Float32Array.from({length:10_000},(_,i)=>i),1))
  g.setAttribute('stroke',new T.InstancedBufferAttribute(new Float32Array(40_000),4))
  g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(20_000),2))
  g.instanceCount=10_000
  return glowing(g,vertex,fragment,uniforms,20)
}
