import * as T from 'three'
import type {Frame,Kit,Step,View} from '../station.ts'
import {clock,label,lettering} from '../world/label.ts'
import {over} from '../world/type.ts'
import {cues,shown} from './place.ts'
import {ease,mix,sat} from './moves.ts'
import {isTall} from './words.ts'
import {player as open,scale} from './view.ts'

// The film's own player with the picture in it: its red bar, its buttons, its
// time. And the hand that uses it: a pointer, which becomes the red pencil.
// Everything is measured in the pixels of one screen: 1280 x 720, or a phone
// that is 390 wide.
const total=673
type P2=readonly [x:number,y:number]
export const unit=(f:Pick<Frame,'w'|'h'>)=>isTall(f)?Math.min(f.w/390,f.h/690):Math.min(f.h/720,f.w/1080)
// Where the button is, from the middle of the screen
function plan(f:Pick<Frame,'w'|'h'>,s:number){
  const g=unit(f),high=isTall(f),W=f.w/g,H=f.h/g,x=s*W/2,y=s*H/2,side=high?20:34
  const line=-y+(high?88:92),row=-y+(high?44:46),big=high?46:50,small=high?25:28,gap=high?46:58
  return {W,H,x,y,left:-x+side,right:x-side,line,row,big,small,prev:[-x+side+small/2,row] as P2,button:[-x+side+small/2+gap,row] as P2,next:[-x+side+small/2+2*gap,row] as P2,time:-x+side+small/2+2*gap+(high?28:36),type:high?19:20}
}
// The pictures: icons as in the real player, the pointer and the pencil.
const cell=192,paint=()=>{
  const c=document.createElement('canvas').getContext('2d')!;c.canvas.width=cell*4;c.canvas.height=cell*2+128
  const icon=(i:number,fill:string,line='')=>{
    c.save();c.translate(i%4*cell+12,Math.floor(i/4)*cell+12);c.scale(7,7);c.fillStyle=c.strokeStyle='#eff6ff';c.lineWidth=1.7;c.lineCap=c.lineJoin='round'
    if(fill)c.fill(new Path2D(fill));if(line)c.stroke(new Path2D(line));c.restore()
  }
  icon(0,'M20 4v16L8 12zM4 4h3v16H4z');icon(1,'M5 3h5v18H5zm9 0h5v18h-5z');icon(2,'M5 3q0-2 2-1l15 9q2 1 0 2L7 22q-2 1-2-1Z');icon(3,'M4 4v16l12-8zm13 0h3v16h-3z')
  icon(4,'','M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15');icon(5,'','M2 6h5m5 0h10M2 17h11m5 0h4M7 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0')
  // The pointer: its tip is at 36, 14 of its cell.
  c.save();c.translate(2*cell+36,cell+14);c.scale(7.2,7.2);c.lineJoin='round'
  const arrow=new Path2D('M0 0V17.2L4.1 13.4 6.9 20 9.9 18.7 7.1 12.3H12.6Z')
  c.shadowColor='#000b';c.shadowBlur=13;c.shadowOffsetY=5;c.lineWidth=2.6;c.strokeStyle='#0a1220';c.stroke(arrow);c.shadowColor='#0000';c.fillStyle='#fffaf0';c.fill(arrow);c.restore()
  // A round spot of light behind the button
  c.fillStyle='#eff6ff';c.beginPath();c.arc(3*cell+96,cell+96,92,0,7);c.fill()
  // The pencil, its point at 6, 64 of the strip
  const y=2*cell,poly=(fill:string|CanvasGradient,...p:number[])=>{c.fillStyle=fill;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],y+p[i+1]);c.closePath();c.fill()}
  c.save();c.shadowColor='#000a';c.shadowBlur=9;c.shadowOffsetY=4;poly('#3a0705',6,64,150,28,742,28,742,100,150,100);c.restore()
  poly('#e2b98a',9,64,152,31,146,48,152,64,146,80,152,97);poly('#c4966a',9,64,146,80,152,97)
  poly('#e0261b',8,64,62,51.5,58,64,62,76.5)
  poly('#f0584a',150,31,738,31,738,50,150,50);poly('#d5231a',150,50,738,50,738,79,150,79);poly('#8e120d',150,79,738,79,738,97,150,97)
  poly('#e2b98a',150,31,166,40,150,50);poly('#e2b98a',150,50,170,64,150,79);poly('#c4966a',150,79,166,88,150,97)
  poly('#ffd27a',648,31,670,31,670,97,648,97)
  return c.canvas
}
const spots={prev:0,pause:1,play:2,next:3,book:4,tune:5,arrow:6,glow:7} as const
type Spot=keyof typeof spots|'pencil'
const most=10
export interface Tips{circle(u:number):T.Vector3,note(u:number):T.Vector3,strike(u:number):T.Vector3}

