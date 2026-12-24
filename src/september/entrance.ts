import {type C,TAU,ease,windowed,oval,sheet,spot,tint,paint,mix,pulse,safari} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {travel} from './camera.ts'
import {water} from './light.ts'
import type {Studio} from '../overture/studio.ts'

export const screenVertex=`
varying vec2 xy;
void main(){
  xy=uv*2.-1.;
  gl_Position=vec4(position.xy,0.,1.);
}`

export const tunnelFragment=water+`
varying vec2 xy;
uniform float seconds;
uniform float ratio;
uniform vec2 center;
void main(){
  vec2 uv=xy;
  vec2 q=vec2((uv.x-center.x)*ratio,uv.y-center.y)/min(ratio,1.);
  float r=max(.013,length(q));
  float z=.81/(.15+r);
  float t=seconds-4.2;
  float k=z*1.71-.82*t;
  vec2 w=turn(k*.4-.37*t)*(q/r);
  vec2 p=vec2(2.45*w.x,2.45*w.y);
  float medium=clouds(p+.82*vec2(k,k*.28));
  float fine=clouds(2.85*p+2.31*vec2(k,.153*k)+.96*medium);
  float fog=clouds(1.26*p+vec2(k,-.14*k)+fine*.23);
  float edge=exp(-18.*abs(.46-medium*.56-fog*.17-.28*fine));
  float bands=smoothstep(.429,.78,fine*.3+medium*.7);
  float shaft=pow(clamp(fog*.73+.44*medium,0.,1.),4.);
  vec3 col=vec3(.008,.046,.085)+vec3(.01,.103,.108)*medium;
  col+=vec3(.036,.186,.202)*(bands+edge*.48);
  col+=vec3(.277,.411,.36)*shaft;
  col*=.29+.75*smoothstep(.035,.72,r);
  col+=exp(-r*6.)*vec3(.076,.234,.247);
  col+=exp(-r*3.66)*vec3(.514,.293,.047)*smoothstep(7.1,9.45,seconds);
  col*=1.-.48*smoothstep(.85,2.,r);
  col+=vec3(.018*(fleck(gl_FragCoord.xy)-.5));
  gl_FragColor=vec4(col,1.);
}`

// Where light is added, Safari takes up to forty times as long over a
// gradient as over a picture of it. Paint each glow once there.
const glows=new Map<string,HTMLCanvasElement>()
function glow(c:C,x:number,y:number,rx:number,ry:number,...colors:string[]){
  if(!safari){spot(c,x,y,rx,ry,...colors);return}
  const kind=colors.join()
  let picture=glows.get(kind)
  if(!picture){
    const s=sheet(512,512)
    spot(s,256,256,256,256,...colors)
    glows.set(kind,picture=s.canvas)
  }
  c.drawImage(picture,x-rx,y-ry,2*rx,2*ry)
}
export function star(c:C,x:number,y:number,r:number,rotation=0,shine=spot){
  if(r<.02)return
  c.save();c.translate(x,y);c.rotate(rotation)
  c.scale(r,r)
  c.globalCompositeOperation='lighter'
  shine(c,0,0,2.4,2.4,'#ffca8adc','#fd922532','#f6790700')
  paint(c,'M0-1.62Q.08-.1 1.14 0Q.08.07 0 1.62Q-.08.1-1.14 0Q-.06-.1 0-1.62Z','#fff5c9')
  oval(c,0,0,.223,.21,'#fffbea')
  c.restore()
}

function bubble(c:C,x:number,y:number,r:number,life:number,rotation:number){
  if(life<.008||r<.45)return
  c.save()
  c.translate(x,y);c.rotate(rotation);c.scale(r,r)
  c.globalAlpha*=life
  const radial=c.createRadialGradient(0,0,0,0,0,1)
  for(const [p,col] of [[0,'#518d9d00'],[.68,'#65b0cd0b'],[.89,'#77c5d129'],[.974,'#a6dae54f'],[1,'#efffece8']] as const)
    radial.addColorStop(p,col)
  oval(c,0,0,1,1,radial)
  c.clip(new Path2D('M-1 0 A1 1 0 1 0 1 0 A1 1 0 1 0 -1 0'))
  c.globalCompositeOperation='screen'
  spot(c,-.55,-.6,.77,.66,'#ffedbfa6','#a7d4e424','#87ceff00')
  oval(c,-.54,-.6,.249,.105,'#fff4d8d7',-.68)
  oval(c,-.24,-.8,.068,.041,'#ffffecc4',-.36)
  oval(c,.61,.67,.133,.026,'#fff6d3de',-.67)
  paint(c,'M.12 .96Q.785 .892 .938 .29Q.725 .65 .12 .96Z','#f2ffed69')
  paint(c,'M-.865 -.25Q-.86 .55 -.441 .755',null,.014,'#8bdce39b')
  c.restore()
}

