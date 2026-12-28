// The stage works with linear light. Film colours are display values.
export const tone=/* glsl */`
vec3 light(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,0.),vec3(2.4)),step(.04045,c));}
vec3 display(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`
export const noise=/* glsl */`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float value(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*value(p);p=p*2.03+17.7;a*=.5;}return s;}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float cloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=vec4(hash3(i),hash3(i+vec3(1.,0.,0.)),hash3(i+vec3(0.,1.,0.)),hash3(i+vec3(1.,1.,0.)));
  vec4 b=vec4(hash3(i+vec3(0.,0.,1.)),hash3(i+vec3(1.,0.,1.)),hash3(i+vec3(0.,1.,1.)),hash3(i+vec3(1.)));
  a=mix(a,b,f.z);a.xy=mix(a.xz,a.yw,f.x);return mix(a.x,a.y,f.y);}`

// Up to six lit pictures and four small lamps. A picture is kept as eight by
// four colours, so that its light has the colours of the side it comes from.
export const panels=6,lamps=4
export const lit=/* glsl */`
#define PANELS ${panels}
#define LAMPS ${lamps}
uniform int panelCount;
uniform vec4 panelAt[PANELS];
uniform vec4 panelU[PANELS];
uniform vec4 panelV[PANELS];
uniform sampler2D panelInk;
uniform vec4 lampAt[LAMPS];
uniform vec3 lampInk[LAMPS];
uniform float dusk;
vec3 inkOf(int i,vec2 uv){
  uv=clamp(uv,vec2(.0625,.125),vec2(.9375,.875));
  return textureLod(panelInk,vec2(uv.x,(float(i)+uv.y)/float(PANELS)),0.).rgb;
}
// Tall windows stand 13.2 m to the left and the right, one between each two
// pillars: 1 inside such a window, 0 beside it. grid is how much of the bars
// can still be told apart.
const float WALL=13.2,SPRING=17.,HALF=1.6;
float windowAt(vec2 zy,float soft,float grid){
  float x=(fract(zy.x/6.4)-.5)*6.4,arch=zy.y<SPRING?abs(x)-HALF:length(vec2(x,zy.y-SPRING))-HALF;
  vec2 bar=abs(fract(vec2(x/1.0667+.5,(zy.y-1.1)/1.59))-.5)*vec2(1.0667,1.59);
  float bars=max(smoothstep(.045+soft,.045-soft*.5,.5333-bar.x),smoothstep(.045+soft,.045-soft*.5,.795-bar.y));
  return smoothstep(soft,-soft,arch)*smoothstep(1.1-soft,1.1+soft,zy.y)*(1.-.9*grid*bars);
}
// The moon stands behind the windows on the right, a little ahead of us: its
// light comes through them in long beams. Clouds and curtains: not every window
// lets the same amount through.
const vec3 moonward=vec3(.6923,.5192,-.5012),moonInk=vec3(.30,.50,.80);
float moonAt(vec3 p,float soft){
  float s=(WALL-p.x)/moonward.x;
  vec2 q=p.zy+moonward.zy*s;
  float cell=floor(q.x/6.4),open1=.012+.988*smoothstep(.62,.9,sin(cell*2.1+2.2));
  return step(0.,s)*open1*windowAt(q,soft,smoothstep(.4,.1,soft))*max(0.,1.-dusk);
}
// The same windows in a mirror: from p along r. It glides as we walk.
vec3 windowIn(vec3 p,vec3 r,float rough){
  float side=r.x<0.?-1.:1.,k=(side*WALL-p.x)/(abs(r.x)<.02?side*.02:r.x);
  vec2 q=p.zy+r.zy*k;float soft=.06+rough*k*.5;
  float cell=floor(q.x/6.4);
  return mix(vec3(.10,.19,.32),vec3(.05,.10,.20),smoothstep(1.,16.,q.y))*(side>0.?1.2+4.5*smoothstep(.62,.9,sin(cell*2.1+2.2)):.8)
    *windowAt(q,soft,smoothstep(.5,.1,soft))*exp(-k*.022)*(1.+dusk*3.);
}
// Light that arrives at p, on a surface facing n. \`wrap\` 1 is haze or fur.
vec3 lightAt(vec3 p,vec3 n,float wrap){
  vec3 sum=vec3(0.);
  for(int i=0;i<panelCount;i++){
    vec3 d=p-panelAt[i].xyz;
    vec2 at=vec2(dot(d,panelU[i].xyz),dot(d,panelV[i].xyz)),half2=vec2(panelU[i].w,panelV[i].w);
    float z=dot(d,cross(panelU[i].xyz,panelV[i].xyz));
    // From near, only the closest part of the picture counts, from afar all.
    float far=clamp(length(d)/(half2.x*3.5),0.,1.);
    vec2 q=clamp(at,-half2,half2)*(1.-far*.7);
    vec3 to=panelU[i].xyz*(q.x-at.x)+panelV[i].xyz*(q.y-at.y)-cross(panelU[i].xyz,panelV[i].xyz)*z;
    float r2=dot(to,to)+.02,r=sqrt(r2),area=half2.x*half2.y*4.;
    float cast1=(abs(z)+.06)/r*(z>0.?1.:.42);
    float take=max(0.,(dot(n,to/r)+wrap)/(1.+wrap));
    sum+=inkOf(i,q/half2*.5+.5)*(area/(area+9.*r2)*2.2*cast1*take);
  }
  for(int i=0;i<LAMPS;i++){
    vec3 to=lampAt[i].xyz-p;float r2=dot(to,to);
    float near1=lampAt[i].w/(lampAt[i].w+r2);sum+=lampInk[i]*max(0.,(dot(n,to)/sqrt(r2+.0001)+wrap)/(1.+wrap))*near1*near1;
  }
  return sum;
}
// What a polished surface at p sees along r: the hall at night, and every lit
// picture in it, as soft as \`rough\`.
vec3 seen(vec3 p,vec3 r,float rough,int self){
  vec3 c=mix(vec3(.0008,.0018,.0038),vec3(.003,.0065,.013),smoothstep(-.3,.25,r.y)*smoothstep(1.1,.15,r.y))*(1.+dusk);
  c+=windowIn(p,r,rough);
  for(int i=0;i<panelCount;i++){
    if(i==self)continue;
    vec3 n=cross(panelU[i].xyz,panelV[i].xyz),d=panelAt[i].xyz-p;
    float slope=dot(r,n),k=dot(d,n)/(abs(slope)<.0001?.0001:slope);
    if(k<=0.)continue;
    vec3 at=r*k-d;
    vec2 q=vec2(dot(at,panelU[i].xyz)/panelU[i].w,dot(at,panelV[i].xyz)/panelV[i].w);
    float soft=rough*k/panelV[i].w+.02;
    vec2 e=smoothstep(1.+soft,1.-soft,abs(q));
    c+=inkOf(i,q*.5+.5)*e.x*e.y*(slope<0.?1.:.4)/(1.+soft*soft*3.);
  }
  for(int i=0;i<LAMPS;i++){
    vec3 to=normalize(lampAt[i].xyz-p);
    c+=lampInk[i]*pow(max(0.,dot(r,to)),mix(900.,14.,sqrt(rough)))*mix(3.,.2,sqrt(rough));
  }
  return c;
}`

