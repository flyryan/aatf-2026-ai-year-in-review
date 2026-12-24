// Wax that melts, and ink that finds its way through paper. art/ending/open/ink.py
// has run it once along the very fibres of this page and says when each point is
// reached and how much stays there. So any second can be shown at once.
// Lengths in radii of the dot, seen from its middle, y down.
export const ink=/* glsl */`
uniform sampler2D ink;uniform sampler2D way;uniform vec4 box;uniform vec2 span;uniform float time;uniform float tip;uniform float far;uniform float texels;uniform float head;uniform vec2 pools;
vec2 inked(vec2 q,float low){return vec2((q.x-box.x)/(box.z-box.x),1.-.5*(low+clamp((q.y-box.y)/(box.w-box.y),.003,.997)));}
float bend(float x){return texture2D(way,vec2((clamp(x/far,0.,1.)*(texels-1.)+.5)/texels,.5)).r;}
// c is the page with its wax, bare the same without, p the place on the page.
vec3 bleed(vec3 c,vec3 bare,vec2 p){
  float r=dot1.z;vec2 q=(p-dot1.xy)/r;float R=length(q),px=length(fwidth(q))*.7071;
  // It gets warm from within, and the paper round about catches its light.
  float warm=smoothstep(.02,.75,time)*(1.-smoothstep(1.3,2.9,time)),close=amount*smoothstep(5.5,3.,R);
  vec2 slope=vec2(0.);float h=.5;
  if(close>.01){
    float e=max(.10,1.1/scale);h=height(p);slope=vec2(height(p+vec2(e,0.))-h,height(p+vec2(0.,e))-h)/e*close;
  }
  vec3 fire=vec3(1.,.36,.12),stain=vec3(.24,2.05,1.72);
  float beat=.90+.10*sin(time*5.1+.6),shine=warm*beat*exp(-max(0.,R-.80)*1.9)*(.25+.9*clamp(.45+.9*dot(slope,q/max(R,.2)),0.,1.6));
  c=mix(c,c*vec3(1.05,.70,.55)+vec3(.02,.01,.0),clamp(shine*.75,0.,1.)*smoothstep(.80,1.05,R));
  // The wax itself: its strokes stay to be seen while they begin to glow.
  c=1.-(1.-c)*(1.-fire*warm*beat*.62*exp(-R*R*.9)*smoothstep(1.10,.86,R));
  // How long ago the ink came here. Fibres it has not filled yet stay bare for a moment.
  vec2 rim2=vec2(.05+3.*px),in2=smoothstep(rim2,rim2*2.,q-box.xy)*smoothstep(rim2,rim2*2.,box.zw-q);
  float inside=in2.x*in2.y,now=min(time,span.y-.10),out1=smoothstep(.85,1.15,R);
  vec2 at1=inked(q,0.);float when=mix(span.x,span.y,texture2D(ink,at1).r);
  float much=texture2D(ink,inked(q,1.)).r;
  float late=when+(.5-h)*.12*close*out1,age=now-late;
  if(inside>0.&&age>-.5){
    float d=max(length(vec2(dFdx(late),dFdy(late))),.004);
    // The wax gives way softly. On paper the front is as sharp as the fibre it runs in.
    float cover=mix(smoothstep(-.02,.20,age),smoothstep(-.75,.75,age/d),out1)*inside;
    // Ahead of it the paper is damp, and takes a little of the red.
    c*=mix(vec3(1.),exp(-vec3(.03,.22,.18)*(.6+.8*h)),smoothstep(-.13,.03,age)*inside*out1);
    // Where it has just come it is thin and lies in the fibres. Then it fills up.
    float dense=much*mix(1.,.36+.64*smoothstep(0.,1.5,age),smoothstep(.75,1.35,R));
    dense*=1.+mix(.10,.62*(1.-.6*smoothstep(0.,1.4,age)),out1)*(h-.5)*close;
    // What dries at the outermost edge last leaves a fine dark rim.
    dense+=(.10*exp(-max(0.,age/d*px)/.022)+.10*exp(-max(0.,age/d*px)/.075))*smoothstep(1.6,2.7,time)*smoothstep(.12,.38,much)*out1;
    vec3 wet=mix(c,bare,smoothstep(0.,.25,age))*exp(-dense*stain);
    // For a moment it lies on the paper as a wet film, until the paper has drunk it:
    // the lamp from the upper left catches in it wherever the grain leans that way.
    float film=mix(smoothstep(-.02,.22,age)*(1.-smoothstep(1.15,2.5,time+R*.35)),smoothstep(.0,.05,age)*exp(-max(0.,age)*4.5)*.8,out1)*amount;
    vec3 n=normalize(vec3(slope*.42+q*.13+.05*vec2(sin(q.y*2.9+time),cos(q.x*3.3-time)),1.));
    float t1=max(0.,dot(n,normalize(vec3(-.30,-.38,1.))));
    wet+=film*(vec3(1.,.93,.88)*pow(t1,150.)*.42+vec3(.75,.42,.40)*pow(t1,22.)*.13);wet*=1.-film*.10;
    wet=1.-(1.-wet)*(1.-fire*warm*beat*.30*exp(-R*R*.8));
    c=mix(c,wet,cover);
  }
  // The one that goes on. Never thinner than one can see, never straight, and its
  // sides go on drinking like all the others.
  float x=clamp(q.x,.0,tip),y0=bend(x),lean=(bend(x+.08)-bend(x-.08))/.16,off=q.x-x;
  float rough=noise1(vec2(q.x*2.1,3.))*.5+noise1(vec2(q.x*7.3,9.))*.32+noise1(vec2(q.x*23.,q.y>y0?5.:1.))*.28;
  float swell=noise1(vec2(q.x*.43,31.))*.72+noise1(vec2(q.x*1.13,17.))*.28,gone=tip-q.x;vec2 rest=(q.x-pools)/vec2(.26,.34);
  float half0=(.022+.125*swell*swell+.022*rough)*smoothstep(-.02,1.6,gone)+.012+dot(vec2(.17,.24)*smoothstep(vec2(-.1),vec2(2.4),tip-pools),exp(-rest*rest)),half1=max(half0,1.25*px),k=half1/.09;
  float away=length(vec2(off,(q.y-y0)/sqrt(1.+lean*lean))),line=smoothstep(px*.65,-px*.65,away-half1);
  line*=max(smoothstep(box.z-1.1,box.z-.5,q.x),smoothstep(.8,1.5,1.25*px/.09))*step(.001,tip)*smoothstep(.2,.7,q.x);
  vec3 stroke=mix(bare*exp(-(.70+.18*rough)*stain),vec3(.90,.17,.12),smoothstep(1.,4.,k));
  c=mix(c,stroke,line);
  // A small light goes with it.
  vec2 end=vec2(tip,bend(tip));float o=length(q-end)/max(1.,min(k*.8,6.));
  c=mix(c,vec3(1.,.42,.20),head*(.75*exp(-o*o*42.)+.22*exp(-o*3.2)));
  return c;
}`
