// The stage works with linear light. Film colours are display values.
export const tone=/* glsl */`
vec3 light(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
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
    sum+=lampInk[i]*max(0.,(dot(n,to)/sqrt(r2+.0001)+wrap)/(1.+wrap))*(lampAt[i].w/(lampAt[i].w+r2));
  }
  return sum;
}
// What a polished surface at p sees along r: the hall at night, and every lit
// picture in it, as soft as \`rough\`.
vec3 seen(vec3 p,vec3 r,float rough,int self){
  vec3 c=mix(vec3(.0016,.0036,.0075),vec3(.006,.0125,.024),smoothstep(-.3,.25,r.y)*smoothstep(1.1,.15,r.y))*(1.+dusk);
  // High windows on both sides let in a little of the night.
  float slit=smoothstep(.42+rough,.5,abs(r.x))*smoothstep(.18-rough*.5,.34,r.y)*smoothstep(.86+rough*.5,.6,r.y);
  c+=vec3(.012,.024,.043)*slit*(.55+.45*smoothstep(-.3,.3,sin(atan(r.x,r.z)*22.)));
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