// A lit picture throws itself on the floor before it, the way a church window
// does when the sun stands behind it.
export const thrown=/* glsl */`
uniform sampler2D panelCast;
vec3 castAt(vec3 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<panelCount;i++){
    vec3 u=panelU[i].xyz,v=panelV[i].xyz,n=cross(u,v),d=p-panelAt[i].xyz;
    float before=dot(d,n);
    if(before<.02||before>7.||abs(v.y)<.7)continue;
    // Towards the light: behind the glass and above it.
    vec3 to=normalize(-n*.66+vec3(0.,.75,0.));float k=before/max(.1,-dot(to,n));
    vec3 at=d+to*k;vec2 half2=vec2(panelU[i].w,panelV[i].w),q=vec2(dot(at,u),dot(at,v))/half2,soft=(.03+.10*k)/half2;
    vec2 e=smoothstep(1.+soft,1.-soft,abs(q));
    if(e.x*e.y<=0.)continue;
    vec2 uv=q*.5+.5,o=soft*.30;vec3 c=vec3(0.);
    for(int j=0;j<5;j++){
      vec2 s=clamp(uv+o*vec2(j==1?1.:j==2?-1.:0.,j==3?1.:j==4?-1.:0.),.01,.99);
      c+=textureLod(panelCast,vec2(s.x,(float(i)+s.y)/float(PANELS)),0.).rgb;
    }
    sum+=c*.2*e.x*e.y/(1.+k*k*.10);
  }
  return sum;
}`
