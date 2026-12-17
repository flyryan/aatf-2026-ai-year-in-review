import * as T from 'three'
import {type Designer,inst,v,cos,sin,PI} from './set.ts'
import {fract,mix,rand,sat,smooth,TAU} from './math.ts'
import {plate,glow, type Frame} from './frame.ts'
import {clocksAt} from '../content/story.ts'

export const liftOff=6.36
export const flying=(f:Frame)=>f.index===11&&f.t>=liftOff&&f.t<clocksAt

// Buildings are one draw call. The facade shader keeps the floors level even
// when a tower's setbacks and spire have different dimensions.
const windows=new T.ShaderMaterial({
  fog:false,
  vertexShader:`
    varying vec3 world, face, local;
    varying float building, distanceToEye;
    void main(){
      vec4 pos=instanceMatrix*vec4(position,1.);
      building=instanceMatrix[3].x;
      local=position*vec3(instanceMatrix[0][0],instanceMatrix[1][1],instanceMatrix[2][2]);
      world=pos.xyz;
      face=normal;
      vec4 eye=modelViewMatrix*pos;
      distanceToEye=-eye.z;
      gl_Position=projectionMatrix*eye;
    }
  `,
  fragmentShader:`
    varying vec3 world, face, local;
    varying float building, distanceToEye;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.123,.321,.171));
      q+=dot(q,q.yzx+31.32);
      return fract((q.x+q.z)*q.y);
    }
    void main(){
      float s=hash(vec2(building,11.));
      float x=abs(face.z)>.5?local.x:local.z;
      vec2 facade=vec2(x*2.38+building,world.y*1.27);
      vec2 cell=floor(facade), st=fract(facade);
      float n=hash(cell);
      vec3 color=mix(vec3(.006,.013,.037),vec3(.031,.078,.144),s);
      color*=.78-.23*face.z+.36*max(face.y,0.)+.39*face.x;
      float glass=step(.15,st.x)*step(st.x,.87)*step(.20,st.y)*step(st.y,.84);
      glass*=step(.12,fract(facade.x*.2))*step(.10,fract(facade.y*.17));
      vec3 lit=mix(vec3(.14,.68,.95),vec3(1.,.55,.128),step(.4,hash(vec2(cell.y,building))));
      float awake=smoothstep(.44,.61,n);
      color+=glass*(lit*awake*(.2+.57*n)+vec3(.014,.017,.028));
      color+=vec3(.009,.032,.06)*step(.916,fract(facade.x));
      color+=vec3(.09,.084,.044)*step(.94,fract(facade.y/5.));
      color=mix(color,vec3(.055,.12,.22),max(face.y,0.));
      color=mix(color,vec3(.055,.115,.195),smoothstep(16.,98.,distanceToEye));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }
  `
})

const center=(z:number)=>4.1*sin(z*.075)+2.2*cos(.196*z)
export function skydome(f:Frame){
 const {w,h,t,world:c}=f
 const p=sat((t-liftOff)/(clocksAt-liftOff))
 const s=f.mobile?Math.max(h*.91,w):Math.max(h*1.81,w*1.15)
 const ratio=s/1.77778
 c.save()
 const x=w/2-s*(.5+.03*cos(p*TAU))
 const y=h*(.46-.12*smooth(.28,.88,p))-ratio*.74
 plate(c,'night',x,y,s,ratio)
 glow(c,w*.48,h*.45,w*.39,'#ff96575e')
 c.restore()
}

