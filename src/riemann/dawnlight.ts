import {avenues} from './causeway.ts'
import {reply,landing} from './filaments.ts'

// Fixed morning sun. A single depth pass gives the road, masonry and
// river the same pattern of shade. No per-frame scene traversal here.
const sunspace=`
vec3 morning(vec3 p) {
  vec3 d=normalize(vec3(.337,.649,-.82));
  vec3 x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x);
  vec3 v=p-vec3(0.,35.,-299.);
  return vec3(dot(x,v),dot(y,v),-dot(d,v))/vec3(304.,290.,620.);
}
`
export const shadowVertex=sunspace+`
attribute vec2 cue;
varying vec2 ink;
varying float kind;
void main(){
  kind=cue.x;
  ink=uv;
  gl_Position=vec4(morning(position),1.);
}
`
export const shadowFragment=`
uniform sampler2D trees;
uniform sampler2D rock;
uniform sampler2D islands;
varying vec2 ink;
varying float kind;
void main(){
  if(kind>9.5){
    if((kind<10.5?texture2D(trees,ink):texture2D(rock,ink)).a<.58)discard;
  }else if(abs(kind-7.)<.5&&texture2D(islands,ink).a<.58)discard;
  gl_FragColor=vec4(1.);
}
`
const shade=sunspace+`
uniform sampler2D penumbra;
float shadow(vec3 p){
  vec3 uv=morning(p)*.5+.5;
  float m=max(abs(uv.x-.5),abs(uv.y-.5));
  if(m>.5)return 0.;
  float d=uv.z-.00047;
  // Close to the lens one texel is many pixels wide. The weights follow the
  // point across it, so the edge of the shade is a curve and not a staircase.
  vec2 at=uv.xy*2048.,middle=floor(at)+.5,f=at-middle;
  vec3 a=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x));
  vec3 b=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
  float n=0.;
  for(int i=0;i<3;i++)for(int j=0;j<3;j++){
    float z=texture2D(penumbra,(middle+vec2(float(i-1),float(j-1)))/2048.).r;
    n+=a[i]*b[j]*smoothstep(.00012,.0026,d-z);
  }
  return n*(1.-smoothstep(.397,.5,m));
}
`
// All pigment, haze and caustics here are in display space, as in the
// painted cels. The sky and its mirror use the very same ray directions.
const air=shade+`
uniform float t;
uniform float mirrored;
uniform vec3 solar;
float noise2(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.18307,.1262,.1699));
  q+=dot(q,q.yzz+33.3);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(noise2(a),noise2(a+vec2(1.,0.)),f.x),
             mix(noise2(a+vec2(0.,1.)),noise2(a+1.),f.x),f.y);
}
float day(){return .09*smoothstep(108.,117.,t)+.27*smoothstep(113.,123.4,t)+.64*smoothstep(123.95,129.4,t);}
vec3 east(){
  return mix(mix(vec3(.096,.212,.372),vec3(.67,.412,.519),smoothstep(111.,122.8,t)),
     vec3(1.,.88,.657),smoothstep(122.5,127.89,t));
}
float strike(vec3 p){
  float dt=t-123.75-length(p.xz-vec2(-8.,-182.))*.00346;
  return exp(-abs(dt)*13.)+.314*exp(-abs(dt-.109)*6.7);
}
`

