import {tone,noise} from '../world/glsl.ts'
import {round,band,badge} from './screen.ts'

// New Year's morning. One drawing, painted twice: in full sun, and, as a small
// map of ratios, in the blue hour. Between the two lies the light, and there is
// only one: a sun low over the roofs, seen from every place in the room through
// the same windows. Blender worked it out with solids that stand where the paint
// stands (art/ending/dawn), for nine places of the sun, and the film goes softly
// from one to the next. So wall, desk, keys and fur are lit together, and every
// shadow belongs to the thing that throws it.
export const vertexShader=/* glsl */`
varying vec2 at;
void main(){at=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy*2.,0.,1.);}`
export const motes=22
export const fragmentShader=/* glsl */`
${tone}${noise}
varying vec2 at;
uniform sampler2D sun,blue,fill,lightA,lightB,desk,tube,glass;
uniform vec4 view,art,lightBox,deskBox,tubeBox,pencil;
uniform vec4 mote[${motes}];
uniform vec3 ofA,ofB,dots[3],gleam;
uniform mat3 toPage,toDesk;
uniform vec2 centre,ray,sheetSize,thrown,pencilThrown;
uniform float upright,home,radius,pixel,shown,rise,day,gold,wakes,breath,nod,tail,ear,turn,card;
const float TAU=6.2831853;
vec4 pic(sampler2D m,vec2 p,vec4 box){vec2 q=(p-box.xy)/box.zw;return texture2D(m,vec2(q.x,1.-q.y));}
float within(vec2 p,vec4 box){vec2 a=step(box.xy,p)*step(p,box.xy+box.zw);return a.x*a.y;}
float ring(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return smoothstep(1.,.25,length(d));}
vec2 round1(vec2 p,vec2 c,float a){vec2 d=p-c;float s=sin(a),k=cos(a);return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
// He sleeps. His back rises, his head rides on his arms, the tail dreams.
vec2 asleep(vec2 p){
  float body=ring(p,vec2(800.,400.),vec2(190.,205.))*smoothstep(560.,480.,p.y),head=ring(p,vec2(690.,240.),vec2(165.,150.))*smoothstep(548.,590.,p.x+.25*(p.y-240.));
  p.y+=5.2*breath*body+2.6*nod*head;p.x-=(p.x-770.)*.013*breath*body;
  // Not the wall above the tail: the sun lies on it, and that stands still.
  float far=smoothstep(880.,960.,p.x)*smoothstep(560.,330.,p.y)*smoothstep(236.,247.,p.y);
  p=round1(p,vec2(930.,560.),-tail*far);
  p=round1(p,vec2(742.,238.),-ear*ring(p,vec2(752.,196.),vec2(44.,46.)));
  return p;
}
// Falling snow, and back where it was after one round.
float flakes(vec2 p,float size,float seed,float r0,float edge){
  float rows=floor(9.+seed*2.);vec2 q=p/size;
  q.x+=.35*sin(turn*TAU*2.+q.y*.7+seed*5.);q.y-=turn*rows;
  vec2 id=floor(q);id.y=mod(id.y,rows);
  vec2 o=vec2(hash(id+seed*31.),hash(id+seed*57.+9.))-.5;float r=r0*(.7+.6*hash(id+seed*71.));
  return step(.42,hash(id+seed*13.))*smoothstep(r,r*edge,length(fract(q)-.5-o*.6));
}
float bar(float x,float w,float soft){return smoothstep(w+soft,w-soft,abs(x));}
// From a place on the glass back to the flat page: the film's tube, undone.
vec2 flat1(vec2 g){
  float v=(g.y-220.)/102.,x=399.+(g.x-399.-5.6*v)/(1.-.034*v*v),u=(x-399.)/121.;
  return vec2(x,220.+(g.y-220.-(2.2*u*u-11.3*u))/(1.-(.065*u*u+.036*u)));
}
void main(){
  vec2 p=view.xy+at*view.zw,q=asleep(p);
  vec3 s=pic(sun,q,art).rgb,k=pic(blue,q,art).rgb*2.,b=max((s+.02)*k-.02,0.),f=pic(fill,q,art).rgb;
  // The page and the pencil, painted for lamplight. The morning colours them.
  vec4 thing=pic(desk,p,deskBox);thing.a*=within(p,deskBox);
  vec2 u=(toPage*vec3(p,1.)).xy;
  // The third dot is away until its line comes home.
  float near3=length(u-dots[2].xy)/radius;
  if(home<1.){vec4 bare=pic(desk,p+vec2(18.,-5.6),deskBox);thing=mix(thing,bare,smoothstep(1.5,1.3,near3)*(1.-home));}
  s=mix(s,min(thing.rgb*vec3(1.04,1.,.92),1.),thing.a);
  b=mix(b,thing.rgb*vec3(.66,.73,.89),thing.a);
  // How much sun is here. Each picture has three places of the sun in it.
  vec3 la=pic(lightA,q,lightBox).rgb,lb=pic(lightB,q,lightBox).rgb;
  float beam=(dot(la*la,ofA)+dot(lb*lb,ofB))*within(q,lightBox);
  // The page is a few millimetres thick, and the sun is low: it has a shadow too, and so
  // has the pencil. That lies higher, so the page's shadow does not reach over it.
  vec2 h0=smoothstep(-2.,2.,u+7.)*smoothstep(-2.,2.,sheetSize+vec2(10.,14.)-u),v=u-thrown,h1=smoothstep(-5.,5.,v+7.)*smoothstep(-5.,5.,sheetSize+vec2(10.,14.)-v);
  float ofPage=h0.x*h0.y,ofPencil=(1.-ofPage)*smoothstep(.55,.9,thing.a);
  vec2 along=pencil.zw-pencil.xy,off=u-pencil.xy;
  float turned=along.x*pencilThrown.y-along.y*pencilThrown.x,up=(off.x*pencilThrown.y-off.y*pencilThrown.x)/turned,out0=(along.x*off.y-along.y*off.x)/turned,most=min(1.,.25+up/.17);
  float under=smoothstep(-.02,.03,up)*smoothstep(1.02,.98,up)*step(0.,out0)*smoothstep(most+.12,most-.10,out0);
  beam*=1.-.85*max(h1.x*h1.y*(1.-ofPage),under)*(1.-ofPencil);
  // Snow falls outside, between the sun and the room.
  vec3 w=toDesk*vec3(p,1.);vec2 g=w.xy/w.z,out1=vec2(g.x+g.y*ray.x,g.y*ray.y);
  float table=smoothstep(4.,10.,p.y-(434.-(p.x+260.)*.1655))*smoothstep(640.,520.,p.x),side=smoothstep(960.,990.,p.x)*(1.-table);
  float snow=0.;
  if(beam>0.&&table>0.)snow+=table*(.30*flakes(out1*vec2(1.,-1.),.105,1.,.30,0.)+.22*flakes(out1*vec2(1.,-1.)+.031,.071,2.,.30,0.));
  if(beam>0.&&side>0.)snow+=side*(.30*flakes(p,64.,3.,.26,0.)+.22*flakes(p+31.,43.,4.,.28,0.));
  beam*=1.-snow;beam=mix(1.-exp(-beam*9.),sqrt(beam),.45);
  // First the blue of the windows, then what the sun gives, then what comes back from the wood.
  float sky=f.g*f.g,warm=f.r*f.r;
  vec3 A=b*b,S=s*s;
  vec3 c=A*mix(vec3(.40,.48,.76),vec3(.80,.82,.95),rise)*(.70+.62*sky);
  // Upright there is no window in the picture, so the desk has to say that there is one.
  c*=1.-.30*upright*table*day*(1.-beam);
  c+=S*vec3(1.25,.92,.62)*warm*mix(1.05,2.05,gold)*day;
  c+=S*mix(vec3(1.58,.66,.50),vec3(1.42,1.20,.90),gold)*beam*day*(1.+.10*upright);
  // Outside. The sky wakes first, and its snow never stops.
  float pane=f.b;
  if(pane>0.){
    vec3 o=mix(A*vec3(.60,.66,.94),mix(A,S,.55)*vec3(1.02,.97,.98),smoothstep(0.,1.,rise*.75+day*.25));
    float n=.55*flakes(p,31.,1.,.085,.35)+.75*flakes(p+13.,52.,2.,.075,.4)+.95*flakes(p+29.,86.,3.,.062,.45);
    o=mix(o,mix(vec3(.62,.68,.90),vec3(1.08,1.05,1.03),rise),clamp(n,0.,1.)*.9);
    c=mix(c,o,pane);
  }
  // Dust in the air shows the way of the light. All of it runs to one point far right.
  float slope=(p.y-919.)/(4073.-p.x),thin=smoothstep(-.300,-.272,slope)*smoothstep(-.120,-.160,slope)*(1.-.55*bar(slope+.2516,.0022,.003));
  c+=vec3(1.,.74,.44)*thin*exp(-max(0.,p.x+110.)*.0021)*(.062+.055*upright)*day*smoothstep(-108.,-60.,p.x);
  c=c/(1.+max(c-.54,0.)*.74);
  c=sqrt(max(c,0.));
  // The old monitor. It comes on from its middle, like somebody opening an eye.
  float gl=pic(glass,p,tubeBox).r*within(p,tubeBox);
  vec2 e=flat1(p);
  float r=length((p-vec2(399.,221.))/vec2(125.,104.));
  float on=smoothstep(0.,1.,wakes*2.-r*.95),full=smoothstep(0.,1.,wakes);
  // Read outside of the branch, or its border shows as a grey line in Safari.
  vec3 page=pic(tube,e,tubeBox).rgb;
  if(gl>0.&&wakes>0.){
    // On the test card it snows as well, inside its circle.
    float hole=smoothstep(${round[2].toFixed(1)},${(round[2]-1.5).toFixed(1)},length(e-vec2(${round[0]}.,${round[1]}.)))*smoothstep(${badge[2]}.,${badge[2]+1}.5,length(e-vec2(${badge[0]}.,${badge[1]}.)))*(step(e.y,${band[0]}.)+step(${band[1]}.,e.y));
    float n=.60*flakes(e,17.,1.,.10,.35)+.80*flakes(e+7.,27.,2.,.085,.4)+flakes(e+17.,41.,3.,.075,.45);
    page=mix(page,vec3(1.,.985,.96),clamp(n,0.,1.)*hole*.92*card);
    // Never finer than the screen can show.
    float lines=1.-mix(.075,.03,smoothstep(.55,1.1,pixel))*(.5+.5*cos(e.y*TAU/max(1.9,3.7*pixel)));
    page*=lines*(1.-.17*r*r)*(1.+.012*sin(turn*TAU*23.));
    page=mix(page*vec3(.80,.93,1.10),page,smoothstep(.2,1.,wakes));
    c=mix(c,c*.30+page*.92*mix(.55,1.,full),gl*on);
  }
  // Its light on the keys, on his cheek, on the page.
  vec2 d=p-vec2(404.,318.);
  float spill=exp(-dot(d*vec2(.0046,.0062),d*vec2(.0046,.0062)))*(1.-gl)*(.30+.70*smoothstep(330.,400.,p.y)+.55*smoothstep(545.,575.,p.x)*smoothstep(120.,190.,p.y));
  c+=c*vec3(.66,.80,1.02)*spill*full*.42*(1.-.55*day);
  float led=length(p-vec2(467.,351.3));
  c=mix(c,vec3(.62,1.,.70),smoothstep(2.6,1.7,led)*smoothstep(0.,.05,wakes)*.9);
  c+=vec3(.12,.42,.18)*exp(-led*led*.018)*smoothstep(0.,.05,wakes)*.6;
  // Three dots: each lights up as the shadow leaves it.
  for(int i=0;i<3;i++){
    vec2 w1=(u-dots[i].xy)/radius;float l=length(w1),h=gleam[i];
    c+=vec3(1.,.25,.12)*h*(.75*exp(-l*l*1.1)+.24*exp(-l*l*.12))*step(.001,h);
  }
  // Motes, only where there is sun. index.ts lets them drift.
  if(day>0.){
    float dust=0.;
    for(int i=0;i<${motes};i++){vec2 d1=(p-mote[i].xy)*mote[i].z;float l=dot(d1,d1);if(l<9.)dust+=exp(-l)*mote[i].w;}
    c+=vec3(1.,.86,.62)*dust*.62*day*(.35+.65*beam)*(1.-gl);
  }
  c*=1.-.17*smoothstep(.40,1.05,length((at-.5)*vec2(1.,.9)))*(1.-.4*day);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  // It opens from the page, where the line is going.
  float open1=smoothstep(0.,1.,shown*1.9-.9*length((at-centre)*vec2(1.,view.w/view.z))/1.15);
  gl_FragColor=vec4(light(clamp(c,0.,1.)),open1);
}`
