import * as T from 'three'
import {calmer} from '../../september/calm.ts'

// Teach the shaders of the film's library its three states. \`clayAt\` and
// \`filmAt\` are heights: whatever is above them has got that far. \`keep\` is how
// much of the whirl in the shaft is left.
export const stateUniforms=()=>({clayAt:{value:1e6},filmAt:{value:1e6},keep:{value:1}})
const front=`
uniform float clayAt,filmAt,keep;
float edgeAt(float a,float y){return y+.5*sin(a*3.+1.3)+.22*sin(a*11.+y)+.1*sin(a*29.);}
vec3 brink(float d,vec3 ink){return ink*(.95*exp(-abs(d)*5.5)+.13*exp(-max(d,0.)*.55)*step(0.,d));}
`
export function teach(world:T.Scene,u:ReturnType<typeof stateUniforms>){
  const seen=new Set<T.Material>()
  world.traverse(o=>{
    const m=(o as T.Mesh).material as T.ShaderMaterial|undefined
    if(!m||seen.has(m))return
    seen.add(m)
    Object.assign(m.uniforms,u)
    let f=m.fragmentShader,v=m.vertexShader
    // The film's own whirlpool turns from dark to bright too often for a whole company to watch.
    if(v.includes('varying vec2 polar')&&!v.includes('shaftward'))({vertex:v,fragment:f}=calmer(v,f))
    if(v.includes('attribute vec4 socket')||v.includes('attribute vec3 sender')){
      // Lamps and messages belong to the finished film.
      const y=v.includes('attribute vec4 socket')?'socket.y':'route(clamp((seconds-stamp.x)/stamp.y,0.,1.)).y'
      m.vertexShader='uniform float filmAt;\n'+v.replace('void main(){',`void main(){
        if(${y}<filmAt+.4){gl_Position=vec4(-3.,0.,0.,1.);return;}`)
      return
    }
    if(v.includes('varying vec2 polar')||v.includes('varying float light')){
      const points=v.includes('varying float light')
      // Over his room, whatever of it still stands in the way.
      if(!points)Object.assign(m,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
      m.vertexShader='varying float high;\n'+v.replace(/gl_Position=projectionMatrix\*(eye|view);/,'$&high=(modelMatrix*vec4(p,1.)).y;')
      m.fragmentShader='varying float high;\n'+front+f.replace('void main(){','void painted(){')+(points?`
      void main(){if(high<filmAt-1.)discard;painted();gl_FragColor.a*=keep;}`:`
      void main(){
        // The pool is flat. The light runs across it from the rim, or all of it would flash at once.
        // The shaft gets narrower all the way down, so the same sweep reaches its bottom.
        float r=length(chart),d=.1*high-filmAt-12.*(1.-min(r,1.));
        // The glow at the bottom has no plain version. It is there, with the end of the shaft
        // around it, before the card in front of it goes.
        float lit=1.-smoothstep(-5.,0.,filmAt);
        d=max(d,mix(d,3.,lit*smoothstep(.5,.75,polar.y)));
        if(polar.y>1.){
          if(lit<=0.)discard;
          painted();
          gl_FragColor=min(gl_FragColor,1.)*keep*lit;gl_FragColor.rgb*=mix(vec3(.80,.48,.24),vec3(1.),keep*keep*keep);
          return;
        }
        painted();
        vec4 done=gl_FragColor;
        if(high<clayAt)discard;
        // Water in the plain version: grooves turned into a smooth block.
        float groove=.5+.5*cos(r*44.);
        vec3 clay=vec3(.050,.215,.245)*(.34+.72*groove)*(.62+.5*abs(facing))+vec3(.20,.34,.33)*pow(groove,9.)*.35;
        vec3 c=mix(clay,done.rgb,smoothstep(0.,1.,d));
        c+=.35*brink(high-clayAt,vec3(.75,.80,.74))+brink(d,vec3(1.,.72,.33));
        // On its way out the gold cools to amber: bright yellow over the blue plan would turn green.
        gl_FragColor=min(vec4(c,done.a),1.)*keep;gl_FragColor.rgb*=mix(vec3(.80,.48,.24),vec3(1.),keep*keep*keep);
      }`)
      return
    }
    const floorOnly=!f.includes('varying vec3 norm')
    m.fragmentShader=front+f.replace('void main(){','void painted(){')+`
    void main(){
      float a=atan(pos.x,pos.z),y=edgeAt(a,pos.y)${floorOnly?'+(length(pos.xz)-22.)*.32':''};
      if(y<clayAt)discard;
      ${floorOnly?'if(length(pos.xz)<15.22)discard;':''}
      vec3 c=vec3(0.);
      float d=y-filmAt;
      vec3 N=${floorOnly?'vec3(0.,1.,0.)':'normalize(norm)*(gl_FrontFacing?1.:-1.)'};
      vec3 V=normalize(cameraPosition-pos);
      if(dot(N,V)<0.)N=-N;
      vec3 L=vec3(6.,15.,-5.)-pos;float l=length(L);L/=l;
      float key=max(0.,dot(N,L)*.75+.25)*3.4/(1.+.0050*l*l);
      vec3 base=vec3(.50,.47,.43);
      ${f.includes('uniform sampler2D books')?`
      vec2 cell=vec2((a/6.28318531+.5)*50.,pos.y/3.65);vec2 k=fract(cell);
      float post1=smoothstep(.03,.055,min(k.x,1.-k.x));
      float shelf=smoothstep(.0,.03,abs(fract((k.y-.02)/.184+.5)-.5)*.184);
      base*=mix(1.25,.62,post1*shelf);`:''}
      ${f.includes('uniform vec3 patina')?'base*=.85+.35*step(.6,patina.x);':''}
      vec3 clay=base*(vec3(.05,.075,.11)+vec3(1.18,.97,.72)*key);
      clay+=base*vec3(.05,.09,.13)*(.5+.5*N.y);
      clay=mix(vec3(.02,.05,.08),clay,exp(-length(cameraPosition-pos)*.019));
      if(d>0.){painted();c=mix(clay,gl_FragColor.rgb,smoothstep(0.,1.4,d));}else c=clay;
      c+=brink(y-clayAt,vec3(.75,.80,.74))+brink(d,vec3(1.,.72,.33));
      gl_FragColor=vec4(c,1.);
    }`
  })
}