export function center(t:number,w:number,h:number){
  const phone=1-ease(.89,1.3,w/h)
  const curve=windowed(t,4.04,6.58,8.64,10.12)
  return [w*(.5+.152*(1-phone)*curve),h*(.5+(.067+.118*phone)*curve)] as const
}

// A single reflection falls back into the glass. Only the part under the
// meniscus opens up. At full frame we can draw directly in camera pixels.
export function desk(c:C,w:number,h:number,room:Studio,t:number,reduced:boolean,
  tunnel:(right:boolean,bottom:boolean)=>void){
  const u=travel(t,[[0,16.43],[1.93,17.78],[3.07,18.71],[4.38,20.34],[5.4,21.18]])
  const approach=reduced?0:ease(3.62,5.08,t)
  room.draw(c,w,h,u,reduced,undefined,{approach,surface:g=>{
    const fall=ease(1.21,2.87,t)
    const x=-25*(1-fall)+Math.sin(t*3.2)*(1-fall)*3
    const y=-10+68*fall*fall
    const touch=pulse(t,2.865,.148)
    const k=ease(.36,1.23,t)*(1-ease(2.87,3.3,t))
    g.save()
    g.globalAlpha*=k
    g.globalCompositeOperation='screen'
    spot(g,x,y,24+touch*29,21+touch*28,'#fff9bf','#feb13142','#ffa63700')
    star(g,x,y,5.2+5.7*touch+t*.956,t*.52,glow)
    spot(g,x,58,11,1.1+fall*2.1,'#ffd868a5','#ea913e00')
    g.restore()
    for(let n=0;n<4;n++){
      const f=ease(2.79+.15*n,4.43+.14*n,t)
      if(!f||f>=1)continue
      g.save()
      g.globalAlpha*=Math.sqrt(1-f)*.9
      oval(g,0,58,48*f,8.28*f,'#edc36507',0,.22+.56*(1-f),'#fff5cf')
      g.restore()
    }
    if(t>2.85&&!reduced){
      const entry=ease(2.86,4.16,t)
      const m=g.getTransform()
      const z=m.transformPoint(new DOMPoint(0,58))
      // The lens comes all the way down to the water. Hold its physical rim
      // in glass coordinates until both edges have passed the camera.
      g.save()
      g.beginPath();g.ellipse(0,58,55.4,9.29,0,0,TAU);g.clip()
      g.save()
      g.setTransform(1,0,0,1,0,0)
      g.globalAlpha*=entry
      const [cx,cy]=center(t,w,h)
      const k=.34+.66*approach
      const left=mix(z.x,cx,approach),top=mix(z.y,cy,approach)
      const sx=Math.max(k,Math.min(1,1.22*55.4*m.a/Math.min(cx,w-cx)))
      const sy=Math.max(k*.42,Math.min(1,1.16*9.29*m.a/Math.min(cy,h-cy)))
      g.translate(left,top)
      g.scale(sx,sy)
      g.translate(-cx,-cy)
      // The water reaches full size before its middle is in place, so near the
      // end the opening looks past its right and bottom edges.
      tunnel(left+sx*(w-cx)<Math.min(w,z.x+55.4*m.a),top+sy*(h-cy)<Math.min(h,z.y+9.29*m.a))
      g.restore()
      g.translate(0,58);g.scale(1,.168)
      g.globalAlpha*=entry*(1-ease(4.31,4.93,t))
      const halo=g.createRadialGradient(0,0,0,0,0,56)
      halo.addColorStop(0,'#34647500');halo.addColorStop(.49,'#50b0b319')
      halo.addColorStop(.875,'#6fd1cc88');halo.addColorStop(1,'#ffedc5d4')
      g.fillStyle=halo;g.fillRect(-56,-56,112,112)
      for(let j=0;j<58;j++){
        g.beginPath()
        const d=rand(j*19+5)
        for(let i=0;i<20;i++){
          const a=TAU*rand(j*67+8)-3.46*t+.075*i
          const r=55-31*d-i*(.37+d*.62)
          g.lineTo(r*Math.cos(a),r*Math.sin(a))
        }
        g.strokeStyle=j%3?'#beeff840':'#ffd77787'
        g.lineWidth=.16+.91*rand(1.7*j);g.stroke()
      }
      g.restore()
    }
  }})
}

