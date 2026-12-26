// The dive down the whirlpool with calmer light. Close to the lens the crests are so
// wide that a large part of the picture turns from dark to bright and back six times a
// second. WCAG 2.3.1 allows three. Here the light has two speeds near the lens: the
// broad arms turn slowly, and only the thin lines race past. The middle of the
// picture, the shape, the gold at the end and the speed of the dive stay as they are.
const turning=.5,spiral=1.6,placed=2,swing=2.6,bright=.08,drift=.25
// How wide a line gets at most, in heights of the picture.
const widest=.02,least=.2
// How bright the thin lines stay ahead of us, and the white foam on the pool before we
// are in the shaft. An upright picture is mostly foam then, and all of it races past.
const lines=.45,foam=.6
const f=(x:number)=>x.toFixed(4)
export function calmer(vertex:string,fragment:string){
  let v=vertex,p=fragment
  const once=(text:string,old:string,to:string)=>{
    if(text.split(old).length!==2)throw Error('calm: '+old)
    return text.replace(old,()=>to)
  }
  const after=(old:string,more:string)=>{p=once(p,old,old+more)}
  v=once(v,'varying float facing;','varying float facing;\nvarying vec3 sight;\nvarying vec3 shaftward;')
  v=once(v,'chart=position.xz;','chart=position.xz;sight=eye.xyz;shaftward=(modelViewMatrix*vec4(0.,-1.,0.,0.)).xyz;')
  after('varying float facing;','\nuniform float pixels;\nvarying vec3 sight;\nvarying vec3 shaftward;')
  // The arms hang on the direction we look in, not on the wall: how far off the middle
  // of the shaft, on the scale of a spiral that looks alike at every size, and which
  // way round. So neither the dive nor the turning of the lens moves them.
  after('float s=polar.y,r=polar.x;',`
  vec3 ray=normalize(sight),down=normalize(shaftward);
  vec3 right=normalize(vec3(1.,0.,0.)-down*down.x),up=cross(down,right);
  float off=acos(clamp(dot(ray,down),-1.,1.)),past=log(tan(clamp(.5*off,.02,1.5)));
  vec2 around=vec2(dot(ray,right),dot(ray,up));
  float calm=smoothstep(.12,.5,off)*smoothstep(27.5,28.5,seconds)*(1.-smoothstep(30.3,30.5,seconds));
  // The lines that rush past the edges of the picture are fainter than those ahead.
  float race=1.-calm*(1.-${f(lines)}*(1.-.8*smoothstep(.5,1.,off)));
  foamy=1.-${f(1-foam)}*smoothstep(.12,.5,off)*smoothstep(26.4,27.4,seconds)*(1.-smoothstep(30.3,30.5,seconds));
  float sheen=0.,swell=crest,comb=breaker;`)
  p=once(p,'vec3 whorl(','float foamy=1.;\nvec3 whorl(')
  p=once(p,'float white=exp(-18.*swirl)*','float white=foamy*exp(-18.*swirl)*')
  // Inside the shaft nothing is left of the pool's own surface, so it isn't worked out.
  const pool='vec3 base=whorl(chart,now,.71+.19*spark,.09+spark*.947-.97*quiet);'
  p=once(p,pool,pool.replace('vec3 base=','vec3 base=vec3(0.);if(dive*smoothstep(.085,.493,s)<1.)base='))
  // Seen from close by a line grows as wide as an arm. Here it stays a line.
  // How wide follows from how fast the pattern changes from pixel to pixel. On its crests
  // and in its troughs that is nothing at all, and the line would go out in dark dots.
  // So it counts at least a part of how fast we move across the pattern.
  after('float glint=abs(fine-.49+.107*crest);',`
    vec2 pace=fwidth(curls+vec2(1.527*s+fall*6.4,.17*seconds)+.24*foamField);
    glint+=calm*glint/max(max(fwidth(fine+.107*crest),${f(least)}*length(pace)),1.e-6)/(18.*pixels*${f(widest)});`)
  after('float edge=smoothstep(.36,.83,crest*.51+.29*fold+.34*foamField);',`
    float slowFoam=foamField;
    if(calm>0.){
      vec2 slow=turn(${f(placed)}+${f(turning)}*(29.6-seconds)+${f(spiral)}*past)*normalize(around);
      float outward=.5*past-${f(drift)}*(seconds-29.6);
      float slowFold=clouds(2.8*slow+vec2(outward,-.05*seconds));
      slowFoam=clouds(4.9*slow+vec2(.05*seconds,1.4*outward)+.48*slowFold);
      swell=${f(bright)}+${f(swing)}*(slowFold-.5);comb=${f(bright)}+${f(swing)}*(slowFoam-.5);
      wide=mix(wide,smoothstep(.27,.79,.39*slowFold+.2254+.35*slowFoam+.17*swell),calm);
      edge=mix(edge,smoothstep(.36,.83,swell*.51+.29*slowFold+.34*slowFoam),calm);
      sheen=smoothstep(.1,.9,comb);
      fold=mix(fold,slowFold,calm);
    }`)
  after('float sparkle=pow(max(.0,1.-glint*2.75),7.)*(.27+.73*edge);','foam*=race;sparkle*=race;')
  after('float rim=exp(-6.*abs(.32-breaker+.24*fold+.17*fine));',`
    top=mix(top,smoothstep(.08,1.,comb+.32*(slowFoam-.5)),calm);
    rim=mix(rim,exp(-6.*abs(.32-comb+.24*fold+.083)),calm);`)
  after('float fresnel=dive*smoothstep(.081,.289,s)*rimLight;',`
  fresnel=mix(fresnel,dive*smoothstep(.081,.289,s)*.45*sheen,calm);`)
  p=once(p,'(.53+.27*crest+.19*breaker);','(.53+mix(.27*crest+.19*breaker,.27*swell+.19*comb,calm));')
  return {vertex:v,fragment:p}
}
