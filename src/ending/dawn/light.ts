import {tone,noise} from '../world/glsl.ts'

// The morning. One drawing that was painted in the first sun, a small map that
// turns it back into the blue hour, and between the two the light itself: the
// window on the wall and on the desk, with its bars, and falling snow in it.
export const vertexShader=/* glsl */`
varying vec2 at;
void main(){at=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy*2.,0.,1.);}`
export const fragmentShader=/* glsl */`
${tone}${noise}
varying vec2 at;
uniform sampler2D sun,blue,desk,tube,glass;
uniform vec4 view,art,deskBox,tubeBox,empty;
uniform mat3 toPage;
uniform vec3 dots[3];uniform vec3 gleam;uniform float home,radius;
uniform float pixel,come,shown,rise,warm,edge,wall,wakes,breath,nod,tail,ear,turn;
uniform vec2 centre;
const float TAU=6.2831853;
vec4 pic(sampler2D m,vec2 p,vec4 box){vec2 q=(p-box.xy)/box.zw;return texture2D(m,vec2(q.x,1.-q.y));}
float ring(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return smoothstep(1.,.25,length(d));}
vec2 round1(vec2 p,vec2 c,float a){vec2 d=p-c;float s=sin(a),k=cos(a);return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
// He sleeps. His back rises, his head rides on his arms, the tail dreams.
vec2 asleep(vec2 p){
  float body=ring(p,vec2(800.,400.),vec2(190.,205.))*smoothstep(560.,480.,p.y),head=ring(p,vec2(690.,240.),vec2(165.,150.))*smoothstep(548.,590.,p.x+.25*(p.y-240.));
  p.y+=5.2*breath*body+2.6*nod*head;p.x-=(p.x-770.)*.013*breath*body;
  float far=smoothstep(880.,960.,p.x)*smoothstep(560.,330.,p.y);
  p=round1(p,vec2(930.,560.),-tail*far);
  p=round1(p,vec2(742.,238.),-ear*ring(p,vec2(752.,196.),vec2(44.,46.)));
  return p;
}
// Shadows of snow: soft, small, and back where they were after one round.
float flakes(vec2 p,float size,float seed){
  float rows=floor(9.+seed*2.);vec2 q=p/size;
  q.x+=.35*sin(turn*TAU*2.+q.y*.7+seed*5.);q.y-=turn*rows;
  vec2 id=floor(q);id.y=mod(id.y,rows);
  vec2 o=vec2(hash(id+seed*31.),hash(id+seed*57.+9.))-.5;float r=.13+.10*hash(id+seed*71.);
  return step(.5,hash(id+seed*13.))*smoothstep(r,0.,length((fract(q)-.5-o*.45)*vec2(1.,.86)));
}
float bar(float x,float w,float soft){return smoothstep(w+soft,w-soft,abs(x));}
// A tall window lies on the desk: how much sun is at this place of the page's
// plane. Its front edge comes over the three dots.
float onDesk(vec2 u){
  float x=u.x+.34*(u.y-338.),y=u.y+.10*u.x,d=edge-x,soft=9.+max(0.,-u.y)*.03;
  float lit=smoothstep(-soft,soft,d)*smoothstep(-soft,soft,760.-d);
  lit*=1.-.94*bar(d-236.,8.,soft)-.94*bar(d-478.,8.,soft);
  lit*=1.-.90*bar(y-452.,9.,soft)*step(0.,d)-.90*bar(y-120.,9.,soft)*step(0.,d);
  return lit*(1.-.24*flakes(vec2(x,y),210.,1.)-.19*flakes(vec2(x,y)+31.,150.,2.));
}
float onWall(vec2 p){
  float x=p.x+.42*p.y,y=p.y-.30*p.x,d=wall-x,soft=7.+.012*max(0.,d);
  float lit=smoothstep(-soft,soft,d)*smoothstep(-soft,soft,470.-d)*smoothstep(-soft,soft,y+330.);
  lit*=1.-.92*bar(d-150.,6.,soft)-.92*bar(d-306.,6.,soft);
  lit*=1.-.88*bar(y-52.,6.,soft)-.88*bar(y+130.,6.,soft);
  return lit*(1.-.21*flakes(vec2(x,y),104.,3.)-.16*flakes(vec2(x,y)+17.,72.,4.));
}
// From a place on the glass back to the flat page: the film's tube, undone.
vec2 flat1(vec2 g){
  float v=(g.y-220.)/102.,x=399.+(g.x-399.-5.6*v)/(1.-.034*v*v),u=(x-399.)/121.;
  return vec2(x,220.+(g.y-220.-(2.2*u*u-11.3*u))/(1.-(.065*u*u+.036*u)));
}
void main(){
  vec2 p=view.xy+at*view.zw,q=asleep(p);
  vec3 s=pic(sun,q,art).rgb,k=pic(blue,q,art).rgb*2.,b=max((s+.02)*k-.02,0.);
  // The page and the pencil, painted for lamplight. The morning colours them.
  vec4 thing=pic(desk,p,deskBox);
  vec2 inside=step(deskBox.xy,p)*step(p,deskBox.xy+deskBox.zw);thing*=inside.x*inside.y;
  vec2 u=(toPage*vec3(p,1.)).xy;
  // The third dot is away until its line comes home.
  float near3=length(u-dots[2].xy)/radius;
  if(home<1.){vec4 bare=pic(desk,p+(vec2(6.,11.)),deskBox);thing=mix(thing,bare,smoothstep(1.5,1.3,near3)*(1.-home));}
  if(thing.a>0.)thing.rgb/=max(thing.a,.001);
  s=mix(s,min(thing.rgb*vec3(1.05,.99,.88),1.),thing.a);
  b=mix(b,thing.rgb*vec3(.63,.70,.86),thing.a);
  // Where the desk ends and the wall begins.
  float table=smoothstep(-6.,6.,p.y-(430.-(p.x+260.)*.0885)),front=smoothstep(0.,14.,(677.-(p.x-172.)*.298)-p.y);
  float beam=mix(table<1.?onWall(p):0.,table>0.?onDesk(u)*front:0.,table);
  // Things stand in front of the wall and take the light as it comes.
  float him=smoothstep(560.,640.,p.x);beam*=1.-.75*him*table;
  vec3 night=b*mix(vec3(.30,.37,.60),vec3(.80,.86,1.02),rise);
  vec3 c=mix(night,s*vec3(.97,.95,.96),warm*(.62+.16*smoothstep(900.,0.,p.x)));
  // The first of it is rose, then it turns to gold.
  float day=smoothstep(.05,.75,warm);
  vec3 lit=1.-(1.-min(s*mix(vec3(1.02,.74,.58),vec3(1.05,1.,.90),day),1.))*(1.-mix(vec3(.12,.05,.02),vec3(.15,.11,.035),day));
  c=mix(c,lit,beam*mix(.80,.92,table)*mix(.55,1.,day)*come);
  // The old monitor. It comes on from its middle, like somebody opening an eye.
  float g=pic(glass,p,tubeBox).r;
  vec2 f=flat1(p);
  float r=length((p-vec2(399.,221.))/vec2(125.,104.));
  float on=smoothstep(0.,1.,wakes*2.-r*.95),full=smoothstep(0.,1.,wakes);
  // Read outside of the branch, or its border shows as a grey line in Safari.
  vec3 page=pic(tube,f,tubeBox).rgb;
  if(g>0.&&wakes>0.){
    // Nothing stands in the picture yet. Only the morning falls into it.
    vec2 e=(f-empty.xy)/empty.zw;float in1=step(0.,e.x)*step(e.x,1.)*step(0.,e.y)*step(e.y,1.);
    float m=warm*1.35-.12,across=e.x+.42*e.y;
    float shaft=smoothstep(m+.10,m-.10,across)*(1.-.75*bar(across-m+.46,.020,.03))*(1.-.75*bar(e.y+.16*e.x-.62,.022,.03));
    page=mix(page,mix(vec3(.80,.83,.89),vec3(1.,.90,.70),shaft)*(1.-.06*e.y),in1);
    // Never finer than the screen can show.
    float lines=1.-mix(.085,.035,smoothstep(.55,1.1,pixel))*(.5+.5*cos(f.y*TAU/max(1.9,3.7*pixel)));
    page*=lines*(1.-.20*r*r);
    page=mix(page*vec3(.80,.93,1.10),page,smoothstep(.2,1.,wakes));
    c=mix(c,c*.35+page*.90*mix(.55,1.,full),g*on);
  }
  // Its light on the keys, on his cheek, on the page.
  vec2 d=p-vec2(404.,318.);
  float spill=exp(-dot(d*vec2(.0046,.0062),d*vec2(.0046,.0062)))*(1.-g)*(.30+.70*smoothstep(330.,400.,p.y)+.55*smoothstep(545.,575.,p.x)*smoothstep(120.,190.,p.y));
  c+=c*vec3(.66,.80,1.02)*spill*full*.62*(1.-.35*warm);
  float led=length(p-vec2(467.,351.3));
  c=mix(c,vec3(.62,1.,.70),smoothstep(2.6,1.7,led)*smoothstep(0.,.05,wakes)*.9);
  c+=vec3(.12,.42,.18)*exp(-led*led*.018)*smoothstep(0.,.05,wakes)*.6;
  // Three dots: each lights up as the sun reaches it.
  for(int i=0;i<3;i++){
    vec2 w=(u-dots[i].xy)/radius;float l=length(w),h=gleam[i];
    c+=vec3(1.,.25,.12)*h*(.75*exp(-l*l*1.1)+.24*exp(-l*l*.12))*step(.001,h);
  }
  // Dust, only where there is sun.
  for(int i=0;i<22;i++){
    float n=float(i),z=hash(vec2(n,3.));
    vec2 o=vec2(hash(vec2(n,1.)),hash(vec2(n,2.)))*vec2(720.,560.)+vec2(-230.,40.);
    o+=vec2(38.*sin(turn*TAU+n*2.1)+13.*sin(turn*TAU*3.+n),30.*cos(turn*TAU+n*1.3)+11.*sin(turn*TAU*2.+n*4.));
    float l=length(p-o)/(.8+1.5*z),sparkle=.35+.65*pow(.5+.5*sin(turn*TAU*(2.+floor(z*4.))+n*3.),3.);
    c+=vec3(1.,.86,.62)*exp(-l*l)*sparkle*.72*warm*(.25+.75*beam)*(1.-g);
  }
  c*=1.-.20*smoothstep(.35,1.05,length((at-.5)*vec2(1.,.9)))*(1.-.4*warm);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  // It opens from the page, where the line is going.
  float open1=smoothstep(0.,1.,shown*1.9-.9*length((at-centre)*vec2(1.,view.w/view.z))/1.15);
  gl_FragColor=vec4(light(clamp(c,0.,1.)),open1);
}`
