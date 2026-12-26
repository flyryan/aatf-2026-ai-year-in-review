import {AdditiveBlending,BufferAttribute,BufferGeometry,DoubleSide,Group,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,PlaneGeometry,ShaderMaterial,Vector3} from 'three'
import {rand} from '../../stage/math.ts'

// What burns outside is only seen through the hall's windows (world/glsl.ts, windowAt).
export const windows=/* glsl */`
float win(vec2 zy,float soft,float grid){
  float x=(fract(zy.x/6.4)-.5)*6.4,arch=zy.y<17.?abs(x)-1.6:length(vec2(x,zy.y-17.))-1.6;
  vec2 bar=abs(fract(vec2(x/1.0667+.5,(zy.y-1.1)/1.59))-.5)*vec2(1.0667,1.59);
  float bars=max(smoothstep(.045+soft,.045-soft*.5,.5333-bar.x),smoothstep(.045+soft,.045-soft*.5,.795-bar.y));
  return smoothstep(soft,-soft,arch)*smoothstep(1.1-soft,1.1+soft,zy.y)*(1.-.9*grid*bars);
}
float outside(vec3 w){vec3 d=w-cameraPosition;float s=(13.2-cameraPosition.x)/max(.01,d.x);return d.x<.01||s>1.?0.:win((cameraPosition+d*s).zy,.02,1.);}`
// The glass is a wall for the depth: what burns behind it is drawn at its depth, so pillars still stand before it.
const glass=/* glsl */`vec4 behind(vec3 p,vec3 c){vec4 a=projectionMatrix*viewMatrix*vec4(p,1.);vec3 d=c-cameraPosition;float s=(13.15-cameraPosition.x)/max(.01,d.x);if(d.x<.01||s>1.)return a;vec4 b=projectionMatrix*viewMatrix*vec4(cameraPosition+d*s,1.);a.z=b.z/b.w*a.w;return a;}`
const plain={transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide} as const
// A gold willow: rays that slow down, hang, and fall as embers.
export function willow(at:Vector3){
  const n=150,seg=14,g=new InstancedBufferGeometry(),p:number[]=[],o:number[]=[],a=new Float32Array(n*4)
  for(let i=0;i<=seg;i++){p.push(i/seg,-1,0,i/seg,1,0);if(i<seg)o.push(i*2,i*2+2,i*2+3,i*2,i*2+3,i*2+1)}
  for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,q=i*2.39996,r=Math.sqrt(1-z*z);a.set([r*Math.cos(q),z,r*Math.sin(q),rand(i*3.1)],i*4)}
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(o);g.setAttribute('ray',new InstancedBufferAttribute(a,4));g.instanceCount=n
  const u={age:{value:-1},centre:{value:at},power:{value:1}}
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:u,
    vertexShader:/* glsl */`${glass}uniform float age;uniform vec3 centre;attribute vec4 ray;varying vec3 w;varying float y,k,seed;
    vec3 at(float s){s=max(s,0.);float r=(4.4+2.2*ray.w)*(1.-exp(-s*2.3));return (modelMatrix*vec4(centre,1.)).xyz+ray.xyz*r-vec3(0.,.55*s*s+.25*s*s*s*.4,0.);}
    void main(){float s=age-position.x*min(.55+.35*age,age);vec3 p=at(s),d=at(s+.02)-at(s-.02),e=cameraPosition-p,c=cross(e,d);c/=max(length(c),1e-5);
      p+=c*position.y*length(e)*.0024*(1.-.6*position.x);w=p;y=position.y;k=position.x;seed=ray.w;gl_Position=age<0.?vec4(3.,3.,3.,1.):behind(p,p);}`,
    fragmentShader:/* glsl */`uniform float age,power;varying vec3 w;varying float y,k,seed;${windows}
    void main(){float a=exp(-y*y*4.)*pow(max(0.,1.-k),1.3)*(.55+.45*sin(seed*90.+age*(9.+seed*7.)))*exp(-age*.42)*power;vec3 c=mix(vec3(1.,.55,.16),vec3(1.,.86,.6),exp(-age*3.)*.8+.2*(1.-k));gl_FragColor=vec4(c*a*2.6*outside(w),1.);}`}))
  m.frustumCulled=false;m.layers.set(1);m.renderOrder=6
  const halo=new Mesh(new PlaneGeometry(1,1),new ShaderMaterial({...plain,uniforms:u,
    vertexShader:`${glass}varying vec2 q;varying vec3 w;uniform vec3 centre;void main(){q=uv*2.-1.;vec4 c=modelMatrix*vec4(centre,1.),v=viewMatrix*c;v.xy+=q*20.;w=(inverse(viewMatrix)*v).xyz;gl_Position=behind(w,w);}`,
    fragmentShader:`uniform float age,power;varying vec2 q;varying vec3 w;${windows}void main(){float r=length(q);float a=age<0.?0.:(exp(-r*r*7.)*.30+exp(-r*r*160.)*4.*exp(-age*9.))*exp(-age*1.1)*power*smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(1.,.66,.28)*a*outside(w),1.);}`}))
  halo.frustumCulled=false;halo.layers.set(1);halo.renderOrder=5
  const root=new Group();root.add(m,halo)
  return {root,set(age:number){u.age.value=age;root.visible=age>=0},dispose(){g.dispose();m.material.dispose();halo.geometry.dispose();halo.material.dispose()}}
}
// The one light with a tail, wherever it goes: way(t) says where it is.
export function light(way:(t:number)=>Vector3){
  const seg=40,g=new PlaneGeometry(1,1),tail=new InstancedBufferGeometry(),p=new Float32Array((seg+1)*6),o:number[]=[]
  for(let i=0;i<=seg;i++){p.set([i/seg,-1,0,i/seg,1,0],i*6);if(i<seg)o.push(i*2,i*2+2,i*2+3,i*2,i*2+3,i*2+1)}
  const at=new BufferAttribute(new Float32Array((seg+1)*6),3),to=new BufferAttribute(new Float32Array((seg+1)*6),3)
  tail.setAttribute('position',new BufferAttribute(p,3));tail.setAttribute('at',at);tail.setAttribute('to',to);tail.setIndex(o);tail.instanceCount=1
  const u={centre:{value:new Vector3()},power:{value:0},out1:{value:0},size:{value:.5}}
  const head=new Mesh(g,new ShaderMaterial({...plain,uniforms:u,vertexShader:`${glass}uniform vec3 centre;uniform float size;varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;vec4 c=modelMatrix*vec4(centre,1.),v=viewMatrix*c;float s=max(size,-v.z*.030);v.xy+=q*s;w=(inverse(viewMatrix)*v).xyz;gl_Position=behind(w,w);}`,
    fragmentShader:`uniform float power,out1;varying vec2 q;varying vec3 w;${windows}void main(){float r=length(q),a=exp(-r*r*90.)*7.+exp(-r*r*14.)*.55+exp(-r*r*3.5)*.10;gl_FragColor=vec4(vec3(1.,.80,.50)*a*smoothstep(1.,.6,r)*power*(out1>.5?outside(w):1.),1.);}`}))
  const trail=new Mesh(tail,new ShaderMaterial({...plain,uniforms:u,vertexShader:`${glass}attribute vec3 at;attribute vec3 to;varying float y,k;varying vec3 w;void main(){vec3 at1=(modelMatrix*vec4(at,1.)).xyz,e=cameraPosition-at1,c=cross(e,to);c/=max(length(c),1e-5);w=at1+c*position.y*max(.012,length(e)*.0022)*(1.-.7*position.x);y=position.y;k=position.x;gl_Position=behind(w,at1);}`,
    fragmentShader:`uniform float power,out1;varying float y,k;varying vec3 w;${windows}void main(){gl_FragColor=vec4(vec3(1.,.62,.24)*exp(-y*y*4.)*pow(max(0.,1.-k),1.8)*power*1.3*(out1>.5?outside(w):1.),1.);}`}))
  const root=new Group();root.add(head,trail);for(const m of [head,trail]){m.frustumCulled=false;m.layers.set(1);m.renderOrder=7}
  return {root,set(t:number,power:number,size:number,out:boolean,long=.5){
    root.visible=power>.002;if(!root.visible)return
    const c=way(t);u.centre.value.copy(c);u.power.value=power;u.size.value=size;u.out1.value=out?1:0
    for(let i=0;i<=seg;i++){const a=way(t-long*i/seg),b=way(t-long*i/seg+.012);for(const j of [0,1]){at.setXYZ(i*2+j,a.x,a.y,a.z);to.setXYZ(i*2+j,b.x-a.x,b.y-a.y,b.z-a.z)}}
    at.needsUpdate=to.needsUpdate=true
  },dispose(){g.dispose();tail.dispose();head.material.dispose();trail.material.dispose()}}
}