export const heavensVertex=`
varying vec2 pixel;
void main(){pixel=uv;gl_Position=vec4(position.xy,1.,1.);}
`
// A ring of reflected light spreads from each waterline, keyed to the
// actual bridge contact and its position in the horizontal plane.
const ripples=avenues.map(a=>{
  const [x,,z]=a.point(a.len)
  return '  response+=ripple(p,vec2('+x.toFixed(4)+','+z.toFixed(4)+'),t-'+a.arrival.toFixed(4)+',h);'
}).join('\n')
export const heavens=air+`
uniform sampler2D sky;
uniform sampler2D night;
uniform sampler2D reflection;
uniform mat4 unproject;
uniform mat4 toWorld;
varying vec2 pixel;
float ripple(vec2 p,vec2 centre,float lag,float h){
  float age=lag-.22;
  if(age<0.||age>2.51)return 0.;
  float r=length(p-centre);
  float phase=r-16.-age*(31.9-4.*age)+2.*(h-.5);
  float front=exp(-.89*abs(phase))+.26*exp(-1.37*abs(phase+3.4));
  float alive=smoothstep(0.,.158,age)*(1.-smoothstep(.42,2.51,age));
  return alive*(front+.296*exp(-abs(phase)*.154));
}
vec3 clouds(vec3 ray){
  float sun=clamp(dot(ray,solar),0.,1.);
  float dusk=day();
  float a=atan(ray.x,-ray.z);
  vec2 uv=vec2(.5+a*.325-.0014*(t-127.),.902-.835*ray.y);
  vec3 ivory=texture2D(sky,clamp(uv,.002,.998)).rgb;
  vec2 stars=vec2(a*.5+.46,.872-1.27*ray.y);
  vec3 blue=texture2D(night,clamp(stars,.001,.999)).rgb;
  vec3 deep=vec3(.039,.082,.18);
  vec3 cold=deep+vec3(.024,.109,.153)*exp(-ray.y*7.)+.58*blue;
  vec3 base=mix(cold,ivory,pow(dusk,.97));
  base+=vec3(.31,.077,.08)*smoothstep(111.,124.,t)*(1.-smoothstep(124.,129.,t))*exp(-3.2*abs(ray.y-.095));
  base=mix(east(),base,smoothstep(-.001,.17,ray.y));
  vec3 d=ray-solar;
  float r=length(d);
  float theta=atan(d.y,d.x);
  float beam=.16*pow(.5+.5*cos(theta*29.+.19*t),3.)+.105*pow(.5+.5*cos(theta*13.-.177*t),5.);
  float disc=1.13*(1.-smoothstep(.024,.042,r))+.37*exp(-17.*r);
  base+=vec3(1.,.84,.228)*(disc+(.48+beam)*exp(-12.*r)+.23*exp(-4.*r))*dusk*smoothstep(-.001,.071,ray.y);
  base+=vec3(.21,.124,.049)*exp(-abs(d.y)*90.-abs(d.x)*6.)*dusk;
  // The dawn clears behind the citadel. Let the blue and the amber
  // separate so there is still room for the final ray to catch the sky.
  float altitude=smoothstep(-.08,.53,ray.y);
  float flying=smoothstep(134.,139.27,t);
  vec3 blueglass=vec3(.11,.593,.779);
  float clear=flying*altitude*(.86-.71*exp(-11.*r));
  base=mix(base,blueglass,clear*(.86-.68*ivory.r));
  base*=1.-vec3(.071,.056,.013)*clear;
  if(t>${reply}){
    // A cone of diffracted sunlight. Evaluate in ray space so the
    // aureole expands around the spire in its reflection too.
    vec3 eye=cameraPosition;
    eye.y*=1.-2.*mirrored;
    vec3 axis=normalize(vec3(0.,556.,-1740.)-eye);
    vec3 direction=ray-axis;
    float dt=t-${reply};
    float angle=atan(direction.y,direction.x);
    float scale=dt*(.327+.124*dt);
    float radial=length(direction);
    float phase=radial-scale;
    float edge=abs(phase);
    float on=smoothstep(0.,.096,dt)*smoothstep(.001,.15,ray.y);
    float warm=exp(-8.*radial)*exp(-3.*dt);
    float rays=.26*pow(.5+.5*cos(17.*angle+.291*t),7.)
              +.095*pow(.5+.5*cos(39.*angle+.381*t),5.);
    float arc=exp(-51.*edge)+.33*exp(-9.*edge);
    float tail=exp(-77.*abs(phase+.044))+.42*exp(-128.*abs(phase+.056));
    float w=sin(10.*angle+dt)*.012;
    float band=exp(-19.*abs(phase+.092+w));
    vec3 iridescent=.5+.5*cos((phase+.033)*38.+vec3(-.76,1.42,3.34));
    base=mix(base,vec3(.135,.683,.896),band*on*.218);
    base+=on*((.058+iridescent*.186+(.035+rays)*arc)*arc+
      (.166*tail+warm*(.919+rays)+rays*exp(-6.*edge))*vec3(1.,.814,.353));
  }
  return base;
}
void main(){
  vec4 pick=unproject*vec4(pixel*2.-1.,1.,1.);
  vec3 ray=normalize((toWorld*vec4(pick.xyz/pick.w,0.)).xyz);
  if(mirrored>.5||ray.y>-.002){
    if(mirrored>.5)ray.y=max(0.,-ray.y);
    gl_FragColor=vec4(clouds(ray),1.);
    return;
  }
  float far=-cameraPosition.y/ray.y;
  vec3 world=cameraPosition+far*ray;
  float s=clamp(-ray.y,0.,1.);
  vec2 p=world.xz;
  vec2 chord=vec2(.24*p.x,.73*p.y);
  float wavelength=1./(1.+.0017*far);
  float drift=t-104.;
  float a=noise(chord*.24+vec2(.19,-.41)*drift);
  float b=noise(chord*.73+vec2(.91,.13)*drift-a*.76);
  float h=a*.47+b*.34+.19*noise(chord*1.317+vec2(-.27,1.)*drift);
  vec2 split=vec2(.0031,.0207)*vec2(a-.5,h-.49)*min(1.,wavelength*2.);
  vec3 image=texture2D(reflection,clamp(pixel+split,.003,.997)).rgb;
  float sunline=abs(normalize(ray.xz).x-normalize(solar.xz).x)+.053*(h-.43);
  float under=shadow(world);
  float shine=exp(-sunline*10.5)*smoothstep(123.,127.,t)*(1.-under*.928);
  float sand=noise(p*.074+a*.27);
  vec3 surface=mix(vec3(.03,.134,.262),vec3(.065,.436,.589),day());
  surface+=vec3(.05,.143,.13)*(sand-.48);
  vec3 ink=mix(surface,image,.617-.268*s);
  // Preserve lit windows in the rippled reflection after the sun has
  // fallen behind the roofs.
  float lamps=smoothstep(.48,.977,image.r)*smoothstep(.11,.37,image.r-image.b);
  ink+=image*lamps*(.34+.22*h)*(1.-day());
  ink*=1.-vec3(.46,.33,.234)*under*(.47+.53*day());
  ink+=vec3(.21,.26,.29)*(.21+day()*.41)*(h-.54)*wavelength;
  ink+=vec3(.59,.41,.133)*shine*(.59-s*.498);
  float ridge=smoothstep(.698,.87,h);
  ink+=vec3(.91,.917,.77)*ridge*(.16+.27*day()+shine*1.74)*wavelength;
  ink+=vec3(1.,.736,.306)*strike(world)*(.516+ridge*.974);
  if(t>115.20 && t<122.14){
    float response=0.;
${ripples}
    ink+=vec3(.881,.532,.117)*response*(.19+.22*h+.84*ridge);
  }
  float haze=smoothstep(1000.,3200.,far);
  gl_FragColor=vec4(mix(ink,east(),haze),1.);
}
`

