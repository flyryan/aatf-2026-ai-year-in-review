// The paper of src/ending/landing/macro.ts, line for line, so that the first
// picture of the credits is the last one of the landing. Change both together.
export const fibres=/* glsl */`
float hash1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+1.),f.x),f.y);}
// Long thin threads that bend: the ridges of a stretched noise.
float threads(vec2 p,float a,float wide,float n){
  float s=sin(a),c=cos(a);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
  p.y+=1.6*sin(p.x*.16+n)+.9*(noise1(p*.23+n)-.5)*4.;
  float r=1.-abs(2.*noise1(vec2(p.x*.085+n*3.1,p.y*wide+n))-1.);
  return pow(r,14.)*smoothstep(.35,.7,noise1(p*vec2(.06,.33)+n*7.));
}
float height(vec2 p){
  float felt=noise1(p*.55+3.)*.55+noise1(p*1.35+9.)*.30+noise1(p*3.1)*.16;
  float f=threads(p,.3,1.1,1.)+.9*threads(p,1.35,1.3,5.)+.8*threads(p,2.4,1.2,11.)+.6*threads(p,-.35,1.9,17.);
  return felt*.95+f*.40+.10*noise1(p*8.5);
}
// What the page is multiplied with. p in the page's own units.
vec3 fibre(vec2 p,float scale){
  float e=max(.10,1.1/scale),h=height(p),x=height(p+vec2(e,0.)),y=height(p+vec2(0.,e));
  vec2 g=vec2(x-h,y-h)/e;
  float lit=dot(g,normalize(vec2(-.62,-.78)));
  float shade=clamp(.30-lit*.42+(.52-h)*.16,0.,1.);
  vec3 c=1.-shade*vec3(.23,.29,.40);
  float dark=threads(p+31.,.9,2.3,23.)*step(.62,noise1(p*.045+3.));
  return c*(1.-dark*vec3(.10,.17,.24));
}`
