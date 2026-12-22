import {lantern,piers} from './arcade.ts'

// The colour functions here take and return display-referred RGB to match
// the gouache painting. Light in the water uses the same reflected palette.
export const common=/* glsl */`
uniform float time;
uniform vec3 note;
uniform vec3 engine;
uniform vec3 whale;
uniform float spark;
uniform float swell;
uniform float focus;
uniform float reflected;
uniform sampler2D paper;
float hash11(float x){
  float n=fract(x*.1031);
  n*=n+33.33;n*=n+n;
  return fract(n);
}
float hash21(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float grit(vec2 pt){
  return texture2D(paper,pt/256.).r-.5;
}
float fall(vec3 p,vec3 pivot,float radius){
  vec3 d=(p-pivot)/radius;
  return 1./(1.+dot(d,d));
}
vec3 atmosphere(vec3 c,vec3 pos){
  float d=length(pos-cameraPosition);
  vec3 haze=mix(vec3(.045,.142,.25),vec3(.196,.306,.449),smoothstep(0.,64.,pos.y));
  haze+=vec3(.31,.132,.034)*swell*fall(pos,whale,43.);
  float mist=1.-exp(-d*(.0064+.005*exp(-max(0.,pos.y)*.082)));
  return mix(c,haze,mist*.9);
}
float flash(float dt,float len){
  return step(-.00005,dt)*exp(-max(dt,0.)/len);
}`