export function current(c:C,w:number,h:number,t:number,water?:HTMLCanvasElement,right=false,bottom=false){
  const [cx,cy]=center(t,w,h),m=Math.min(w,h)
  if(water){
    // Past an edge the water goes on as its own mirror image. The picture
    // itself lies on top, two pixels over the joint.
    for(const [x,y] of [[right&&bottom,right&&bottom],[right,false],[false,bottom]])if(x||y){
      c.save()
      c.translate(x?2*w-2:0,y?2*h-2:0);c.scale(x?-1:1,y?-1:1)
      c.drawImage(water,0,0,w,h)
      c.restore()
    }
    c.drawImage(water,0,0,w,h)
  }else{
    c.fillStyle='#061d2b';c.fillRect(0,0,right?1.2*w:w,bottom?1.2*h:h)
    for(let j=0;j<54;j++){
      c.beginPath()
      for(let i=0;i<80;i++){
        const f=i/80,r=m*(.02+2*f*f),a=j*.94+f*4-t*.55
        c.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))
      }
      c.lineWidth=rand(j)*m*.103;c.strokeStyle='#59d5d50c';c.stroke()
    }
  }
  // Distances evolve in camera space. The accelerating parallax comes
  // from travelling into the coil, with no rescaling of the room plate.
  for(let i=0;i<220;i++){
    const life=(rand(i+301)*8.3+t*(.53+.52*rand(715+i)))%3.1/3.1
    const a=TAU*rand(17+i)-life*2.96-.42*t+i*.041
    const b=.18+.46*rand(i*3.6+24),r=m*b*(.037+life*.41)/(1.037-life)
    const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a)
    if(x<-.27*m||x>w+.27*m||y<-.27*m||y>h+.27*m)continue
    const size=(.0014+rand(i+711)*.004)*m/(1.065-life)
    const alpha=windowed(life,0,.16,.84,.98)
    if(i%11===0){
      bubble(c,x,y,size*4.5,alpha*.87,-.54+.32*Math.sin(a))
      continue
    }
    c.save();c.globalAlpha*=alpha*(.26+.54*rand(133+i));c.translate(x,y);c.rotate(a-.65*(1-life))
    c.globalCompositeOperation='lighter'
    const hot=rand(i*25.9)>.29
    glow(c,0,0,size*4,size*3.1,hot?'#ff992778':'#7ae8ee5b','#ff7b1600')
    oval(c,0,0,size*(.61+.39*life),size*.29,hot?'#ffedac':'#bbf7ff')
    c.restore()
  }
}

// The library first appears refracted inside the nearest bubble. The rim
// travels completely outside the canvas before the next picture takes over.
export function lens(c:C,w:number,h:number,t:number,paintHall:()=>void){
  const [cx,cy]=center(t,w,h),small=Math.min(w,h)
  if(t>=10.5){paintHall();return}
  const u=ease(7.09,10.5,t)
  const r=.001*small+small*(.18*u**1.6+.73*u**7)+Math.hypot(w,h)*.46*u**11
  const x=cx+small*.069*Math.sin(3.73*t)*(1-u),y=cy+small*.104*(1-u)
  const fade=ease(7.04,7.86,t)
  c.save()
  c.beginPath();c.ellipse(x,y,r,r,0,0,TAU);c.clip()
  const scale=mix(r*2/Math.min(w,h),1,ease(.19,.48,r/small))
  c.translate(x,y);c.scale(scale,scale);c.translate(-w*.5,-h*.5)
  c.globalAlpha*=fade
  paintHall()
  c.restore()
  bubble(c,x,y,r,fade*(1-ease(9.91,10.38,t)),-.4+.054*t)
}
