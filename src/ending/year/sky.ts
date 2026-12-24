// The night over the lake, for everything that fades into it.
export const nightSky=/* glsl */`
vec3 nightAt(vec3 r){
  vec3 c=mix(vec3(.0024,.0058,.0125),vec3(.0009,.0021,.0054),smoothstep(0.,.5,r.y));
  return c+vec3(.0052,.0118,.0225)*exp(-abs(r.y)*7.);
}
// What stands behind everything, above the horizon and in the water below it.
vec3 behind1(vec3 r){return nightAt(vec3(r.x,r.y<0.?-r.y*1.6:r.y,r.z));}`
