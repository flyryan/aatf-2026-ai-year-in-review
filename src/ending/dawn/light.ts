import {tone,noise} from '../world/glsl.ts'
import {round,band,badge} from './screen.ts'
import {bars,glass,seen} from './place.ts'

// New Year's morning. The empty room and he asleep in it are two layers, each painted
// twice: in full sun and in the blue hour. Between the two lies the light, and there is
// only one: a sun low over the roofs, outside the window behind his back. Blender worked
// it out with solids that stand where the paint stands (art/ending/dawn), for nine places
// of the sun, and the film goes softly from one to the next. So desk, page, keys and fur
// are lit together, and every shadow belongs to the thing that throws it.
export const vertexShader=/* glsl */`
varying vec2 at;
void main(){at=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy*2.,0.,1.);}`
export const motes=22
export const fragmentShader=/* glsl */`
${tone}${noise}
varying vec2 at;
uniform sampler2D sun,blue,fill,lightA,lightB,sheet,tube,glass,him;
uniform vec4 view,art,lightBox,sheetBox,tubeBox,himBox,pencil;
uniform vec4 mote[${motes}];
uniform vec3 ofA,ofB,dots[3],gleam;
uniform mat3 toPage,toDesk,toWindow;
uniform vec2 centre,ray,sheetSize,thrown,pencilThrown;
uniform float home,radius,pixel,shown,rise,day,gold,wakes,breath,nod,tail,ear,turn,card;
const float TAU=6.2831853;
vec4 pic(sampler2D m,vec2 p,vec4 box){vec2 q=(p-box.xy)/box.zw;return texture2D(m,vec2(q.x,1.-q.y));}
float within(vec2 p,vec4 box){vec2 a=step(box.xy,p)*step(p,box.xy+box.zw);return a.x*a.y;}
float rect(vec2 p,vec4 r,float soft){vec2 a=smoothstep(-soft,soft,p-r.xy)*smoothstep(-soft,soft,r.zw-p);return a.x*a.y;}
float ring(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return smoothstep(1.,.25,length(d));}
vec2 round1(vec2 p,vec2 c,float a){vec2 d=p-c;float s=sin(a),k=cos(a);return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
// He sleeps. His back rises, his head rides on his arms, the tail dreams.
vec2 asleep(vec2 p){
  float body=ring(p,vec2(800.,400.),vec2(190.,205.))*smoothstep(560.,480.,p.y),head=ring(p,vec2(690.,240.),vec2(165.,150.))*smoothstep(548.,590.,p.x+.25*(p.y-240.));
  p.y+=5.2*breath*body+2.6*nod*head;p.x-=(p.x-770.)*.013*breath*body;
  p=round1(p,vec2(930.,560.),-tail*smoothstep(880.,960.,p.x)*smoothstep(560.,330.,p.y));
  p=round1(p,vec2(742.,238.),-ear*ring(p,vec2(752.,196.),vec2(44.,46.)));
  return p;
}
// One quarter of his picture: 0,0 is in the sun, 1,0 in the shade, 0,1 his shape, 1,1 the glow.
vec3 he(vec2 q,vec2 which){vec2 u=clamp((q-himBox.xy)/himBox.zw,.0015,.9985);return texture2D(him,vec2((u.x+which.x)*.5,1.-(u.y+which.y)*.5)).rgb;}
// Falling snow, and back where it was after one round.
float flakes(vec2 p,float size,float seed,float r0,float edge){
  float rows=floor(9.+seed*2.);vec2 q=p/size;
  q.x+=.35*sin(turn*TAU*2.+q.y*.7+seed*5.);q.y-=turn*rows;
  vec2 id=floor(q);id.y=mod(id.y,rows);
  vec2 o=vec2(hash(id+seed*31.),hash(id+seed*57.+9.))-.5;float r=r0*(.7+.6*hash(id+seed*71.));
  return step(.42,hash(id+seed*13.))*smoothstep(r,r*edge,length(fract(q)-.5-o*.6));
}
float bar(float x,float w,float soft){return smoothstep(w+soft,w-soft,abs(x));}
// Where one looks out, on the plane of the window, in metres. The e is one pixel there.
float pane(vec2 g,float e){
  vec2 a=smoothstep(-e,e,g-vec2(${glass[0].toFixed(4)},${glass[2].toFixed(4)}))*smoothstep(-e,e,vec2(${glass[1].toFixed(4)},${glass[3].toFixed(4)})-g);
  return a.x*a.y${bars.map(([k,c,t])=>`*(1.-bar(g.${k?'y':'x'}-${c<0?`(${c.toFixed(4)})`:c.toFixed(4)},${(t/2).toFixed(4)},e))`).join('')};
}
// The air between the eye and what it sees: how many metres of it lie in the sun. The way
// back to the sun runs through the window at a+b*t, and what stands in the window is dark.
vec2 span(float a,float b,float lo,float hi){vec2 t=(vec2(lo,hi)-a)/b;return vec2(min(t.x,t.y),max(t.x,t.y));}
float air(vec2 p,float far){
  vec3 d=vec3(${seen.right[0]}*(p.x-${seen.cx}.)/${seen.f}.+${seen.ahead[0]},${seen.right[1]}*(p.x-${seen.cx}.)/${seen.f}.+${seen.ahead[1]},-(p.y-${seen.horizon})/${seen.f}.);
  vec2 a=vec2(${seen.eye[1]},${seen.eye[2]})+${seen.pane.toFixed(4)}*ray,b=d.yz-d.x*ray;b+=step(abs(b),vec2(1e-4))*2e-4;
  // The desk ends the look, or a wall.
  if(d.z<0.)far=min(far,-${seen.eye[2]}/d.z);
  far=min(far,min(d.y>0.?-${seen.eye[1]<0?`(${seen.eye[1]})`:seen.eye[1]}/d.y:9.,d.x>0.?${seen.wall.toFixed(4)}/d.x:9.));
  vec2 y=span(a.x,b.x,${glass[0].toFixed(4)},${glass[1].toFixed(4)}),z=span(a.y,b.y,${glass[2].toFixed(4)},${glass[3].toFixed(4)}),t=vec2(max(0.,max(y.x,z.x)),min(far,min(y.y,z.y)));
  float sum=max(0.,t.y-t.x);
  if(sum>0.){
    vec2 k;
    ${bars.map(([k,c,t])=>`k=span(a.${k?'y':'x'},b.${k?'y':'x'},${(c-t/2).toFixed(4)},${(c+t/2).toFixed(4)});sum-=max(0.,min(k.y,t.y)-max(k.x,t.x));`).join('\n    ')}
  }
  return max(0.,sum);
}
// First the blue of the window, then what the sun gives, then what comes back from the wood.
vec3 lit(vec3 s,vec3 b,vec3 f,float beam){
  vec3 S=s*s;float sky=f.g*f.g,warm=f.r*f.r;
  vec3 c=b*b*mix(vec3(.40,.48,.76),vec3(.80,.82,.95),rise)*(.70+.62*sky)*(1.-.16*day);
  c+=S*vec3(1.42,.98,.46)*warm*mix(1.6,6.4,gold)*day;
  return c+S*mix(vec3(1.58,.66,.50),vec3(1.42,1.20,.90),gold)*beam*day*1.10;
}
float sunny(vec2 p){
  vec3 a=pic(lightA,p,lightBox).rgb,b=pic(lightB,p,lightBox).rgb;
  return (dot(a*a,ofA)+dot(b*b,ofB))*within(p,lightBox);
}
float eased(float beam){return mix(1.-exp(-beam*9.),sqrt(beam),.45);}
// From a place on the glass back to the flat page: the film's tube, undone.
vec2 flat1(vec2 g){
  float v=(g.y-220.)/102.,x=399.+(g.x-399.-5.6*v)/(1.-.034*v*v),u=(x-399.)/121.;
  return vec2(x,220.+(g.y-220.-(2.2*u*u-11.3*u))/(1.-(.065*u*u+.036*u)));
}
void main(){
  vec2 p=view.xy+at*view.zw,q=asleep(p);
  // He first. All pictures are read outside of the branches: a border in between would
  // show as a grey line in Safari.
  vec3 hs=he(q,vec2(0.)),hb=he(q,vec2(1.,0.)),hf=pic(fill,q,art).rgb;float glow=he(q,vec2(1.)).g,hl=sunny(q);
  float he1=he(q,vec2(0.,1.)).g*step(himBox.x,q.x)*step(himBox.y,q.y)*step(q.y,himBox.y+himBox.w);
  vec3 s=pic(sun,p,art).rgb,k=pic(blue,p,art).rgb*2.,b=max((s+.02)*k-.02,0.),f=pic(fill,p,art).rgb;
  float beam=sunny(p);
  // The page and the pencil, painted for lamplight. The morning colours them.
  vec3 u3=toPage*vec3(p,1.);vec2 u=u3.xy/(u3.z==0.?1e-6:u3.z);
  vec4 thing=pic(sheet,u,sheetBox);thing.a*=within(u,sheetBox)*step(0.,u3.z);
  // The third dot is away until its line comes home.
  float near3=length(u-dots[2].xy)/radius;
  if(home<1.){vec4 bare=pic(sheet,u+vec2(4.*radius,0.),sheetBox);thing=mix(thing,bare,smoothstep(1.5,1.3,near3)*(1.-home));}
  s=mix(s,min(thing.rgb*vec3(1.04,1.,.92),1.),thing.a);
  b=mix(b,thing.rgb*vec3(.66,.73,.89)*(1.-.13*day),thing.a);
  // The pad is a few millimetres thick, and the sun is low: it has a shadow too. The leaf
  // comes down from its edge to the desk and is as thin as paper. The pencil lies on it.
  vec4 pad=vec4(-7.,-7.,sheetSize+vec2(10.,14.)),leaf=vec4(-sheetSize.x,0.,0.,sheetSize.y);
  float ofPage=max(rect(u,pad,2.),rect(u,leaf,1.5)),fold=smoothstep(-56.,-4.,u.x)*step(u.x,0.)*ofPage;
  vec2 along=pencil.zw-pencil.xy,off=u-pencil.xy;
  float ofPencil=smoothstep(.10,.22,thing.r-thing.g)*smoothstep(26.,20.,abs(along.x*off.y-along.y*off.x)/length(along))*step(u.x,0.);
  float turned=along.x*pencilThrown.y-along.y*pencilThrown.x,up=(off.x*pencilThrown.y-off.y*pencilThrown.x)/turned,out0=(along.x*off.y-along.y*off.x)/turned,most=min(1.,.25+up/.17);
  float under=smoothstep(-.02,.03,up)*smoothstep(1.02,.98,up)*step(0.,out0)*smoothstep(most+.12,most-.10,out0);
  beam*=(1.-.96*max(max(rect(u-thrown,pad,5.),.8*rect(u-.25*thrown,leaf,3.))*(1.-ofPage),under)*(1.-ofPencil))*(1.-.6*fold*(1.-ofPencil));
  // The snow that falls outside the window throws its shadows in here: from a place on the
  // desk to the one in the window through which the sun reaches it.
  vec3 w=toDesk*vec3(p,1.);vec2 g=w.xy/w.z;
  if(beam>0.&&w.z>0.&&g.y>-.80){
    vec2 y=(g.yy*vec2(1.,0.)+(${seen.pane.toFixed(4)}-g.x)*ray)*vec2(1.,-1.);
    beam*=1.-.34*flakes(y,.105,3.,.30,0.)-.24*flakes(y+.031,.071,2.,.30,0.);
  }
  vec3 c=lit(s,b,f,eased(beam));
  // Outside. The sky wakes first, the snow never stops, and the sun is up there to the right,
  // just out of the picture.
  vec3 o3=toWindow*vec3(p,1.);vec2 o=o3.xy/o3.z;
  float open0=o3.z>0.?pane(o,pixel*.6/(${seen.f}.*o3.z)):0.;
  if(open0>0.){
    vec3 A=b*b,S=s*s,d=mix(A*vec3(.60,.66,.94),mix(A,S,.55)*vec3(1.02,.97,.98),smoothstep(0.,1.,rise*.75+day*.25));
    float near=exp(-length(p-vec2(${seen.sun[0]}.,${seen.sun[1]}.))/360.)*day;
    d=mix(d,mix(vec3(1.05,.52,.34),vec3(1.9,1.42,.72),gold),min(.8,near*3.4)*mix(.35,1.,smoothstep(.25,.70,S.r)));
    d+=vec3(1.,.66,.36)*exp(-length(p-vec2(${seen.sun[0]}.,${seen.sun[1]}.))/420.)*day*mix(1.2,2.2,gold);
    vec2 y=o*vec2(1.,-1.);
    float n=.55*flakes(y,.045,1.,.085,.35)+.75*flakes(y+.031,.071,2.,.075,.4)+.95*flakes(y,.105,3.,.062,.45);
    d=mix(d,mix(vec3(.62,.68,.90),vec3(1.10,1.05,1.0),rise),clamp(n,0.,1.)*.9);
    c=mix(c,d,open0);
  }
  if(he1>0.){
    vec3 h=lit(hs,hb,hf,eased(hl));
    // Fur against the light: cool while there is only sky, then gold.
    h+=glow*(vec3(.26,.32,.50)*rise*(1.-.7*day)+mix(vec3(1.9,.80,.42),vec3(3.0,1.9,.90),gold)*day);
    c=mix(c,h,he1);
  }
  // Dust in the air shows the way of the light, from the window to the desk, with every bar in it.
  float shaft=day>0.?air(p,mix(9.,1.22,he1)):0.;
  c+=vec3(1.,.70,.36)*shaft*mix(.022,.034,gold)*day*(1.-.6*he1);
  c=c/(1.+max(c-.54,0.)*.74);
  c=sqrt(max(c,0.));
  // The old monitor. It comes on from its middle, like somebody opening an eye.
  float gl=pic(glass,p,tubeBox).r*within(p,tubeBox)*(1.-he1);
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
  float spill=exp(-dot(d*vec2(.0046,.0062),d*vec2(.0046,.0062)))*(1.-gl)*(1.-open0)*(.30+.70*smoothstep(330.,400.,p.y)+.55*he1);
  c+=c*vec3(.66,.80,1.02)*spill*full*.42*(1.-.55*day);
  float led=length(p-vec2(467.,351.3));
  c=mix(c,vec3(.62,1.,.70),smoothstep(2.6,1.7,led)*smoothstep(0.,.05,wakes)*.9);
  c+=vec3(.12,.42,.18)*exp(-led*led*.018)*smoothstep(0.,.05,wakes)*.6;
  // Three dots: each lights up as the shadow leaves it.
  for(int i=0;i<3;i++){
    vec2 w1=(u-dots[i].xy)/radius;float l=length(w1),h=gleam[i];
    c+=vec3(1.,.25,.12)*h*(1.-he1)*step(0.,u3.z)*(.75*exp(-l*l*1.1)+.24*exp(-l*l*.12))*step(.001,h);
  }
  // Motes, only where the air is in the sun. index.ts lets them drift.
  if(day>0.){
    float dust=0.;
    for(int i=0;i<${motes};i++){vec2 d1=(p-mote[i].xy)*mote[i].z;float l=dot(d1,d1);if(l<9.)dust+=exp(-l)*mote[i].w;}
    c+=vec3(1.,.86,.62)*dust*.66*day*min(1.,shaft*2.4)*(1.-gl);
  }
  c*=1.-.17*smoothstep(.40,1.05,length((at-.5)*vec2(1.,.9)))*(1.-.4*day);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  // It opens from the page, where the line is going.
  float open1=smoothstep(0.,1.,shown*1.9-.9*length((at-centre)*vec2(1.,view.w/view.z))/1.15);
  gl_FragColor=vec4(light(clamp(c,0.,1.)),open1);
}`