export const landscapeVertex=`
attribute vec3 pigment;
attribute vec2 cue;
varying vec2 art;
varying vec3 pos;
varying vec3 rgb;
varying vec2 stamp;
void main(){
  pos=position;
  art=uv;
  rgb=pigment;
  stamp=cue;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}
`
export const landscape=air+`
uniform sampler2D trees;
uniform sampler2D rock;
uniform sampler2D slabs;
uniform sampler2D towers;
uniform sampler2D islands;
uniform sampler2D brass;
varying vec2 art;
varying vec3 pos;
varying vec3 rgb;
varying vec2 stamp;
void main(){
  if(pos.y<-.014)discard;
  vec3 eye=cameraPosition;
  eye.y*=1.-2.*mirrored;
  vec3 along=normalize(eye-pos);
  vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
  if(dot(N,along)<0.)N=-N;
  float distanceToEye=length(eye-pos);
  vec2 texel=fwidth(art*vec2(169.,81.));
  float dayBreak=day();
  float heat=strike(pos);
  float facing=smoothstep(-.29,.84,dot(N,normalize(vec3(.537,.61,-.498))));
  float skyward=smoothstep(-.1,.86,N.y);
  float light=.128+.448*facing+.121*skyward;
  float stoneContrast=.88+.117*noise(pos.xz*.071+pos.y*.36);
  vec3 dawn=mix(vec3(.168,.268,.437),vec3(1.02,.943,.842),dayBreak);
  vec3 am=mix(vec3(.445,.552,.73),vec3(.431,.472,.578),dayBreak);
  vec3 grade=mix(dawn*am,dawn*vec3(1.33,1.254,1.046),light);
  vec3 paint=rgb*grade;
  vec3 emission=vec3(0.);
  float k=stamp.x;
  float lag=t-stamp.y;
  float on=smoothstep(-.13,.19,lag);
  float passing=exp(-abs(lag)*6.);
  vec3 sun=vec3(1.,.855,.432);
  float gloss=dot(reflect(-along,N),normalize(vec3(.29,.52,-.84)));
  float seam=sin(dot(pos,vec3(15.,7.,11.)));
  float bluish=0.;
  float shine=pow(max(gloss,0.),16.)+.41*max(0.,seam)*.07;
  if(k>9.5){
    vec4 garden=k<10.5?texture2D(trees,art):texture2D(rock,art);
    if(garden.a<.39)discard;
    paint=garden.rgb*mix(vec3(.19,.30,.46),vec3(1.03,1.02,.968),dayBreak);
    paint+=vec3(.31,.223,.146)*passing*(.94-art.y);
  }else if(k<.5||abs(k-8.)<.5){
    vec3 tile=texture2D(slabs,art).rgb;
    paint*=tile*vec3(1.038,1.088,1.163)*stoneContrast;
    paint+=vec3(.07,.067,.061)*skyward*shine;
    paint+=vec3(.34,.2,.08)*passing*skyward;
  }else if(k<1.5||k>8.5){
    float edge=pow(max(0.,1.-abs(dot(N,along))),2.);
    float streak=.5+.5*sin(21.*N.x+N.y*8.+.026*pos.z+.7*along.z);
    paint=rgb*(.27+.84*dayBreak)*(.56+.23*streak+facing*.27);
    paint+=shine*.63*sun+edge*sun*.25+passing*.44*sun;
    if(k>8.5)paint+=vec3(1.,.87,.51)*(.16+pow(max(cos(art.x*37.699+t*1.035),0.),28.));
    if(stamp.y>141.){
      float travel=min(art.x,1.-art.x)*1.276;
      paint+=sun*(.254*smoothstep(-.061,.04,lag-travel)+.39*exp(-14.*abs(lag-travel)));
    }
  }else if(k<2.5){
    paint=vec3(.136,.117,.099)+rgb*(.22*dayBreak+on*.932);
    paint+=on*vec3(.095,.116,.098)+passing*vec3(1.);
    if(N.y>.7)paint+=sun*on*.41;
  }else if(k<4.5){
    // The warm light lives behind the metalwork. UVs measure individual
    // bays rather than a fixed count around the full circumference.
    vec2 q=fract(art);
    float bay=floor(art.x);
    float variant=noise2(vec2(12.81*bay,1.34));
    float mx=abs(2.*q.x-1.);
    float slope=max(0.,q.y-.667);
    float edge=length(vec2(mx,3.24*slope));
    float arch=1.-smoothstep(.79,.95,edge);
    float sill=smoothstep(.043,.09,q.y)*(1.-smoothstep(.922,.965,q.y));
    float centre=smoothstep(.013,.092,mx);
    float bars=smoothstep(.013,.052,abs(fract(q.y*3.)-.013));
    float window=arch*sill*(.46+.54*centre)*(.48+.52*bars);
    float strength=smoothstep(.085,.58,q.y)*.2+.74;
    float flood=smoothstep(-.038,.128,lag-.082*variant);
    float wall=mix(.66,1.,facing);
    float gloss=.5+.5*sin((bay+q.x)*1.561+.5);
    float light=smoothstep(.04,.24,lag)*(1.-smoothstep(123.72,129.5,t)*.923);
    vec3 body=mix(vec3(.032,.095,.184),rgb*vec3(.636,.746,.74),dayBreak);
    if(k>3.5){
      paint=body*(.172+.604*window*strength)*wall+.073*shine;
      float stud=smoothstep(.95,.991,edge)+1.-sill;
      paint+=vec3(.176,.111,.034)*stud*(.44+dayBreak);
      vec3 warm=mix(vec3(1.,.55,.174),vec3(1.,.926,.606),q.y*.78+variant*.2);
      float throwing=flood*(1.-smoothstep(123.9,129.5,t)*.861);
      emission=warm*throwing*(.136+window*(.83+.51*variant+.55*passing));
      emission+=vec3(.077,.128,.117)*window*dayBreak;
    }else{
      // Curved translucent dome with a reflection of the early sun.
      paint=body*(.763+.257*gloss)*wall+vec3(.096,.137,.143)*gloss;
      paint+=vec3(.439,.256,.159)*shine*dayBreak;
      emission=light*vec3(.04,.284,.231)*(.68+.32*gloss);
      emission+=passing*vec3(.694,.54,.318)*smoothstep(.07,.2,q.x)*smoothstep(.07,.2,1.-q.x);
    }
  }else if(k<5.5){
    // The plate is struck only at a prime. Keep the engraving dark
    // as the enamel around it receives the travelling light. The gold settles
    // after the strike and the other numbers keep to the night: more than
    // three plates a second go by and would flicker at full light.
    vec3 engraving=texture2D(brass,art).rgb;
    float ink=engraving.g;
    float high=engraving.r;
    paint=engraving*vec3(.48,.64,.946)+shine*.043;
    vec3 lit=mix(vec3(.16,.066,.027)+ink*.11,vec3(1.,.632,.171)+vec3(.04,.31,.53)*ink,smoothstep(.296,.5,high));
    paint=mix(paint,lit*(1.-.18*smoothstep(.12,.7,lag)),on)+sun*passing*.39;
  }else{
    vec4 cel=k<6.5?texture2D(towers,art):texture2D(islands,art);
    if(cel.a<.34)discard;
    paint=cel.rgb;
    // The islands' far ends are painted blue with distance. By day and close by, that
    // air is gone, or a house in the shade there would be as blue as at night.
    if(k>6.5){
      bluish=smoothstep(0.,.05,paint.b-max(paint.r,paint.g))*smoothstep(123.95,129.4,t)*(1.-smoothstep(420.,800.,distanceToEye));
      paint=mix(paint,dot(paint,vec3(.3,.5,.2))*vec3(1.12,1.03,.9),.95*bluish);
    }
    float lightness=dot(paint,vec3(.3,.5,.2));
    vec3 dark=mix(vec3(.021,.044,.117),vec3(.171,.332,.52),lightness*lightness);
    paint=mix(dark,paint,dayBreak);
    float pulse=smoothstep(.08,.97,lag+art.y*.794-.44*abs(art.x-.5));
    float grain=noise2(floor(art*vec2(169.,81.)));
    float fleck=smoothstep(.47,.76,lightness);
    float lamps=smoothstep(.67,.94,grain)*fleck;
    // By night a cell is a lit window. As the day breaks it draws together to a
    // small round glint in its middle, or it would lie on sunlit stone as a square.
    float broke=smoothstep(123.95,129.4,t);
    if(broke>0.){
      vec2 cell=fract(art*vec2(169.,81.))-.5;
      float spread=.036+.16*min(1.,dot(texel,texel));
      lamps*=mix(1.,exp(-.5*dot(cell,cell)/spread)*.036/spread,broke);
    }
    paint+=vec3(.974,.69,.26)*lamps*(.046+.868*pulse*(1.-dayBreak*.79));
    paint+=vec3(.22,.156,.054)*passing*fleck;
    if(k<6.5){
      float scope=length(vec2(.89*pos.x,pos.y-126.));
      float impulse=t-${landing}-.00304*scope;
      float crest=exp(-5.41*abs(impulse));
      paint+=sun*crest*(.13+.31*fleck);
      paint+=vec3(.44,.284,.116)*lamps*smoothstep(-.06,.14,impulse)*(.96+.17*cos(t*4.3+grain*153.));
    }
  }
  float waterline=smoothstep(0.,4.,pos.y);
  paint*=.62+waterline*.38;
  paint+=vec3(.513,.324,.136)*heat*(.57+light);
  if(k<1.5||(k>2.5&&k<4.5)||k>6.5){
    float below=shadow(pos+.26*N);
    paint*=1.-mix(vec3(.581,.429,.229),vec3(.45,.43,.38),bluish)*below*(.183+dayBreak*.817);
    paint+=vec3(.009,.019,.039)*below;
  }
  paint+=emission;
  vec3 haze=east();
  float distanceFog=1.-exp(-distanceToEye*(.00076-.00032*dayBreak));
  float clarity=smoothstep(135.,140.18,t);
  paint=mix(paint,haze,distanceFog*(k>5.5&&k<7.5?.66-.245*clarity:.81));
  float toward=pow(max(0.,dot(-along,solar)),18.);
  paint+=vec3(.176,.119,.067)*toward*dayBreak*(1.-.657*clarity);
  paint=(paint-.42)*1.033+.42;
  gl_FragColor=vec4(paint,1.);
}
`