export const boulevard:Designer=set=>{
 const {root,camera}=set
 const n=16,lanes=4,count=n*lanes*2
 const towers=set.batch(root,new T.BoxGeometry(),windows.clone(),count*3)
 const caps=set.batch(root,new T.BoxGeometry(),set.lit(0x466381),count*3)
 const shafts=set.batch(root,new T.CylinderGeometry(.052,.08,1,6),0xb48967,count)
 const lights=set.batch(root,new T.SphereGeometry(.132,8,6),set.flat(0xff5543),count)
 const wires=set.batch(root,new T.BoxGeometry(),set.flat(0xffcf70),count)
 set.stage.fog=new T.FogExp2(0x163759,.017)
 const beacon=new T.Color()
 for(let k=0;k<count;k++){
    const side=k%2?1:-1
    const lane=Math.floor(k/2)%lanes
    const z=58-(Math.floor(k/(lanes*2)))*8.79+rand(k+120)*3
    const x=center(z)+side*(8.7+lane*8.25+rand(k)*1.15)
    const sy=11+rand(k+408)*13.2+lane*3
    const sx=4.6+2.71*rand(k+92),sz=5.6+1.81*rand(k+104)
    const y=-8+sy*.5
    let top=y+sy/2
    for(let j=0;j<3;j++){
       const i=3*k+j
       const d=[1,.79,.45][j]
       const h=j===0?sy:j===1?1.46:1.02
       inst(towers,i,x,j===0?y:top+h/2,z,sx*d,h,sz*d)
       if(j)top+=h
       inst(caps,i,x,top,z,sx*d+.25,.137,sz*d+.25)
    }
    const mast=rand(k+983)*2+.79
    inst(shafts,k,x,top+mast*.5,z,1,mast,1)
    inst(lights,k,x,top+mast,z)
    inst(wires,k,x,y+sy/2-.15,z+sz/2+.01,sx,.085,.08)
    wires.setColorAt(k,beacon.set(k%4===1?0xd76361:k%4===0?0x78c4db:0xffcf70))
 }
 const road=set.box(root,70,.62,170,0x060d22,0,-.61,-13,0)
 const trails=set.batch(root,new T.BoxGeometry(1,1,1),set.flat(0xffffff),1000)
 const colors=new T.Color()
 for(let i=0;i<1000;i++)trails.setColorAt(i,colors.set([0x8bf3ff,0xffba4e,0xff6d3c,0xffedaf][i%4]))
 const ribbons=Array.from({length:9},(_,k)=>{
    const points=[]
    for(let j=0;j<=100;j++){
       const z=64-1.55*j
       const x=center(z)+(k-4)*.47+.26*sin(.14*z)
       points.push(v(x,.42+.09*cos(j*.32+k),z))
    }
    return set.obj(root,new T.TubeGeometry(new T.CatmullRomCurve3(points),160,k%3===1?.045:.022,6,false),
      set.flat(k%3===2?0xffb147:k%2?0x6dd6ff:0x2c92be))
 })
 return f=>{
   const {input,t,motion}=f
   const p=sat((t-liftOff)/(clocksAt-liftOff))
   const z=44-85*p,bank=smooth(.01,.39,p),rise=smooth(.14,.74,p)
   const x=center(z)+1.2*sin(p*PI)+input.x*.78
   const y=5-2*bank+15.3*rise+1.26*sin(6*p)+input.y*.45
   camera.clearViewOffset()
   camera.fov=(f.mobile?82:66)+9*(1-rise)
   camera.position.set(x,y,z)
   const forward=z-17
   camera.lookAt(center(forward)*.81,y+3.2-rise*5.64,forward)
   camera.rotateZ((motion?.142:0)*sin(p*TAU-.41)+input.x*.055)
   camera.updateProjectionMatrix()
   const vertical=smooth(.26,.88,p)
   for(let i=0;i<1000;i++){
     const side=i%2?1:-1
     const q=fract(rand(i+455)*1.13+p*(.37+.37*rand(i+12)))
     const az=z+5-q*74
     const phi=rand(i+333)*TAU+q*7+p*4
     const radius=1.16+rand(i+134)*3.2
     const ax=center(az)+radius*sin(phi)*.94
     const ay=.88+1.9*rand(i+3)+vertical*9.7+Math.pow(q,.92)*vertical*15+radius*.49*cos(phi)
     const size=.031+rand(i+18)*.039
     const drift=(center(az-.5)-center(az+.5))
     inst(trails,i,ax,ay,az,size,size,.4+.59*rand(i+1),.13*vertical,-drift-.093*side,.12)
   }
   trails.instanceMatrix.needsUpdate=true
   lights.scale.y=1+.0029*sin(t*4)
 }
}