export const cityVertex=/* glsl */`
uniform float time;
uniform float low;
attribute vec4 pigment;
attribute vec3 detail;
varying vec4 vPigment;
varying vec3 vDetail;
varying vec3 world;
varying vec3 vN;
void main(){
  vPigment=pigment;
  vDetail=detail;
  world=(modelMatrix*vec4(position,1.)).xyz;
  vN=mat3(modelMatrix)*normal;
  if(pigment.w>14.5&&pigment.w<15.5){
    float d=max(0.,time-detail.z);
    float u=detail.y;
    float v=sin(3.14159265*u);
    float pluck=sin(47.9*d)*.221*v+.097*sin(95.8*d)*sin(6.2831853*u);
    pluck*=exp(-5.384*d)*(1.-.91*low);
    world.x-=pluck;
    world.z+=.81*pluck;
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

export const cityFragment=/* glsl */`
${common}
uniform vec4 chimes[5];
uniform float low;
uniform sampler2D tiles;
uniform sampler2D ornament;
varying vec4 vPigment;
varying vec3 vDetail;
varying vec3 world;
varying vec3 vN;
vec3 rooms(float id,vec3 n,float across){
  // Six by six bays in the painted atlas. Sample derivatives before the
  // periodic fold so the mip level stays continuous between buildings.
  vec2 uv=vDetail.xy;
  float quadrant=mod(floor(id+.1),4.);
  vec2 quarter=vec2(mod(quadrant,2.),floor(quadrant*.5));
  vec2 texel=quarter*.5+vec2(.008,.002)+fract(uv/3.)*vec2(.485,.491);
  vec3 wall=textureGrad(tiles,texel,dFdx(uv*.162),dFdy(uv*.164)).rgb;
  vec2 room=fract(uv);
  float roomSeed=hash21(floor(uv)+floor(id+.1)*9.);
  float row=hash21(vec2(floor(uv.y)+floor(id+.1)*7.,17.87));
  float bright=smoothstep(.37,.79,wall.r)*smoothstep(.049,.23,wall.r-wall.b);
  float start=16.16-world.z/16.+roomSeed*.79;
  float dark=smoothstep(-.22,.2,time-start);
  // A note reaches the windows below in expanding rings. Anchor the
  // wave at the tower's position when its light departed.
  float ring=0.;
  if(time>chimes[0].w){
    for(int j=0;j<5;j++){
      float arrival=chimes[j].w+distance(world,chimes[j].xyz)*.0081+.047*roomSeed;
      ring+=smoothstep(0.,.145,time-arrival)*(1.-smoothstep(.168,.75,time-arrival));
    }
  }
  ring=min(1.,ring)*(1.-.71*low);
  float sing=smoothstep(.04,.8,swell)*.427+.725*ring;
  float on=smoothstep(.48,.66,roomSeed-.12*row+.18*dark+.41*sing);
  float lightness=mix(.123+roomSeed*.078, .81+.41*row+.32*sing,on);
  lightness+=ring*1.42*on;
  lightness+=.58*flash(time-start,.55)*step(.2,roomSeed);
  float lamp=exp(-8.*length((room-.5)*vec2(1.,.72)));
  vec3 cold=vec3(.14,.24,.45);
  vec3 shade=wall*vec3(.52,.65,.88)*(.69+.3*across);
  vec3 glass=wall*mix(cold,vec3(1.28,1.14,.99),min(1.,lightness));
  glass*=.38+.62*lightness;
  // Narrow upper trim can be thinner than a sample. At grazing angles
  // a covered corner can put the pixel centre outside the wall.
  float shadeLine=1.-.35*exp(-5.*max(0.,uv.y));
  return (mix(shade,glass*vec3(1.14,1.04,.98),bright)+.4*on*lamp*vec3(1.,.6,.2))*shadeLine;
}
vec3 enamel(float id,vec2 uv,float sun){
  vec2 q=fract(uv);
  if(id>1.5)id=2.+mod(floor(id+.12)+floor(uv.x),2.);
  vec4 crop=id<.5?vec4(.003,.002,.494,.438):id<1.5?
    vec4(.506,.007,.486,.481):id<2.5?
    vec4(.004,.449,.491,.541):vec4(.504,.511,.491,.484);
  vec3 c=textureGrad(ornament,crop.xy+crop.zw*q,dFdx(uv)*crop.zw,dFdy(uv)*crop.zw).rgb;
  if(id<.5)c*=vec3(1.29,1.23,1.07);
  else if(id<1.5){
    c*=.32+.55*sun;
    c+=vec3(.02,.054,.068)*smoothstep(.48,1.,q.y);
    // Snow accumulates along the upper edge of the slates. Disturb
    // the drift in world space so it holds still as we pass the roofs.
    vec2 slope=world.xz+vec2(-.4,.2)*world.y;
    float drift=.168+.133*grit(.65*slope)+.087*grit(1.76*slope);
    float frost=1.-smoothstep(.0,.12,q.y-drift);
    float dawn=.32+.29*sun+.21*smoothstep(35.,44.,time);
    c=mix(c,vec3(.471,.587,.787)*dawn,.461*frost);
  }else{
    float lit=smoothstep(.23,.66,c.r)*smoothstep(.02,.26,c.r-c.b);
    c*=mix(vec3(.45,.64,.73),vec3(1.29,1.06,.81),lit);
  }
  return c;
}
vec3 alloy(vec3 c,vec3 N,vec3 V,float sun,float edge,float patina){
  // Broad reflected cool sky, the old city's sodium lamps below, and a
  // narrow strip of window light that travels across the moving surfaces.
  vec3 R=reflect(-V,N);
  float h=R.y+.16*R.z-.12*R.x;
  float band=pow(.5+.5*cos(17.*h+3.*R.x),7.);
  float lamp=pow(.5+.5*cos(6.*R.x+4.*R.z+1.2),8.);
  float rim=pow(max(0.,dot(R,normalize(vec3(.45,.71,-.53)))),36.);
  float polish=.15+.6*sun+.31*smoothstep(-.4,.32,h)+.21*band;
  vec3 ref=vec3(.94,1.,1.21)*(.24*band*max(0.,h)+.19*edge+.53*rim);
  ref+=vec3(1.,.64,.24)*lamp*(.39-.16*h);
  vec3 brass=c*(vec3(.56,.7,.96)+vec3(.64,.45,.23)*sun)*polish;
  return brass+ref*mix(.29,.96,c.r)+patina*.065;
}
vec3 bell(vec3 brass,vec3 N,vec3 V,float sun,float edge,float patina,float dt,bool hollow){
  vec2 uv=vDetail.xy;
  float a=fract(uv.x)*6.283185307;
  float y=uv.y;
  vec3 coat=alloy(brass,N,V,sun,edge,patina)*vec3(.79,.745,.76);
  float fade=flash(dt,1.17);
  if(hollow)return coat*.47+fade*vec3(1.,.45,.094)*exp(-.89*y);
  float stripe=.622+.061*cos(a*14.);
  float curve=abs(y-stripe);
  float scroll=(1.-smoothstep(.011,.017,curve))*.83;
  float seam=abs(y-1.096-.017*cos(a*42.));
  scroll+=.864*(1.-smoothstep(.006,.013,seam));
  vec2 p=vec2(fract(uv.x*14.+.5)-.5,(y-.853)*3.4);
  vec2 q=abs(p);
  float emblem=pow(q.x,.54)+pow(q.y,.54);
  float mark=1.-smoothstep(.614,.663,emblem);
  float stars=1.-smoothstep(.463,.532,emblem);
  coat=mix(coat,vec3(.097,.105,.14),mark);
  coat=mix(coat,vec3(1.,.759,.358)*(.704+.427*sun+.28*edge),clamp(stars+scroll,0.,1.));
  float pulseWave=exp(-25.*abs(dt-.16*min(a,6.283185-a)))*step(.0,dt);
  float ring=exp(-24.*abs(y-.134));
  float near=exp(-7.*abs(y-.397));
  coat+=vec3(1.,.49,.096)*fade*(.109+.55*ring+.165*near+stars*.56+.32*scroll);
  coat+=vec3(1.,.77,.32)*pulseWave*(.36+ring*.47+stars*.5);
  return coat;
}
vec3 windscreen(vec2 uv,float width,vec3 N,vec3 V,float sun,float edge,float patina){
  // UV distance is in metres. Keep the seals the same width around the
  // narrow quarter windows and the wide forward panes.
  bool coach=width<0.;
  vec2 halfSize=vec2(.5*abs(width),coach?.457:.224);
  vec2 location=(uv*2.-1.)*halfSize;
  float corner=.086;
  vec2 box=abs(location)-halfSize+corner;
  float d=corner-length(max(box,0.))-min(max(box.x,box.y),0.);
  float pixel=.55*max(fwidth(d),.003);
  if(d<.0)discard;
  vec3 seal=vec3(.043,.042,.069);
  vec3 bright=vec3(1.,.807,.46);
  vec3 trim=alloy(vec3(.984,.661,.339),N,V,sun,edge,patina);
  float glint=pow(max(0.,1.-abs(d-.029)*49.),3.);
  float band=smoothstep(.015-pixel,.015+pixel,d)*(1.-smoothstep(.043-pixel,.043+pixel,d));
  vec3 surround=mix(seal,trim*.81+.49*bright*glint,band);
  vec3 R=reflect(-V,N);
  float u=dot(V,vec3(N.z,0.,-N.x));
  float flare=location.x+.43*location.y+.44*u+.09*R.x;
  float streak=1.-smoothstep(.035,.059,abs(flare+.025));
  streak+=.76*(1.-smoothstep(.006,.012,abs(flare-.056)));
  vec3 pane=mix(vec3(.279,.167,.166),vec3(1.106,.735,.259),.91*smoothstep(.079,.606,uv.y));
  float spill=exp(-16.*abs(location.x-.147*u))*smoothstep(.36,.74,uv.y);
  float brightSide=exp(-44.*abs(location.x+.249*u+.124));
  pane+=vec3(1.,.716,.32)*(.151*spill+.112*brightSide);
  pane*=.671+.358*smoothstep(.051,.093,d);
  float buildings=pow(.5+.5*sin(2.3*world.z+19.*R.x),5.);
  pane*=coach?.802:1.;
  pane+=vec3(.192,.223,.268)*(.849*streak+.183*buildings+.31*edge);
  pane+=vec3(.109,.141,.187)*smoothstep(.43,.82,R.y);
  pane+=flash(time-15.8,.43)*vec3(.32,.238,.096);
  pane*=1.-.064*smoothstep(.124,.193,location.y);
  return mix(surround,pane,smoothstep(.055-pixel,.055+pixel,d));
}
void main(){
  if(reflected>.5&&world.y<-.035)discard;
  vec3 N=normalize(vN);
  vec3 V=normalize(cameraPosition-world);
  vec3 L=normalize(vec3(-.29,.74,.56));
  float sun=smoothstep(-.45,.95,dot(N,L));
  float facing=clamp(dot(N,V),0.,1.);
  float edge=pow(1.-facing,3.);
  float above=clamp(.48+.52*N.y,0.,1.);
  float across=.5+.5*N.z;
  float mode=vPigment.w;
  float tag=vDetail.z;
  vec3 c=vPigment.rgb;
  vec2 xy=world.xy+world.zy*vec2(.78,.34)+world.xz*.336;
  float patina=grit(xy*8.)+.58*grit(xy*42.);
  float at=flash(time-tag,.37);
  vec3 blue=vec3(.34,.45,.74)+sun*vec3(.45,.46,.32)+above*vec3(.19,.18,.25);
  vec3 paint=c*blue+edge*vec3(.064,.11,.157);
  if(mode<.5){
    paint+=c*.095*patina;
  }else if(mode<1.5){
    paint=alloy(c,N,V,sun,edge,patina)*.886;
  }else if(mode<2.5){
    float gritLight=.083*(patina+grit(xy*2.));
    paint=mix(vec3(.184,.251,.396),vec3(.454,.629,.741),.51*sun+.315*above);
    paint+=gritLight+vec3(.043,.026,.04)*cos(.947*world.z+patina);
  }else if(mode<3.5){
    paint=rooms(tag,N,across);
  }else if(mode<4.5){
    float fixedLight=tag<-5.?1.:smoothstep(-.035,.047,time-tag);
    paint=c*(.16+.84*fixedLight+at*.69)+vec3(.12,.08,.05)*fixedLight;
  }else if(mode<5.5){
    paint=alloy(c,N,V,sun,edge,patina)+vec3(1.5,1.13,.6)*at;
  }else if(mode<6.5){
    vec2 brick=vec2(world.x+world.z,world.y*2.41);
    brick.x+=.5*mod(floor(brick.y),2.);
    float mortar=1.-smoothstep(.007,.029,min(fract(brick.x),fract(brick.y)));
    float grain=hash21(floor(brick));
    paint=paint*(.97+.22*grain+.17*patina-.23*mortar);
  }else if(mode<7.5){
    paint=enamel(tag,vDetail.xy,sun);
  }else if(mode<8.5){
    // Pool of light from the nearest lantern. Both runs are set eight
    // metres apart, with a different start on the two banks.
    vec2 d=world.xz-vec2(world.x<0.?-25.:63.,world.x<0.?-437.:-185.);
    d.y=mod(d.y+4.,8.)-4.;
    float intensity=exp(-.138*dot(d,d));
    vec2 path=vec2(world.x*1.61,world.z*.656);
    float foot=grit(path*3.)+.6*grit(path*12.);
    float edgeShade=exp(-.26*abs(abs(d.x)-5.2));
    float shadow=exp(-dot(d,d)*2.);
    paint=vec3(.312,.43,.559)*(.972+.16*foot-.38*edgeShade-.62*shadow);
    paint+=intensity*vec3(.82,.435,.149);
    paint+=edgeShade*vec3(.37,.127,.03)*(.5+.45*cos(.87*world.z));
  }else if(mode<9.5){
    float sap=grit(xy*6.)+.8*grit(xy*25.);
    paint=mix(vec3(.024,.065,.091),vec3(.074,.207,.256),sun+.22*sap);
    float frost=smoothstep(.083,.31,N.y-.11+sap*.26);
    paint+=frost*vec3(.255,.309,.415)*(.4+.52*sun);
  }else if(mode<11.5){
    paint=bell(c,N,V,sun,edge,patina,time-tag,mode>10.5);
  }else if(mode<12.5){
    vec3 R=reflect(-V,N);
    vec3 sky=vec3(.06,.19,.26)*smoothstep(-.38,.6,R.y);
    float sliding=pow(.5+.5*cos(6.*world.z+3.*world.y+4.*R.x),11.);
    float shine=sliding*pow(.5+.5*cos(12.*R.y+R.z),9.);
    float cut=abs(fract((world.z-engine.z)*.537)-.5);
    float join=(1.-smoothstep(.001,.009,cut))*smoothstep(3.12,4.89,world.z-engine.z);
    vec3 loc=world-engine;
    vec2 brush=vec2(loc.x+loc.z*.66,loc.y-.16*loc.z);
    float rain=grit(brush*vec2(4.62,14.1))+.48*grit(brush*vec2(24.,93.));
    float gold=pow(.5+.5*sin(6.28*(R.y+.061*R.z)),21.);
    paint=alloy(c,N,V,sun,edge,rain)*.681+.527*paint+sky*.312;
    paint+=vec3(.26,.149,.074)*shine+.027*rain+.079*gold*vec3(1.47,1.27,.914);
    paint*=vec3(1.057,1.,.824)*(1.-join*.51);
  }else if(mode<13.5){
    float rolling=flash(time-15.8-(world.z-engine.z+1.99)/16.,.387);
    vec3 R=reflect(-V,N);
    float street=pow(.5+.5*cos(1.164*world.z+2.62*R.z+1.012*world.y),10.);
    float shade=smoothstep(.02,.63,vDetail.y);
    paint=c*(.55+.246*shade+rolling*.53+.022*patina)+vec3(.122,.161,.221)*(.77*edge+street);
  }else if(mode<14.5){
    float dt=time-tag;
    vec2 radial=vec2(world.x-3.57,world.z-(16.-tag)*16.);
    float R=length(radial*vec2(.83,1.3));
    float hit=flash(dt,.31);
    float run=dt-.067*R;
    float bright=flash(run,.268);
    float overtone=smoothstep(0.,.035,run)*.35;
    float fibre=grit(world.xz*vec2(5.,48.))*.045;
    vec3 base=alloy(c,N,V,sun,edge,patina)*.69+.174*paint+fibre;
    float grooves=abs(fract(radial.y*2.6+.62)-.5);
    base*=.968+.032*smoothstep(.0,.057,grooves);
    float echo=abs(fract(radial.x*1.2+.5)-.5);
    float string=1.-smoothstep(.008,.028,echo);
    vec3 glass=vec3(.111,.786,.948);
    vec3 mist=vec3(.244,.706,.772);
    paint=base*.856+glass*(.07*hit+.35*bright)+mist*overtone;
    paint+=vec3(.54,.923,1.)*exp(-53.*abs(run-.019))*step(.0,run)*.39;
    paint+=vec3(.19,.34,.44)*string*overtone;
  }else if(mode<15.5){
    float dt=time-tag;
    float age=dt-abs(world.y-vDetail.x)/39.;
    float excite=flash(age,.662);
    float pitch=sin(12.*world.y+age*45.)*.11;
    paint=alloy(c,N,V,sun,edge,patina)*.593+vec3(.281,.241,.153);
    float switchOn=smoothstep(0.,.28,age);
    vec3 copper=mix(vec3(1.,.571,.184),vec3(.471,.834,1.),step(.846,c.b));
    paint+=copper*(.467*switchOn+excite*(.597+pitch));
    paint+=vec3(1.,.94,.72)*flash(age,.044);
  }else if(mode<16.5){
    paint=windscreen(vDetail.xy,tag,N,V,sun,edge,patina);
  }else{
    // The brass follows the leading note continuously down each arch.
    float passed=world.z-(engine.z-2.25);
    float glow=smoothstep(0.,1.8,passed)*(.62+.92*exp(-.16*max(0.,passed-1.8)));
    paint=c*(.116+glow);
  }
  // The leading note and headlamp carry their own pools of reflected
  // light. A surface facing away from them catches only a little bounce.
  vec3 nearNote=note-world;
  float soft=fall(world,note,1.19);
  float beam=max(0.,dot(normalize(nearNote+vec3(0.,.0001,0.)),N));
  float intensity=soft*(.126+beam*.782)*(1.+spark*.97);
  vec3 light=vec3(1.,.565,.166)*intensity;
  float lit=fall(world,engine,3.24);
  float cone=smoothstep(.76,.94,dot(normalize(world-engine+vec3(0.,0.,.0001)),vec3(0.,-.12,-.99)));
  float awake=smoothstep(15.8,15.878,time);
  light+=lit*(.108+1.44*cone)*(.25+.75*awake)*vec3(1.,.66,.29);
  light+=swell*fall(world,whale,45.)*(.22+.78*above)*vec3(.235,.313,.34);
  paint+=light*(.17+paint*.416)*(mode>13.5?.21:1.);
  // Contact under the train, including the changing roll of its pilot.
  float axis=world.z-engine.z+1.93;
  float cover=smoothstep(.52,2.38,axis)*(1.-smoothstep(88.,90.,axis));
  if(world.y<8.509){
    // Project each lantern back onto its stone pier as it wakes up.
    // World space keeps the reflection and the direct view registered.
    if(abs(world.x)<5.6&&world.z<${(piers[1].z+4).toFixed(2)}&&world.z>${(piers[8].z-4).toFixed(2)}){
      const float origin=${piers[1].z.toFixed(2)},bay=${lantern.pitch.toFixed(2)};
      float z=origin+bay*floor((world.z-origin)/bay+.5);
      vec3 offset=vec3(abs(world.x)-${lantern.x},world.y-${lantern.y},world.z-z);
      float passed=z-(engine.z-2.25);
      float warm=smoothstep(-.42,.74,passed)*(.59+.54*exp(-.18*max(0.,passed)));
      float falloff=exp(-.592*dot(offset,offset));
      paint+=vec3(.789,.404,.123)*warm*falloff;
    }
    float axle=1.-smoothstep(1.12,2.31,abs(world.x));
    paint*=1.-.762*cover*axle*smoothstep(6.44,7.98,world.y);
  }
  float ink=mix(.62,1.,smoothstep(.009,.15,facing));
  paint*=mode>2.5&&mode<4.5?1.:ink;
  float bokeh=smoothstep(focus+2.,focus+33.,distance(cameraPosition,world));
  float lampFocus=smoothstep(14.6,16.7,time)*(1.-smoothstep(26.,30.,time));
  paint*=1.-.312*bokeh*lampFocus;
  gl_FragColor=vec4(atmosphere(paint,world),bokeh);
}`

export const skyVertex=/* glsl */`
varying vec3 ray;
void main(){
  ray=position;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p.xyww;
}`
export const skyFragment=/* glsl */`
${common}
varying vec3 ray;
uniform sampler2D winter;
void main(){
  vec3 d=normalize(ray);
  float a=atan(d.x,-d.z)/3.14159265;
  float alt=asin(d.y);
  vec2 uv=vec2(1.-abs(fract(a+.282)*2.-1.),.871-alt*.931);
  vec3 c=texture2D(winter,uv).rgb;
  c=mix(c,vec3(.022,.047,.115),1.-smoothstep(.0,.12,uv.y));
  float fire=pow(max(0.,dot(d,normalize(vec3(-.49,.23,-.85)))),11.);
  c+=fire*vec3(.09,.125,.195);
  c+=swell*vec3(.12,.18,.22)*exp(-3.5*abs(alt-.11));
  c=mix(c,vec3(.127,.233,.417),smoothstep(.715,1.,uv.y)*.88);
  gl_FragColor=vec4(c,1.);
}`
