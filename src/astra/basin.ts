import {common} from './palette.ts'

// The active water is one continuous plane. The mirrored camera looks
// through the same pixels as the regular one. Perturb the reflection in
// camera space, but drive its ripples in metres from each impact.
export const basinVertex=/* glsl */`
varying vec3 world;
varying float depth;
void main(){
  world=vec3(position.x*1320.,0.,position.y*1320.-184.);
  vec4 p=projectionMatrix*viewMatrix*vec4(world,1.);
  depth=p.w;
  gl_Position=p;
}`
export const basinFragment=/* glsl */`
${common}
varying vec3 world;
varying float depth;
uniform vec2 screen;
uniform sampler2D mirror;
uniform sampler2D refracted;
uniform float seeThrough;
uniform vec3 current;
uniform float pulse;
vec2 ring(vec2 p,vec2 origin,float dt,float speed){
  vec2 v=p-origin;
  float radius=length(v);
  float x=radius-dt*speed;
  float a=sin(4.2*x)*exp(-.46*abs(x));
  float fade=step(0.,dt)*exp(-dt*.56);
  return v/(radius+.001)*a*fade;
}
void main(){
  vec2 uv=gl_FragCoord.xy/screen,p=world.xz;
  float t=time;
  vec2 striation=vec2(dot(p,vec2(.85,-.55)),dot(p,vec2(.55,.85)));
  float layer=grit(striation*vec2(.67,3.4)+vec2(t*.31,-.55*t));
  float fleck=grit(striation*vec2(1.4,11.)-vec2(10.,1.4*t));
  float ripple=grit(striation*vec2(.23,1.95)+layer*.4+vec2(.87*t,1.18*t));
  vec2 soft=sin(p*vec2(.812,1.29)+p.yx*vec2(1.56,.76)+t*vec2(1.70,-1.17));
  vec2 disturb=ring(p,vec2(33.,-256.),t-32.,5.1)
    +.6*ring(p,vec2(33.,-256.),t-32.22,4.48)
    +.93*ring(p,vec2(40.,-280.),t-35.2,8.32)
    +.92*ring(p,vec2(39.2,-279.),t-35.36,7.7);
  float w=.5+grit(striation*vec2(.27,.588)-vec2(t*.03,t*.52));
  vec2 slow=vec2(.127*soft.x+.28*ripple+.069*soft.y,.217*soft.y+.13*ripple);
  vec2 shift=(slow+.25*layer+.165*fleck+disturb*.54)*vec2(.022,.073);
  float ndotv=normalize(cameraPosition-world).y;
  shift*=mix(.42,1.38,smoothstep(.021,.42,ndotv));
  vec2 samp=clamp(uv+shift,vec2(.003),vec2(.997));
  vec3 copy=texture2D(mirror,samp).rgb;
  vec2 scatter=vec2(.00057,.0038+.0025*w);
  copy=.64*copy+.18*(texture2D(mirror,samp-scatter).rgb+texture2D(mirror,samp+scatter).rgb);
  float fresnel=pow(1.-clamp(ndotv,0.,1.),3.);
  float away=smoothstep(22.,235.,depth);
  vec3 lake=vec3(.024,.078,.166)+.014*soft.y+w*vec3(.042,.066,.086);
  vec3 c=mix(lake,copy*vec3(.87,1.,1.1),.4+.48*fresnel);
  if(seeThrough>0.){
    vec2 q=uv-.58*shift;
    vec2 f=vec2(.0023,.0041);
    vec3 beyond=texture2D(refracted,q).rgb*.42;
    beyond+=.145*(texture2D(refracted,q+f).rgb+texture2D(refracted,q-f).rgb
      +texture2D(refracted,q+vec2(f.x,-f.y)).rgb+texture2D(refracted,q+vec2(-f.x,f.y)).rgb);
    c+=beyond*seeThrough*(1.-.54*fresnel);
  }
  c+=vec3(.196,.29,.473)*pow(max(0.,.46*layer+.39*fleck+.47*w+.09),6.)*(1.-away);
  c+=vec3(.19,.248,.312)*dot(disturb,disturb);
  float caustic=.73+.49*ripple+.35*layer+.54*fleck;
  c+=fall(world,note,1.375)*vec3(1.094,.567,.152)*caustic;
  // Keep the music visible below the surface between the dive and the
  // breach. The pool brightens around five distinct seed points.
  vec2 flow=p-current.xz;
  float wave=length(flow)+.27*soft.y+.33*layer;
  c+=vec3(.057,.329,.453)*exp(-.236*wave)*pulse*caustic;
  c+=vec3(.35,.229,.074)*exp(-1.08*wave)*pulse*caustic;
  c+=vec3(.122,.31,.39)*fall(world,whale,13.)*swell*caustic;
  c=mix(c,vec3(.145,.251,.443),away*.71);
  gl_FragColor=vec4(c,1.);
}`
