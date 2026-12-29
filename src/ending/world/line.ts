import {BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute,Group,Mesh,ShaderMaterial,DoubleSide,CustomBlending,AddEquation,OneFactor,ZeroFactor,CatmullRomCurve3,Vector3} from 'three'
import type {Kit,Point} from '../station.ts'
import {noise} from './glsl.ts'
import {over,typed,typedVertex,typing} from './type.ts'

// The red pencil's line. It is a real stroke: it has grain, it gets thicker
// where the hand leans on it, and it is never perfectly smooth. Behind the
// tip, gold light runs after it.
export const red=[.80,.036,.024] as const
export interface LineOptions{
  points:readonly Point[]
  // Metres across, at a normal pressure.
  width?:number
  // 1 is the hand's own unrest. 0 for a line that has to meet a mark exactly.
  unrest?:number
  // Points that lie on corners stay corners.
  sharp?:boolean
  seed?:number
  // The hand leans on it: times the width, after so many metres.
  press?:(metres:number,length:number)=>number
  // How much of a light it is after so many metres. 0 is ink that lies there, 1 (always,
  // if not said otherwise) shines at its tip and lights what is around it.
  wakes?:(metres:number,length:number)=>number
  // Points for each metre. A short line that is seen from close by needs more.
  grain?:number
  // A line so many times as wide has its wax and its unrest so many times as long.
  finer?:number
  // Where the stroke goes when what it lies on is moved: how far each of its places
  // is taken along, in metres. carry() says how much of that has happened.
  taken?:(metres:number,at:Vector3)=>Vector3
}
export interface Line{
  readonly root:Group
  // How long the whole stroke is, in metres.
  readonly length:number
  // Drawn from `from` to `to` metres. Gold is the answer: an ember that starts
  // at the tip (0) and runs back to where the line began (1). Where it has
  // been, a gold thread stays. at(to-gold*(to-from)) is its place.
  set(to:number,from?:number,gold?:number,glow?:number):void
  // How far it is taken along, 0 to 1, and how far down of that.
  carry(along:number,down?:number):void
  // What stands before it hides it. 1 lets it through: a painting has covered all that.
  through(k:number):void
  // Where the stroke is after so many metres, in the line's own space.
  at(metres:number):Vector3
  dispose():void
}
export function line(kit:Kit,{points,width=.017,unrest=1,sharp=false,seed=1,press:lean,wakes,grain=46,finer=1,taken}:LineOptions):Line{
  const given=points.map(p=>new Vector3(...p))
  const curve=new CatmullRomCurve3(given,false,'centripetal')
  const rough=sharp?given.slice(1).reduce((s,p,i)=>s+p.distanceTo(given[i]),0):curve.getLength()
  const count=Math.max(8,Math.min(2600,Math.ceil(rough*grain)))
  curve.arcLengthDivisions=count*2
  const path:Vector3[]=[]
  if(sharp){
    let i=1,done=0
    for(let k=0;k<=count;k++){
      const d=rough*k/count
      while(i<given.length-1&&done+given[i].distanceTo(given[i-1])<d)done+=given[i].distanceTo(given[i++-1])
      path.push(given[i-1].clone().lerp(given[i],Math.min(1,(d-done)/Math.max(1e-6,given[i].distanceTo(given[i-1])))))
    }
  }else path.push(...curve.getSpacedPoints(count))
  // The hand's unrest: slow, small, and none at either end.
  const wave=(s:number,k:number)=>Math.sin(s*5.1+k)*.5+Math.sin(s*12.7+k*2.3)*.22+Math.sin(s*2.1+k*.7)*.6
  path.forEach((p,i)=>{
    const s=rough*i/count,ends=Math.min(1,s*3,(rough-s)*3)*unrest*.006
    p.x+=wave(s,seed*3)*ends;p.y+=wave(s,seed*7+2)*ends;p.z+=wave(s,seed*5+4)*ends
  })
  const sums=[0];for(let i=1;i<path.length;i++)sums.push(sums[i-1]+path[i].distanceTo(path[i-1]))
  const length=sums[sums.length-1]
  const build=()=>{
    const p:number[]=[],along:number[]=[],info:number[]=[],lit:number[]=[],index:number[]=[],off:number[]=[],turn:number[]=[]
    const to=taken&&path.map((v,i)=>taken(sums[i],v))
    path.forEach((v,i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],t=b.clone().sub(a).normalize()
      const bend=i&&i<path.length-1?path[i+1].clone().sub(v).normalize().dot(v.clone().sub(a).normalize()):1
      // How hard the hand leans. The ribbon itself follows only the slow part of
      // it: from point to point its width may not change, or its light has teeth.
      const slow=lean?.(sums[i],length)??1,press=(.86+.2*Math.sin(sums[i]/finer*1.7+seed)+.14*Math.sin(sums[i]/finer*6.3+seed*4)+.5*Math.min(1,(1-bend)*18))*slow
      for(const s of [-1,1]){p.push(v.x,v.y,v.z);along.push(t.x,t.y,t.z);info.push(sums[i],s,press,slow);lit.push(wakes?.(sums[i],length)??1)}
      if(to){
        const m=Math.max(0,i-1),n=Math.min(path.length-1,i+1),d=to[n].clone().sub(to[m]).divideScalar(path[n].distanceTo(path[m]))
        for(let k=0;k<2;k++){off.push(...to[i].toArray());turn.push(...d.toArray())}
      }
      if(i)index.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
    })
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('along',new Float32BufferAttribute(along,3))
    g.setAttribute('info',new Float32BufferAttribute(info,4));g.setAttribute('lit',new Float32BufferAttribute(lit,1));g.setIndex(new Uint32BufferAttribute(index,1))
    if(to){g.setAttribute('off',new Float32BufferAttribute(off,3));g.setAttribute('turn',new Float32BufferAttribute(turn,3))}
    return g
  }
  const geometry=build()
  const u={drawn:{value:[0,0]},gold:{value:0},glow:{value:1},through:{value:0},half1:{value:width/2},finer:{value:finer},...(taken?{carried:{value:[0,0,0]}}:{}),reach:kit.air.reach,now:kit.air.now,...typing(kit)}
  // The ribbon turns to whoever looks at it, and never gets thinner than the
  // picture can show.
  const vertex=(wide:number)=>/* glsl */`
attribute vec3 along;attribute vec4 info;attribute float lit;uniform float half1;uniform float reach;${taken?'attribute vec3 off;attribute vec3 turn;uniform vec3 carried;':''}
varying vec3 k;varying float px;varying float wide1;varying float shines;${typedVertex}
void main(){
  vec4 p=modelMatrix*vec4(position${taken?'+off*carried':''},1.);vec3 t=normalize(mat3(modelMatrix)*${taken?'(along+turn*carried)':'along'});
  // The floor's picture has half the pixels.
  soften(viewMatrix*p);if(veil<.5)coc=1.7;
  vec3 eye1=cameraPosition-p.xyz;float d=length(eye1);
  vec3 across=cross(t,eye1/d);float l=length(across);across=l>.001?across/l:vec3(0.,1.,0.);
  // In pixels: half the stroke, and how far this ribbon reaches.
  float pixel=2.*d*reach/size.y;px=half1*info.z/pixel;
  wide1=${wide.toFixed(1)}*max(half1*info.w/pixel,.8)+coc+1.;
  p.xyz+=across*info.y*wide1*pixel;
  k=info.xyz;shines=lit;gl_Position=projectionMatrix*viewMatrix*p;
}`
  const stroke=new Mesh(geometry,new ShaderMaterial({uniforms:u,transparent:true,side:DoubleSide,vertexShader:vertex(2.1),
    fragmentShader:/* glsl */`uniform vec2 drawn;uniform float glow;uniform float gold;uniform float now;uniform float half1;uniform float finer;uniform float through;varying vec3 k;varying float px;varying float wide1;varying float shines;${noise}${typed}
void main(){
  float step1=length(vec2(dFdx(k.x),dFdy(k.x)));
  if(k.x>drawn.x||k.x<drawn.y)discard;
  float x=k.y*wide1,s=k.x,half0=max(px,.5);
  // Round at both ends.
  float left=min(drawn.x-s,s-drawn.y)*px/(half1*k.z);
  if(left<half0)x=length(vec2(x,half0-left));
  float v=x/half0;
  // Wax on a tooth: it catches on the high spots, tears along the rim, and lies
  // thicker where the hand leaned on it.
  // A thicker line has a coarser tooth, and a tooth finer than a pixel is none.
  // Where the line runs away from us that holds along it, too.
  float along1=s/(finer*max(k.z,1.)),each=300.*step1/(finer*max(k.z,1.));
  float close=smoothstep(3.5,9.,px)*smoothstep(3.,.4,coc)*(1.-smoothstep(1.,2.4,each));
  float tooth=value(vec2(along1*300.,v*4.5+3.))*.55+value(vec2(along1*97.+9.,v*2.2))*.45,press=clamp(k.z-.62,0.,1.);
  // Where gold has run along a thick line, that side is smooth: the gold grows
  // out of the red there and is no stripe of its own.
  float been=smoothstep(-.02,.05,s-mix(drawn.x,drawn.y,gold))*step(.0005,gold),gilt=been*smoothstep(-.35,.95,v)*smoothstep(2.5,6.,px),rough=close*(1.-gilt);
  float half2=px*(.97+.06*value(vec2(s/finer*31.,5.))+(tooth-.55)*.44*rough),b=max(coc,.62);
  float cover=clamp((half2+b-abs(x))/(2.*min(half2,b)),0.,1.)*min(1.,half2/b);
  cover*=mix(1.,smoothstep(.66,.22,tooth+.42*v*v-press*.62),rough);
  float a=cover*mix(open1(),1.,through);
  if(a<.004)discard;
  float fresh=exp(-(drawn.x-s)*2.6);
  vec3 c=vec3(${red.join()})*(.66+.42*press+.36*(tooth-.4)*close);
  float run=.42+.58*pow(.5+.5*sin(s*3.3-now*2.3),6.);
  c=mix(c,vec3(1.,.47,.12)*(.62+.75*run),gilt*gilt*.72*(1.-min(1.,fresh)));
  c+=vec3(1.,.09,.03)*(.06*glow+1.9*fresh*glow)*shines;
  gl_FragColor=vec4(c,a);
}`}))
  // Light only adds: it leaves the hall behind it as it is.
  const light=new Mesh(geometry,new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:DoubleSide,vertexShader:vertex(9),
    blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor,
    fragmentShader:/* glsl */`uniform vec2 drawn;uniform float glow;uniform float gold;uniform float now;uniform float half1;uniform float through;varying vec3 k;varying float px;varying float wide1;varying float shines;${noise}${typed}
void main(){
  if(k.x>drawn.x||k.x<drawn.y)discard;
  float x=k.y*wide1,w=max(px,.8),v=x/w,behind=drawn.x-k.x,b=max(coc,.7);
  float edge=1.-smoothstep(.55,1.,abs(k.y));
  // The ember runs back from the tip. A thread of gold stays where it was.
  float head=mix(drawn.x,drawn.y,gold),past=k.x-head,been=smoothstep(-.02,.05,past)*step(.0005,gold);
  float thick=smoothstep(2.5,6.,px),sway=mix(1.25+.45*sin(k.x*2.7+now*.5),1.05+.12*sin(k.x*2.7+now*.5),thick)*w,thin=max(mix(.30,.62,thick)*w,.55);
  float off1=(x-sway)/(thin+b*.7),thread=min(1.,thin/b)*exp(-off1*off1);
  float run=.42+.58*pow(.5+.5*sin(k.x*3.3-now*2.3),6.),ember=exp(-abs(past)*(past>0.?2.4:16.))*step(.0005,gold)*step(gold,.9995);
  vec3 c=vec3(1.,.58,.17)*(thread*(been*run*mix(1.35,.30,thick)+ember*mix(5.,2.4,thick))+exp(-v*v*.09)*ember*.32+exp(-v*v*.2)*been*.035);
  c+=vec3(1.,.09,.035)*exp(-v*v*.16)*glow*(.030+.62*exp(-behind*5.));
  float left=min(drawn.x-k.x,k.x-drawn.y)*px/(half1*k.z);
  if(veil<.5)c+=vec3(1.,.085,.03)*exp(-v*v*.7)*.8;
  c*=edge*mix(open1(),1.,through)*smoothstep(0.,w*2.2+b,left)*shines;
  gl_FragColor=vec4(c,0.);
}`}))
  stroke.frustumCulled=light.frustumCulled=false;light.renderOrder=6;stroke.renderOrder=5
  // In the floor only its light is seen, soft: a second sharp line right beside
  // the first would show how coarse the mirrored picture is.
  const root=new Group();root.add(over(stroke),over(light));stroke.layers.set(3)
  return {root,length,
    set(to,from=0,gold=0,glow=1){
      u.drawn.value[0]=to;u.drawn.value[1]=from;u.gold.value=gold;u.glow.value=glow
      root.visible=to>from
    },
    carry(along,down=along){if(u.carried)u.carried.value=[along,down,along]},
    through(k){u.through.value=k},
    at(m){
      if(m<=0)return path[0].clone()
      if(m>=length)return path[path.length-1].clone()
      let a=0,b=sums.length-1
      while(b-a>1){const c=(a+b)>>1;if(sums[c]<=m)a=c;else b=c}
      return path[a].clone().lerp(path[b],(m-sums[a])/(sums[b]-sums[a]||1))
    },
    dispose(){geometry.dispose();stroke.material.dispose();light.material.dispose()}
  }
}
