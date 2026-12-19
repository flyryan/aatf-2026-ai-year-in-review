import {type C,TAU,spot,oval,windowed,tint} from '../overture/paint.ts'
import {rand,smooth} from '../stage/math.ts'
import {grain} from './light.ts'
import {project,type Ascent,surfaceTime} from './ascent.ts'

// The surface travels down the lens while the camera crosses y=0.
// The wake stays in the room. The water film is attached to the glass.
export function waterline(dt:number,x:number){
  const roll=.034*Math.sin(7.6*x-4.7*dt)+.026*Math.cos(14.3*x+5.9*dt)
  const small=.008*Math.sin(46*x+21*dt)+.006*Math.sin(75.1*x-19*dt)
  return .5+3.6*dt+roll+small
}

export const meniscus=grain+`
varying vec2 xy;
uniform sampler2D scene;
uniform float seconds;
uniform float ratio;
vec3 grab(vec2 p){return texture2D(scene,p).rgb;}
float film(float x,float dt){
  return .5+3.6*dt+.034*sin(7.6*x-4.7*dt)+.026*cos(14.3*x+5.9*dt)+
         .008*sin(46.*x+21.*dt)+.006*sin(75.1*x-19.*dt);
}
void main(){
  float t=seconds-${surfaceTime};
  vec2 uv=xy*.5+.5,aspect=vec2(ratio,1.);
  vec2 p=vec2(.5*xy.x*ratio,1.-uv.y);
  vec2 curl=vec2(p.x,p.y-.83*t);
  float n=clouds(curl*6.+t*1.38);
  float m=clouds(12.*curl+vec2(3.72,1.)*t+.66*n);
  float fine=clouds(38.*curl+2.23*m+vec2(4.17,2.11)*t);
  float d=p.y-film(p.x,t)-.058*(n-.5)-.013*(m-.5);
  float wet=smoothstep(-.006,.008,d)*smoothstep(-.57,-.224,t);
  vec2 tilt=vec2(n-.5,m-.5)+.28*(fine-.5);
  float fold=exp(-25.*abs(d));
  float stream=1.-smoothstep(-.018,.063,abs(d));
  vec2 shift=tilt*(.035*wet+fold*.249);
  shift.y+=.068*fold*sin(d*58.+.4);
  vec2 q=uv+shift/aspect;
  vec3 through=grab(q);
  vec3 light=vec3(0.);
  float haze=smoothstep(-1.01,-.72,t)*(1.-smoothstep(-.354,-.17,t));
  float radius=.023*fold+.005*wet+.028*haze;
  for(int i=0;i<12;++i){
    float a=float(i)*2.399963;
    vec2 delta=radius*sqrt((float(i)+.5)/12.)*vec2(cos(a),sin(a))/aspect;
    vec3 sampleColor=grab(q+delta);
    light+=sampleColor/12.;
  }
  through=mix(through,light,min(.91,.24*wet+.69*fold+.477*haze));
  through+=haze*light*light*.24;
  through=mix(through,vec3(.016,.185,.213)+vec3(.068,.249,.227)*n,wet*.52);
  float caustic=exp(-17.*abs(n+.33*m-.665));
  through+=wet*vec3(.127,.286,.29)*(.32*caustic+.45*fine);
  vec3 sky=mix(vec3(.051,.32,.4),vec3(.813,1.,.967),.14+.41*m+.4*fine);
  float bend=abs(d+.046*(m-.5)+.021*(fine-.5));
  float spec=exp(-216.*bend)*smoothstep(.28,.68,m)+.45*exp(-160.*abs(d-.028-.029*(n-.5)));
  through=mix(through,sky,.43*fold+.18*stream);
  through+=vec3(.61,.77,.69)*spec*(.55+.79*fine);
  through+=.109*fold*vec3(.8,.91,.87);
  gl_FragColor=vec4(through,1.);
}`

export function breach(c:C,eye:Ascent,t:number,software:boolean){
  const dt=t-surfaceTime,{w,h}=eye
  if(dt<-.69||dt>1.36)return
  if(software&&dt<.23){
    const strength=smooth(-.545,-.293,dt)
    c.save()
    const wave=new Path2D()
    for(let i=0;i<=224;i++)wave.lineTo(w*i/224,h*waterline(dt,(i-112)*w/h/224))
    const water=new Path2D(wave)
    water.lineTo(w,h);water.lineTo(0,h);water.closePath()
    c.fillStyle=tint(c,0,0,0,h,'#80e1cc47','#0f626979','#082736c9')
    c.globalAlpha=strength;c.fill(water)
    c.lineJoin='round'
    c.globalCompositeOperation='screen'
    c.save()
    c.clip(water)
    for(const [dy,width,alpha] of [[.022,.157,.095],[.035,.078,.145],[.016,.039,.19],[.013,.009,.37]]){
      c.save()
      c.translate(0,h*dy)
      c.globalAlpha=alpha
      c.strokeStyle=tint(c,0,0,w,0,'#43d7ef','#eaf9c1','#73e0e4','#fff6d4','#86e6ec')
      c.lineWidth=width*h
      c.stroke(wave)
      c.restore()
    }
    c.restore()
    for(const [width,alpha] of [[.036,.082],[.011,.32],[.0039,.5]]){
      c.globalAlpha=alpha
      c.lineWidth=h*width
      c.strokeStyle=tint(c,0,0,w,0,'#67bacb','#e5ffff','#ffe9aa','#fffde6','#6de9ee')
      c.stroke(wave)
    }
    c.restore()
  }
  if(dt<-.35)return
  // Spray leaves the centre at different velocities and falls back
  // under gravity. It is projected through the same lens as the rail.
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<184;i++){
    const a=TAU*rand(i+151),s=rand(i+372)
    const elapsed=dt+.19-rand(i*9+55)*.33
    if(elapsed<=0)continue
    const y=(.59+.83*s)*elapsed-1.28*elapsed*elapsed
    if(y<=0)continue
    const dist=.038+.132*rand(i+7)+(.36+.77*rand(i+77))*elapsed
    const p=project(eye,dist*Math.sin(a),y,dist*Math.cos(a))
    if(p.d<.074||p.x<0||p.x>w||p.y<0||p.y>h)continue
    const l=rand(i+111)**3,r=Math.min(.034*h,(.00065+.0037*l)*p.k)
    const glow=windowed(elapsed,0,.14,.47,1.12)*smooth(.087,.19,p.d)*smooth(0,.067,y)
    const rot=Math.atan2(p.x-eye.u,eye.v-p.y)
    c.globalAlpha=.72*glow
    spot(c,p.x,p.y,r*3.8,r*3.8,'#d6fff299','#7ce9d524','#649dab00')
    const long=r*(1+.72*Math.abs(.59+.83*s-2.56*elapsed))
    oval(c,p.x,p.y,r,long,'#52ccdb2b',rot,r*.097,'#e4fffa')
    oval(c,p.x-r*.42,p.y-r*.41,r*.35,long*.39,s>.52?'#ffefbe':'#bdffff',rot)
  }
  c.restore()
}
