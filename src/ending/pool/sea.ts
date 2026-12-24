import * as T from 'three'
import {surfaceTime} from '../../september/ascent.ts'
import {grain} from '../../september/light.ts'
import {rand} from '../../stage/math.ts'

// The surface of the film (`meniscus` in september/breach.ts), told for this one
// moment: what is still under water is the plan, and what has come out of it is
// the finished picture. Slow water is round, so it has fewer of the small, fast
// waves, and it is clear, because the plan under it has to be read.
export const crossing=grain+`
varying vec2 xy;
uniform sampler2D scene,dry;
uniform float seconds,ratio,flow;
float film(float x,float dt){
  return .5+3.6*dt+.022*sin(7.6*x-4.7*flow)+.013*cos(14.3*x+5.9*flow)+.003*sin(46.*x+21.*flow)+.002*sin(75.1*x-19.*flow);
}
void main(){
  float t=seconds-${surfaceTime};
  vec2 uv=xy*.5+.5,aspect=vec2(ratio,1.);
  vec2 p=vec2(.5*xy.x*ratio,1.-uv.y);
  float line=film(p.x,t),n=.5,m=.5,fine=.5;
  float haze=smoothstep(-1.01,-.72,t)*(1.-smoothstep(-.354,-.17,t));
  // High above the line there is only air, and long before it comes only haze.
  if(p.y-line<-.30&&haze<=0.){gl_FragColor=vec4(texture2D(dry,uv).rgb,1.);return;}
  if(t>-.571||abs(p.y-line)<.30){
    vec2 curl=vec2(p.x,p.y-.83*flow);
    n=clouds(curl*6.+flow*1.38);
    m=clouds(12.*curl+vec2(3.72,1.)*flow+.66*n);
    fine=clouds(38.*curl+2.23*m+vec2(4.17,2.11)*flow);
  }
  float off=.034*(n-.5)+.005*(m-.5),d=p.y-line-off;
  float wet=smoothstep(-.006,.008,d)*smoothstep(-.57,-.224,t);
  vec2 tilt=vec2(n-.5,m-.5)+.12*(fine-.5);
  float fold=exp(-25.*abs(d));
  float stream=1.-smoothstep(-.018,.063,abs(d));
  vec2 shift=tilt*(.007*wet+fold*.045);
  shift.y+=.012*fold*sin(d*58.+.4);
  vec2 q=uv+shift/aspect;
  // Plan and film meet exactly on the bright line, and nothing is torn there:
  // he has to be known on both sides of it.
  float under=smoothstep(-.004,.004,1.-q.y-film((q.x-.5)*ratio,t)-off);
  vec3 through=mix(texture2D(dry,q).rgb,texture2D(scene,q).rgb,under),light=vec3(0.);
  float radius=.012*fold+.005*wet+.028*haze,soft=min(.91,.05*wet+.40*fold+.477*haze);
  if(soft>.052)for(int i=0;i<12;++i){
    float a=float(i)*2.399963;
    vec2 at=q+radius*sqrt((float(i)+.5)/12.)*vec2(cos(a),sin(a))/aspect;
    light+=mix(texture2D(dry,at).rgb,texture2D(scene,at).rgb,smoothstep(-.004,.004,1.-at.y-film((at.x-.5)*ratio,t)-off))/12.;
  }else light=through;
  through=mix(through,light,soft);
  through+=haze*light*light*.24;
  through=mix(through,vec3(.016,.185,.213)+vec3(.068,.249,.227)*n,wet*.17);
  float caustic=exp(-17.*abs(n+.33*m-.665));
  through+=wet*vec3(.040,.088,.090)*(.32*caustic+.45*fine);
  vec3 sky=mix(vec3(.051,.32,.4),vec3(.813,1.,.967),.14+.41*m+.4*fine);
  float bend=abs(d+.046*(m-.5)+.009*(fine-.5));
  float spec=exp(-216.*bend)*smoothstep(.28,.68,m)+.45*exp(-160.*abs(d-.028-.029*(n-.5)));
  through=mix(through,sky,.43*fold+.18*stream);
  through+=vec3(.61,.77,.69)*spec*(.55+.79*fine);
  through+=.109*fold*vec3(.8,.91,.87);
  gl_FragColor=vec4(through,1.);
}`

// The water around the plan: light comes down from where we fell in, the
// bottom is night. Small things float in it, so that one can feel the speed.
export function deep(){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:0},on:{value:1}},
    vertexShader:`varying vec3 d;void main(){d=position;vec4 p=viewMatrix*vec4(position*30.+cameraPosition,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader:grain+`varying vec3 d;uniform float t,on;
    void main(){
      vec3 r=normalize(d);float up=-r.y;
      float a=atan(r.x,r.z);
      vec3 c=mix(vec3(.006,.020,.036),vec3(.016,.072,.104),smoothstep(-.7,.75,up));
      c+=vec3(.030,.120,.140)*pow(max(0.,up),4.);
      float ray=noise(vec2(a*4.+t*.05,2.))*noise(vec2(a*11.-t*.09,7.));
      c+=vec3(.035,.105,.115)*ray*smoothstep(-.1,.9,up)*(1.-smoothstep(.93,1.,up));
      c+=.006*(fleck(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(c*on,1.);
    }`})
  const mesh=new T.Mesh(new T.SphereGeometry(1,24,16),m)
  mesh.frustumCulled=false;mesh.renderOrder=-10
  return mesh
}
export function motes(){
  const n=1400,g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:n*3},(_,i)=>rand(i*2.7+3)),3))
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},h:{value:1},eye:{value:new T.Vector3()}},
    vertexShader:`uniform float t,h;uniform vec3 eye;varying float a;
    void main(){
      vec3 box=vec3(26.),p=position*box+vec3(sin(t*.3+position.y*40.),-t*.25,cos(t*.26+position.x*50.))*.4;
      p=mod(p-eye+box*.5,box)-box*.5+eye;
      vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;
      float px=(.018+.030*fract(position.x*91.))*projectionMatrix[1][1]*h*.5/max(.3,-e.z);
      gl_PointSize=clamp(px*2.4,1.6,h*.02);
      a=min(1.,px)*smoothstep(13.,6.,-e.z)*smoothstep(.4,1.4,-e.z);
    }`,fragmentShader:`varying float a;void main(){float r=dot(gl_PointCoord*2.-1.,gl_PointCoord*2.-1.);gl_FragColor=vec4(vec3(.32,.62,.68)*a*.62*exp(-r*3.),1.);}`})
  const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=4
  return points
}