// Lights that come from the film before and gather in his lamp.
export function gather(n:number,from:(i:number)=>Vector3,to:Vector3,when:(i:number)=>readonly[number,number]){
  const seg=22,g=new InstancedBufferGeometry(),p:number[]=[],o:number[]=[],a=new Float32Array(n*3),b=new Float32Array(n*4)
  for(let i=0;i<=seg;i++){p.push(i/seg,-1,0,i/seg,1,0);if(i<seg)o.push(i*2,i*2+2,i*2+3,i*2,i*2+3,i*2+1)}
  for(let i=0;i<n;i++){const v=from(i),[x,y]=when(i);a.set([v.x,v.y,v.z],i*3);b.set([x,y,rand(i*7.7),rand(i*3.9)],i*4)}
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(o);g.setAttribute('start',new InstancedBufferAttribute(a,3));g.setAttribute('when',new InstancedBufferAttribute(b,4));g.instanceCount=n
  const u={t:{value:-9},goal:{value:to}}
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:u,vertexShader:`uniform float t;uniform vec3 goal;attribute vec3 start;attribute vec4 when;varying float y,k,on;
    vec3 at(float s){float q=clamp((s-when.x)/(when.y-when.x),0.,1.);q=q*q*(3.-2.*q);vec3 m=mix(start,goal,.55)+vec3(sin(when.z*40.)*1.1,.9+1.1*when.w,.9*cos(when.z*40.));return mix(mix(start,m,q),mix(m,goal,q),q);}
    void main(){float s=t-position.x*.30;vec3 c=(modelMatrix*vec4(at(s),1.)).xyz,d=at(s+.02)-at(s-.02)+vec3(1e-6),e=cameraPosition-c,x=cross(e,d);x/=max(length(x),1e-6);vec3 p=c+x*position.y*length(e)*.0028*(1.-.6*position.x);y=position.y;k=position.x;on=smoothstep(when.x,when.x+.25,t)*(1.-smoothstep(when.y,when.y+.12,t));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'varying float y,k,on;void main(){gl_FragColor=vec4(vec3(1.,.66,.26)*exp(-y*y*4.)*pow(max(0.,1.-k),1.6)*on*1.7,1.);}'}))
  m.frustumCulled=false;m.layers.set(1);m.renderOrder=7
  // Each has a round head.
  const h=new InstancedBufferGeometry();h.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));h.setIndex([0,1,2,0,2,3]);h.setAttribute('start',g.getAttribute('start'));h.setAttribute('when',g.getAttribute('when'));h.instanceCount=n
  const heads=new Mesh(h,new ShaderMaterial({...plain,uniforms:u,vertexShader:`uniform float t;uniform vec3 goal;attribute vec3 start;attribute vec4 when;varying vec2 q;varying float on;
    void main(){float s=clamp((t-when.x)/(when.y-when.x),0.,1.);s=s*s*(3.-2.*s);vec3 m=mix(start,goal,.55)+vec3(sin(when.z*40.)*1.1,.9+1.1*when.w,.9*cos(when.z*40.));q=position.xy;on=smoothstep(when.x,when.x+.25,t)*(1.-smoothstep(when.y,when.y+.12,t));
      vec4 v=modelViewMatrix*vec4(mix(mix(start,m,s),mix(m,goal,s),s),1.);v.xy+=q*-v.z*.024;gl_Position=projectionMatrix*v;}`,
    fragmentShader:'varying vec2 q;varying float on;void main(){float r=length(q);gl_FragColor=vec4(vec3(1.,.72,.34)*(exp(-r*r*60.)*4.+exp(-r*r*8.)*.35)*smoothstep(1.,.6,r)*on,1.);}'}))
  heads.frustumCulled=false;heads.layers.set(1);heads.renderOrder=8
  const root=new Group();root.add(m,heads)
  return {root,set(t:number){u.t.value=t;root.visible=t<2.4},dispose(){g.dispose();m.material.dispose();h.dispose();heads.material.dispose()}}
}
// A gold thread through given points, shown from its start up to `show`. Gold is what the machine makes.
export function gilt(count:number,wide=.0045){
  const at=new BufferAttribute(new Float32Array(count*6),3),to=new BufferAttribute(new Float32Array(count*6),3),side=new Float32Array(count*4),o:number[]=[],g=new BufferGeometry()
  for(let i=0;i<count;i++){side.set([i/(count-1),-1,i/(count-1),1],i*4);if(i)o.push(i*2-2,i*2,i*2+1,i*2-2,i*2+1,i*2-1)}
  g.setAttribute('position',at);g.setAttribute('to',to);g.setAttribute('side',new BufferAttribute(side,2));g.setIndex(o)
  const u={show:{value:[0,0]},glow:{value:1}}
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:u,vertexShader:`attribute vec3 to;attribute vec2 side;varying vec2 q;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz,e=cameraPosition-p,c=cross(e,to);c/=max(length(c),1e-5);q=side;gl_Position=projectionMatrix*viewMatrix*vec4(p+c*side.y*length(e)*${wide.toFixed(5)},1.);}`,
    fragmentShader:'uniform vec2 show;uniform float glow;varying vec2 q;void main(){float a=exp(-q.y*q.y*40.)*1.0+exp(-q.y*q.y*5.)*.10;a*=smoothstep(0.,.01,show.y-q.x)*smoothstep(0.,.01,q.x-show.x);gl_FragColor=vec4(vec3(1.,.66,.24)*a*glow,1.);}'}))
  m.frustumCulled=false;m.layers.set(1);m.renderOrder=7
  const root=new Group();root.add(m)
  return {root,points(p:readonly Vector3[]){p.forEach((v,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];for(const j of [0,1]){at.setXYZ(i*2+j,v.x,v.y,v.z);to.setXYZ(i*2+j,b.x-a.x,b.y-a.y,b.z-a.z)}});at.needsUpdate=to.needsUpdate=true},
    set(from:number,upto:number,glow=1){u.show.value[0]=from;u.show.value[1]=upto;u.glow.value=glow;root.visible=glow>.003&&upto>from},dispose(){g.dispose();m.material.dispose()}}
}
