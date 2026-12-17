// Color values here are display-referred to match the inked skyline plate.
export const optics=`
uniform float time, aspect, width;
uniform vec3 eye;
uniform vec4 view;
uniform vec4 plate;
uniform float lens;
uniform sampler2D town, matte;
vec3 cameraSpace(vec3 p) {
  p-=eye;
  vec2 u=vec2(dot(p.xz,vec2(view.y,-view.x)),dot(p.xz,view.xy));
  return vec3(u.x,p.y*view.w+u.y*view.z,u.y*view.w-p.y*view.z);
}
vec4 clip(vec3 p){
  return vec4(2.*lens*p.x,2.*lens*aspect*p.y,1.002*p.z-.80,p.z);
}
vec2 uvPhoto(vec2 uv){
  return vec2(.5,.55)+(uv-plate.xy)*plate.zw;
}
float grain(vec2 p) {
  return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));
}
vec3 ink(vec2 uv) {
  vec2 puv=uvPhoto(uv);
  vec3 color=texture2D(town,vec2(puv.x,1.-puv.y)).rgb;
  float height=1.-smoothstep(-.13,.08,puv.y);
  color=mix(color,vec3(.025,.071,.103),height);
  color*=.81+.19*smoothstep(.1,.7,uv.x);
  return color;
}
float foreground(vec2 frag) {
  vec2 uv=uvPhoto(vec2(frag.x/width,1.-frag.y*aspect/width));
  float y=texture2D(matte,vec2(uv.x,.5)).r;
  return smoothstep(y-.003,y+.002,uv.y);
}
`
export const skyVertex=`
varying vec2 uvSky;
void main(){
  uvSky=vec2(uv.x,1.-uv.y);
  gl_Position=vec4(position.xy,.99999,1.);
}`
export const skyFragment=optics+`
varying vec2 uvSky;
void main() {
  vec3 c=ink(uvSky);
  c+=vec3(.034,.049,.050)*exp(-8.*abs(uvSky.y-plate.y))*(1.-smoothstep(25.,29.,time));
  gl_FragColor=vec4(c,1.);
}`
export const buildingVertex=optics+`
attribute vec4 wall;
attribute vec2 detail;
varying vec4 windowPos;
varying vec2 cornice;
varying float distanceIn;
void main() {
  windowPos=wall;
  cornice=detail;
  vec3 q=cameraSpace(position);
  distanceIn=q.z;
  gl_Position=clip(q);
}`
export const buildingFragment=optics+`
varying vec4 windowPos;
varying vec2 cornice;
varying float distanceIn;
void main() {
  vec2 pos=windowPos.xy, f=fract(pos);
  vec2 edge=min(pos,windowPos.zw-pos);
  float outside=min(edge.x,edge.y), stepSize=max(.0015,fwidth(pos.x)*.75);
  vec2 local=abs(f-.5);
  float shade=.9*cornice.x;
  vec3 inkBlue=vec3(.022,.058,.084);
  vec3 stone=vec3(.106,.21,.259);
  vec3 c;
  if(cornice.y<.5) {
    // Recessed casements, fluted piers and a narrow brass edge on the sill.
    float rim=max(local.x-.393,local.y-.288);
    float pier=smoothstep(.404,.42,local.x)-smoothstep(.47,.495,local.x);
    float rib=step(f.x,.5)*.12+step(.42,local.x)*.13;
    float join=step(.477,local.x)+step(.955,f.y);
    float glint=smoothstep(.10,.39,f.x)*.8+.28*step(.35,fract(f.x+f.y*.46+pos.x*.057));
    c=stone*(.61+rib+(.42*step(.5,f.x)+.15)*pier-.32*join);
    c+=vec3(.03,.047,.037)*(1.-smoothstep(.02,.04,abs(f.y-.87)));
    c=mix(c,inkBlue*glint,1.-smoothstep(-stepSize,stepSize,rim));
    c=mix(c,inkBlue,1.-smoothstep(.0,.031+stepSize,abs(rim)));
    c+=vec3(.10,.077,.045)*(1.-smoothstep(.003,.013+stepSize,abs(f.y-.776)))*step(.15,f.x)*step(f.x,.85);
    c*=.89+.11*fract(sin(floor(pos.x)+floor(pos.y)*1.5)*982.170);
  } else if(cornice.y<1.5) {
    c=stone*(.9+.34*step(.22,outside)-.2*step(.42,outside)-.09*step(f.x,.14));
  } else {
    c=stone*(.64+.22*step(.49,fract(f.x*3.))+.76*step(pos.y,.14));
  }
  c*=shade;
  c=mix(inkBlue*.5,c,smoothstep(.029,.073+stepSize,outside));
  c+=vec3(.049,.042,.026)*(1.-smoothstep(.015,.04,abs(pos.y-.112)));
  c+=.031*(grain(gl_FragCoord.xy)-.5);
  c=mix(vec3(.039,.106,.137),c,smoothstep(21.66,22.64,time));
  float fog=smoothstep(8.,172.,distanceIn);
  c=mix(c,vec3(.10,.196,.243),.43*fog);
  vec2 uv=vec2(gl_FragCoord.x/width,1.-gl_FragCoord.y*aspect/width);
  float hide=smoothstep(25.6,28.6,time)+.08*fog;
  if(hide>.012)c=mix(c,ink(uv),min(1.,hide));
  gl_FragColor=vec4(c,1.);
}`

// Heights of the near roofs in the registered 1000 x 562 painting. The
// stream passes behind each parapet, not over a silhouette of the whole city.
const roofs=[
  [0,360],[22,361],[22,397],[42,396],[42,475],[86,475],[86,395],
  [99,390],[99,377],[136,372],[144,371],[145,360],[163,359],[165,373],
  [189,375],[189,391],[201,393],[201,416],[214,420],[217,559],[234,559],
  [233,502],[250,479],[326,479],[345,516],[345,520],[374,520],[375,564],
  [422,563],[423,507],[439,498],[451,494],[451,479],[492,478],[493,499],
  [513,506],[514,563],[543,563],[547,478],[557,465],[556,433],[568,421],
  [574,420],[574,409],[619,409],[638,425],[641,474],[662,505],[662,557],
  [706,558],[703,516],[723,487],[772,488],[797,505],[797,562],[839,562],
  [846,463],[879,438],[897,437],[897,423],[947,409],[1000,413]
]
export function roofMatte(){
  const line=new Uint8Array(2048)
  let j=0
  for(let i=0;i<line.length;i++) {
    const x=(i+.5)*1000/line.length
    while(j+2<roofs.length&&roofs[j+1][0]<x)j++
    const [x0,y0]=roofs[j], [x1,y1]=roofs[j+1]
    line[i]=Math.min(255,Math.round(255*(y0+(y1-y0)*(x-x0)/Math.max(.01,x1-x0))/562.5))
  }
  return line
}