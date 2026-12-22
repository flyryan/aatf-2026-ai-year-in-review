// The strip, its two rotating shafts and the housing all share these
// lights. Only the centre frame is live. As it slips off the platen,
// the emulsion picks up the longer reflections at the bends.
export const vertexShader=/* glsl */`
attribute vec4 pigment;
attribute vec3 detail;
varying vec4 surface;
varying vec2 along;
varying float tag;
varying vec3 vN;
varying vec3 pos;
void main(){
  surface=pigment;
  tag=detail.z;
  along=detail.xy;
  pos=(modelMatrix*vec4(position,1.)).xyz;
  vN=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`

export const fragmentShader=/* glsl */`
uniform sampler2D live;
uniform sampler2D indexPrint;
uniform sampler2D edges;
uniform sampler2D intaglio;
uniform sampler2D broadsheet;
uniform float lensFocus;
uniform float scan;
uniform sampler2D grain;
uniform float travel;
uniform float shutter;
uniform float extent;
uniform float row;
uniform float tall;
uniform float pull;
uniform float looping;
varying vec4 surface;
varying vec2 along;
varying vec3 vN;
varying vec3 pos;
varying float tag;
const vec3 bulb=vec3(1.,.594,.219);
const vec3 cold=vec3(.266,.786,1.);

float box(vec2 p,vec2 b,float r){
  vec2 d=abs(p)-b+r;
  return min(max(d.x,d.y),0.)+length(max(d,0.))-r;
}
float glint(vec3 r,vec3 source,float n){
  return pow(max(0.,dot(r,normalize(source))),n);
}
float sq(float t){return t*t;}

vec3 diffuser(float x){
  return vec3(1.,.816,.604)*(.831-.388*smoothstep(1.2,3.62,abs(x)));
}
vec3 metal(vec3 n,vec3 eye,vec3 spec){
  float edge=1.-abs(dot(n,eye));
  float bevel=min(min(along.x,1.-along.x),min(along.y,1.-along.y));
  float a=max(0.,dot(n,normalize(vec3(-.48,1.3,.5))));
  float b=max(0.,dot(n,normalize(vec3(1.3,-1.7,.58))));
  float warm=glint(spec,vec3(-.4,.8,.67),12.);
  float cool=glint(spec,vec3(.6,.29,1.),8.);
  vec3 pigment=surface.rgb*(.308+.86*a+.385*b);
  float far=abs(pos.x);
  float z=pos.z;
  float brush=texture2D(grain,pos.xy*vec2(.071,.89)).r-.5;
  float shine=step(.5,surface.w);
  pigment*=.977+.089*brush;
  pigment+=shine*(warm*bulb*.19+cool*cold*.232);
  pigment+=edge*edge*(bulb*.105+.067*cold);
  pigment+=.276*max(0.,(1.-smoothstep(.01,.037,bevel)))*a*shine;
  pigment*=.74+.26*smoothstep(.005,.008,bevel);
  pigment*=.81+.19*smoothstep(-1.1,-.29,z);
  float beam=exp(-.306*sq(far)-.48*sq(abs(pos.y)-extent));
  pigment+=.13*beam*bulb;
  // The opal window, three pilot jewels and the blue glass faceplate.
  if(surface.w>1.5&&surface.w<2.5){
    pigment=surface.rgb*vec3(1.57,1.41,1.24);
    pigment+=pow(max(0.,dot(n,normalize(vec3(-.24,.17,1.)))),24.)*.37;
  }
  if(tag>.5)pigment=diffuser(pos.x);
  if(surface.w>2.5)pigment+=.817*beam*bulb+.186*cold;
  float v=abs(abs(pos.y)-extent-1.77);
  pigment+=.187*exp(-3.2*length(vec2(pos.x,v)))*cold;
  return pigment;
}
vec3 exposure(float number,vec2 st){
  vec2 uv=mix(vec2(st.x,1.-st.y),st.yx,tall);
  vec2 guard=vec2(.0028,.0032);
  vec2 scale=vec2(16./9.,9./16.);
  float ratio=mix(3.884/(2.*extent),2.*extent/3.884,tall);
  float crop=ratio/mix(scale.x,scale.y,tall);
  vec2 dxy=min(vec2(1.),vec2(crop,1./crop));
  vec2 exposed=clamp(.5+dxy*(uv-.5),guard,1.-guard);
  float stamp=number<0.?0.:min(number,5.);
  // The opening photogram shares an exact pixel grid with the desk,
  // including on the very first frame of the dolly.
  if(looping>.5&&number>=6.)stamp=mod(number,6.);
  vec3 printed=textureGrad(indexPrint,(exposed+vec2(mod(stamp,3.),floor(stamp/3.)))/vec2(3.,2.),
              dFdx(uv)*dxy/vec2(3.,2.),dFdy(uv)*dxy/vec2(3.,2.)).rgb;
  vec3 desk=textureGrad(live,uv,dFdx(uv),dFdy(uv)).rgb;
  vec3 c=number==0.||(looping>.5&&number==6.)?desk:printed;
  // The first page of the archive is an 1874 plate of a humpback
  // and a minke. The next photogram would be an enlarged detail.
  vec2 boxSize=min(vec2(1.),vec2(1.45/ratio,ratio/1.45));
  vec2 page=(uv-.5)/boxSize;
  if(number>=7.)page=page*.536+vec2(-.108,-.16);
  vec3 paper=texture2D(intaglio,clamp(page+.5,.0,1.)).rgb;
  if(looping<.5&&number>=6.){
    float matte=1.-smoothstep(.498,.501,max(abs(page.x),abs(page.y)));
    c=mix(vec3(.137,.113,.109),paper*vec3(1.14,1.09,1.015),matte);
  }
  if(lensFocus>=0.&&number>=8.){
    vec2 p=vec2(clamp(uv,vec2(.0),vec2(1.)));
    vec2 cell=vec2(mod(number-8.,2.),floor(mod(number-8.,4.)*.5));
    vec2 offset=(cell+.008+.984*p)*.5;
    // The optical gate hunts briefly for focus, then reads downward
    // through the fixed frame. Bilinear mip sampling blurs only the ink.
    float footprint=max(length(dFdx(offset)),length(dFdy(offset)));
    float lod=log2(max(1.,footprint*1820.+lensFocus*17.));
    vec3 printColor=textureLod(broadsheet,offset,lod).rgb;
    float beam=exp(-sq(22.*(uv.y-scan)));
    c=printColor*(.86+.157*smoothstep(-.01,.03,scan-uv.y))
        +beam*(.18*cold+.04);
  }
  return c;
}
vec3 film(vec3 spec){
  float u=along.x+travel;
  float v=along.y;
  float f=floor(u*.25+.5);
  vec2 gate=vec2(u-4.*f,v);
  vec2 st=(gate/vec2(3.884,extent*2.))+.5;
  float edge=abs(v)-extent;
  vec2 perf=vec2(mod(u,.5)-.25,abs(v)-row);
  float d=box(perf,vec2(.151,.105),.034);
  float frame=box(gate,vec2(1.942,extent),.039*pull);
  float feather=mix(.00004,.004,smoothstep(0.,.08,pull));
  float exposed=1.-smoothstep(-feather,feather,frame);
  vec3 c=exposure(f,st);
  // Print marks are physical on the moving stock, independent of the
  // camera. Only the sprocket holes expose the brass and lamps behind.
  vec2 label=vec2(st.x,(edge-.014)/.134);
  if(v>0.)label.y=1.-label.y;
  float ink=texture2D(edges,vec2(label.x,(mod(f+2.+(v<0.?8.:0.),16.)+
                               clamp(label.y,0.,1.))*.0625)).r;
  float flecks=texture2D(grain,vec2(u*.64,v*.87)).r-.5;
  float warp=smoothstep(3.17,5.391,abs(pos.x));
  vec3 acetate=vec3(.069,.04,.052)+.041*bulb*max(0.,.7-edge);
  acetate+=.14*bulb*exp(-17.*abs(edge-.281));
  acetate+=.026*flecks;
  acetate+=vec3(.77,.429,.15)*ink*step(.007,label.y)*step(label.y,.993);
  acetate+=.22*bulb*exp(-78.*abs(edge-.427));
  acetate+=.746*bulb*exp(-188.*abs(d))*max(.2,1.-7.*shutter);
  acetate+=.396*bulb*exp(-127.*abs(frame-.011));
  c=mix(acetate,c,exposed);
  float light=1.-.21*smoothstep(.84,3.513,abs(pos.x));
  float warm=exp(-1.32*sq(pos.x+.39+.25*pos.y));
  c*=mix(vec3(1.),vec3(1.014,1.,.983)*light,pull);
  c+=pull*(bulb*.052*warm+flecks*.016);
  c*=1.-.552*warp;
  c+=warp*(.172*cold+.054*bulb);
  c+=glint(spec,vec3(.463,.26,.7),23.)*vec3(.123,.173,.24)*pull;
  c+=glint(spec,vec3(-.431,.2,.91),49.)*vec3(.321,.283,.147)*pull;
  // A narrow simulated shutter along the direction of travel. Soften
  // the moving perforations over the diffuser only. The solid brass
  // teeth still pass through unoccluded at both ends.
  float fade=(1.-smoothstep(3.27,3.54,abs(pos.x)));
  float span=.004+shutter*fade*.996*smoothstep(.052,.109,abs(perf.x));
  float opacity=max(smoothstep(-span,span,d),smoothstep(.098,.109,abs(perf.y)));
  if(opacity<.005)discard;
  if(fade>0.)c=mix(diffuser(pos.x),c,opacity);
  return c;
}
void main(){
  vec3 n=normalize(vN);
  vec3 eye=normalize(cameraPosition-pos);
  if(dot(n,eye)<0.)n=-n;
  vec3 spec=reflect(-eye,n);
  vec3 c;
  float coc=0.;
  if(surface.w>4.5){
    vec2 uv=pos.xy;
    float curl=texture2D(grain,uv*.047).r;
    float grainA=texture2D(grain,uv*vec2(.032,.457)+curl*.39).r;
    float knot=texture2D(grain,uv*vec2(.011,.063)+curl*.05).r;
    float whorl=cos(28.*uv.y+4.*curl+6.*knot);
    float desk=grainA*.056+knot*.16+.039*whorl;
    float lamp=exp(-.063*sq(uv.x+6.)-.083*sq(uv.y-4.));
    vec3 light=mix(vec3(.4,.36,.43),vec3(1.05,.95,.86),lamp);
    float gap=max(abs(uv.x)-6.98,abs(uv.y)-extent-3.48);
    c=surface.rgb*(.61+desk)*light*(.34+.66*smoothstep(-.031,.912,gap));
    coc=.99;
  }else if(surface.w>3.5)c=film(spec);
  else{
    c=metal(n,eye,spec);
    coc=smoothstep(.49,2.,abs(pos.z)+.1*abs(pos.x));
  }
  gl_FragColor=vec4(c,coc);
}`