export function player(kit:Kit){
  const root=new T.Group(),frame={half1:{value:new T.Vector2()},size:{value:new T.Vector2(1,1)},round1:{value:0},bar:{value:new T.Vector4()},at1:{value:0},show:{value:0},open:{value:0},thick:{value:5}}
  const flat=new T.PlaneGeometry(2,2)
  const mask=new T.Mesh(flat,new T.ShaderMaterial({uniforms:frame,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'uniform vec2 size;varying vec2 p;void main(){p=position.xy*size*.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:/* glsl */`uniform vec2 half1;uniform float round1;uniform vec4 bar;uniform float at1;uniform float show;uniform float open;uniform float thick;varying vec2 p;
float box(vec2 q,vec2 h,float r){vec2 d=abs(q)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec4 lay(vec4 under,vec3 c,float a){return vec4(mix(under.rgb,c,a/max(.0001,a+under.a*(1.-a))),a+under.a*(1.-a));}
void main(){
  float px=length(fwidth(p))*.7,d=box(p,half1,round1);
  // The controls stand on a soft dark at the foot of the picture.
  float foot=smoothstep(bar.y+76.,bar.y-46.,p.y)*.80*show;
  vec4 c=vec4(.004,.010,.022,foot);
  float along=(p.x-bar.x)/(bar.z-bar.x),line=box(p-vec2((bar.x+bar.z)*.5,bar.y),vec2((bar.z-bar.x)*.5,thick*.5),2.);
  float on=1.-smoothstep(-px,px,line);
  c=lay(c,vec3(.69,.81,1.),on*.36*show);
  c=lay(c,vec3(.80,.036,.058),on*(1.-smoothstep(at1-.0006,at1+.0006,along))*show);
  float knob=length(p-vec2(mix(bar.x,bar.z,at1),bar.y))-thick*1.45;
  c=lay(c,vec3(.005,.014,.03),.5*show*(1.-smoothstep(-1.,4.,knob)));
  c=lay(c,vec3(1.,.91,.64),show*(1.-smoothstep(-px,px,knob)));
  // The room around it: dark, with a little of the picture's light in it.
  float out1=smoothstep(-px,px,d);
  vec3 room=vec3(.0026,.0036,.0060)+vec3(.075,.043,.018)*exp(-max(0.,d)*.050)*open+vec3(.55,.45,.32)*.28*(1.-smoothstep(0.,1.6+px,abs(d-.6)))*open;
  gl_FragColor=mix(c,vec4(room,1.),out1);
}`}))
  mask.frustumCulled=false;mask.renderOrder=4;root.add(mask)
  // All icons in one go, each a card with its place, its size and its turn.
  const g=new T.InstancedBufferGeometry(),card=new T.PlaneGeometry(1,1)
  g.index=card.index;g.setAttribute('position',card.getAttribute('position'));g.setAttribute('uv',card.getAttribute('uv'))
  const place=new T.InstancedBufferAttribute(new Float32Array(most*4),4),part=new T.InstancedBufferAttribute(new Float32Array(most*4),4),turn=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
  for(const a of [place,part,turn])a.setUsage(T.DynamicDrawUsage)
  g.setAttribute('place',place);g.setAttribute('part',part);g.setAttribute('turn',turn);g.instanceCount=0
  const pictures={map:{value:null as T.Texture|null},size:frame.size}
  const icons=new T.Mesh(g,new T.ShaderMaterial({uniforms:pictures,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`uniform vec2 size;attribute vec4 place,part,turn;varying vec2 at;varying float show;
void main(){at=part.xy+uv*part.zw;show=turn.y;vec2 q=(position.xy-turn.zw)*place.zw;float c=cos(turn.x),s=sin(turn.x);
  gl_Position=vec4((place.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c))/size*2.,0.,1.);}`,
    fragmentShader:'uniform sampler2D map;varying vec2 at;varying float show;void main(){vec4 c=texture2D(map,at);if(c.a*show<.004)discard;gl_FragColor=vec4(min(vec3(1.),c.rgb/max(c.a,.2)),c.a*show);}'}))
  icons.frustumCulled=false;icons.renderOrder=11;root.add(icons)
  let count=0
  const put=(name:Spot,[x,y]:P2,w:number,show=1,angle=0,h=w)=>{
    if(count>=most||show<=.004)return
    const tall=2*cell+128,i=count++
    place.setXYZW(i,x,y,w,h)
    if(name==='pencil'){part.setXYZW(i,0,0,1,128/tall);turn.setXYZW(i,angle,show,6/768-.5,0)}
    else{
      const k=spots[name],tip=name==='arrow'
      part.setXYZW(i,k%4/4+.001,1-(Math.floor(k/4)+1)*cell/tall+.001,.248,cell/tall-.002);turn.setXYZW(i,angle,show,tip?36/cell-.5:0,tip?.5-14/cell:0)
    }
  }
  const now=clock(kit,{size:.2,color:[.86,.92,1]});root.add(now.root)
  let rest:ReturnType<typeof label>|undefined
  // After the lens, and not in the mirror of the hall's floor
  const front=(o:T.Object3D)=>over(o).traverse(x=>x.layers.set(3))
  front(root)
  // Type stands in the world like all type here, just before the eye.
  const m=new T.Matrix4(),eye=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),far=1.2
  const stand=(o:T.Object3D,v:View,f:Frame,x:number,y:number,size:number)=>{
    eye.set(...v.position);to.set(...v.target);m.lookAt(eye,to,up);o.quaternion.setFromRotationMatrix(m)
    const px=2*Math.tan(v.fov*Math.PI/360)*far*unit(f)/f.h
    o.position.set(x*px,y*px,-far).applyQuaternion(o.quaternion).add(eye);o.scale.setScalar(size*px/.2)
  }
  const lens=new T.PerspectiveCamera()
  const seen=(p:T.Vector3,v:View,f:Frame):P2=>{
    lens.fov=v.fov;lens.aspect=f.w/f.h;lens.position.set(...v.position);lens.lookAt(...v.target);lens.updateProjectionMatrix();lens.updateMatrixWorld()
    const q=p.clone().project(lens),g=unit(f);return [q.x*f.w/g/2,q.y*f.h/g/2]
  }
  return {
    root,
    *prepare():Generator<Step>{
      const canvas=paint();yield 'work'
      pictures.map.value=yield* kit.send(canvas,{color:T.SRGBColorSpace});yield 'work'
      rest=yield* lettering(kit,{text:'/ 11:13',size:.2,color:[.46,.60,.76]});front(rest.root);root.add(rest.root);yield 'work'
    },
    update(f:Frame,v:View,tips:Tips|undefined){
      const {t}=f,k=open(t),s=1/scale(f),x=plan(f,1/s),high=isTall(f),show=ease(.25,.9,k)
      frame.size.value.set(x.W,x.H);frame.half1.value.set(x.x,x.y);frame.round1.value=14*Math.min(1,k*4);frame.bar.value.set(x.left,x.line,x.right,0)
      frame.show.value=show;frame.open.value=k;frame.thick.value=high?6:6.5
      const at=shown(t),still=t>=cues.pause&&t<cues.play
      frame.at1.value=at/total;mask.visible=k>.0005
      now.set(Math.floor(at/60)+':'+String(Math.floor(at%60)).padStart(2,'0'),show)
      if(now.root.visible)stand(now.root,v,f,x.time,x.row-x.type*.36,x.type)
      if(rest){rest.set(1,high?0:show);if(rest.root.visible)stand(rest.root,v,f,x.time+x.type*.6*4.9,x.row-x.type*.36,x.type)}
      count=0
      // The button gives way under the click, and light runs out from it.
      const click=(at:number)=>f.low?0:ease(at-.09,at,t)*(1-ease(at+.05,at+.24,t)),press=Math.max(click(cues.pause),click(cues.play))
      const wave=(at:number)=>f.low||t<at||t>at+.6?0:1-(t-at)/.6,w=Math.max(wave(cues.pause),wave(cues.play))
      const over_=Math.max(ease(8.7,9.0,t)*(1-ease(9.75,10.05,t)),ease(16.45,16.7,t)*(1-ease(17.4,17.7,t)))
      if(show>0){
        if(w>0)put('glow',x.button,x.big*(1.35+1.5*(1-w)),.42*w*w*show)
        put('glow',x.button,x.big*(1.5-.18*press),(.16*over_+.16*press)*show)
        put('prev',x.prev,x.small,.86*show);put('next',x.next,x.small,.86*show)
        put(still?'play':'pause',x.button,x.big*(1-.20*press),show)
        if(!high){put('book',[x.right-x.small*2,x.row],x.small,.86*show);put('tune',[x.right-x.small/2,x.row],x.small,.86*show)}
      }
      // The hand
      const hand=tips&&!f.low?reach(t,x,tips,p=>seen(p,v,f)):undefined
      if(hand&&hand.show>0){
        const {p,pen}=hand,size=high?74:80,a=1-ease(.1,.6,pen),b=ease(.40,.95,pen)
        // One folds into its own tip, and the other grows out of it.
        if(a>.02)put('arrow',p,size*(1-.12*press)*mix(.3,1,a),hand.show,.95*ease(0,.6,pen))
        const long=(high?168:236)*mix(.3,1,b)
        if(b>.02)put('pencil',p,long,hand.show,mix(-.85,hand.angle,ease(.1,1,pen)),long/6)
      }
      g.instanceCount=count;icons.visible=count>0
      for(const a of [place,part,turn])a.needsUpdate=true
      root.visible=mask.visible||icons.visible
    },
    dispose(){pictures.map.value?.dispose();now.dispose();rest?.dispose();flat.dispose();card.dispose();g.dispose();(mask.material as T.Material).dispose();(icons.material as T.Material).dispose();root.removeFromParent()}
  }
}
// Where the hand is at any second, and whether it holds the pencil (0 to 1).
function reach(t:number,x:ReturnType<typeof plan>,tips:Tips,seen:(p:T.Vector3)=>P2){
  const go=(a:P2,b:P2,from:number,to:number,bend=0):P2=>{
    const u=ease(from,to,t),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,o=Math.sin(Math.PI*u)*bend
    return [mix(a[0],b[0],u)-(b[1]-a[1])/l*o,mix(a[1],b[1],u)+(b[0]-a[0])/l*o]
  }
  const [c0,c1]=cues.circle,[n0,n1]=cues.note,button:P2=[x.button[0]+4,x.button[1]-3],high=x.W<x.H
  const away:P2=[x.W/2+60,-x.H*.16],pen=Math.max(ease(9.98,10.36,t)*(1-ease(15.42,15.76,t)),ease(17.8,18.18,t)),angle=.92+.05*Math.sin(t*9)*sat((t-n0)*4)*sat((n1-t)*4)
  let p:P2,show=1
  if(t<cues.pointer||t>19.6)return
  if(t<c0)p=t<9.62?go(away,button,cues.pointer,8.95,46):go(button,seen(tips.circle(0)),9.6,10.1,-40)
  else if(t<c1)p=seen(tips.circle(drawn(t)))
  else if(t<n0)p=go(seen(tips.circle(1)),seen(tips.note(0)),c1,n0,18)
  else if(t<n1+.05)p=seen(tips.note(sat((t-n0)/(n1-n0))))
  else if(t<17.25){
    // Beside the note, where it covers neither that nor the circle, for as long as one reads
    const e=seen(tips.note(1)),rest:P2=high?[e[0]+34,e[1]-58]:[x.button[0]+118,mix(e[1],x.line,.42)]
    p=t<16.2?go(e,rest,15.58,16.1):go(rest,button,16.2,16.75,high?-90:-16)
  }
  else if(t<cues.stroke)p=go(button,seen(tips.strike(0)),17.25,17.95,-50)
  else{p=seen(tips.strike(sat((t-cues.stroke)/.34)));show=1-ease(18.95,19.5,t);p=[p[0]+90*ease(18.8,19.6,t),p[1]+40*ease(18.8,19.6,t)]}
  return {p,pen,angle,show:show*ease(cues.pointer,cues.pointer+.15,t)}
}
// How much of the circle is there
export const drawn=(t:number)=>{const u=sat((t-cues.circle[0])/(cues.circle[1]-cues.circle[0]));return mix(u,u*u*(3-2*u),.6)}
