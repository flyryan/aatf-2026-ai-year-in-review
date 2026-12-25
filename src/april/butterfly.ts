import {type C,spot,paint,oval,ease,mix,pulse,windowed} from '../overture/paint.ts'
import {body,project} from './enamel.ts'
import {key} from './brass.ts'
import {opus,keyContact,keyPose,type Flight,lit,total,liftoff} from './glassMotion.ts'
import {type Specimen,type Wing,plate} from './specimen.ts'
import {whole} from '../stage/whole.ts'

function lights(c:C,s:Specimen,w:Wing,t:number){
  c.save();c.globalCompositeOperation='lighter'
  // Short streaks of window light run out from the hinges as the glass
  // opens. Let them die completely before either test begins.
  const warm=windowed(t,1.04,2.18,5.18,5.92)+.67*windowed(t,20.71,21.32,22.88,23.89)
  if(warm>0){
    const start=t<6?1.1:20.93
    const scan=(t-start)*.362
    const delay=w.hind?.17:0
    for(const [j,p] of w.pins.entries()){
      const at=Math.hypot(p.x-500,p.y-373)/562+delay
      const a=pulse(scan,at,.13)
      if(a<.012)continue
      const r=9+22*a
      c.globalAlpha=warm*a*(j%6===0?.9:.36)
      c.drawImage(j%6===0?s.flare:s.dot,p.x-r,p.y-r,r*2,r*2)
      const k=ease(.18,.85,a)
      if(k){
        const line=new Path2D()
        line.moveTo(p.x,p.y)
        line.lineTo(mix(p.x,500,.115*k),mix(p.y,373,.115*k))
        paint(c,line,null,1.85,'#ffdb9368')
      }
    }
  }
  if(!w.hind&&t>=opus[0]&&t<11.47){
    const first=w.sign===-1
    const age=t-opus[Number(!first)]
    if(age>=-1e-6){
      const u=first?224:756,v=first?199:238
      const shimmer=pulse(age,.055,.13)
      c.globalAlpha*=1-ease(11.04,11.44,t)
      const radius=47+35*shimmer
      c.drawImage(s.flare,u-radius,v-radius,2*radius,2*radius)
      spot(c,u,v,radius*1.72,radius*1.38,'#ffde6970','#ffa84b17','#ffdb5800')
    }
  }
  if(t>=11.5&&t<20.86){
    const a=c.globalAlpha*(1-ease(16.35,20.86,t))
    for(const [j,p] of w.pins.entries()){
      const age=t-p.at
      if(age< -1e-8)break
      const flash=age<.6?Math.exp(-6.2*age):0
      const shimmer=.5+.5*Math.sin(7*t+1.627*j)
      const r=17+5*shimmer+20*flash
      c.globalAlpha=a*(.67+.22*shimmer+.11*flash)
      c.drawImage(flash>.28||j%8===2?s.flare:s.dot,p.x-r,p.y-r,2*r,2*r)
    }
  }
  c.restore()
}

// The shafts, lights and their shadows use the same three-dimensional
// basis. Project the hinge first, then the forewing or hindwing around it.
function panel(c:C,w:Wing,s:Specimen,f:Flight,t:number,shadow:boolean){
  const {sign,hind}=w
  const {along:A,axis:B,normal:N,root,hinge,j}=f.plane(sign,hind)
  c.save()
  c.translate(root[0],root[1])
  c.transform(A[0],A[1],B[0],B[1],0,0)
  c.translate(-500-hinge,-373-j)
  if(shadow)c.drawImage(w.gloss,w.x,w.y,w.w,w.h)
  else{
    const facing=Math.abs(-.45*N[0]-.38*N[1]+.81*N[2])
    const shine=(.027+.125*facing**14)*(.98-.92*f.display)
    const dim=windowed(t,6.01,7.96,12.31,14.48)
    c.save();c.globalAlpha*=1-.43*dim;plate(c,w,shine);c.restore()
    lights(c,s,w,t)
  }
  c.restore()
}

// The legs tuck along the abdomen in flight. On approach the toes open
// in pairs, then stay put on the brass even as the key rocks on landing.
function legs(c:C,f:Flight,t:number,sign:number){
  const perch=keyPose(t)
  for(const i of [-1,0,1]){
    const grip=1-windowed(t,liftoff,1.55,20.04+.055*i,keyContact)
    const root=project(f,sign*16,i*24,-6)
    const knee=project(f,sign*(21+19*grip),i*57+9, -21-3*grip)
    const [u,v]=project(f,sign*19,92+i*30,-37)
    // The near pair of wings belongs to the same side as the near
    // feet. Keep each foot on its side of the knee all the way down.
    const x=mix(u,-i*58+sign*12,grip)
    const slope=Math.tan(perch.angle)
    const y=mix(v,(perch.y+(f.x+x*f.size-perch.x)*slope-3.1-sign*1.7-441)/f.size,grip)
    const shin=new Path2D()
    shin.moveTo(...root)
    shin.lineTo(...knee)
    shin.lineTo(mix(knee[0],x,.52)-i*10*grip,mix(knee[1],y,.58))
    shin.lineTo(x,y)
    const toe=(i===1?-7:7)*grip
    shin.lineTo(x+toe,y+toe*slope)
    paint(c,shin,null,5.1,'#221622');paint(c,shin,null,2.25,'#b87835')
    oval(c,...knee,3.6,3.6,'#f7cc7c',0,1.8,'#301921')
  }
}

function stacking(s:Specimen,f:Flight){
  // The roots decide which side is closer. On each side the two
  // panels overlap at the same seam throughout a wingbeat. Only swap
  // them when the forewing passes edge-on, never when the tips cross.
  return s.wings.slice().sort((a,b)=>{
    if(a.sign!==b.sign)return (a.sign-b.sign)*f.base[2]
    return (Number(b.hind)-Number(a.hind))*f.plane(a.sign,false).normal[2]
  })
}

export function butterfly(c:C,s:Specimen,f:Flight,t:number){
  const order=stacking(s,f)
  const strength=lit(t)/total*(1-ease(16,20,t))
  const height=ease(438,267,f.y)
  const groundY=471-16*height,x=f.x-12+height*13
  c.save()
  c.translate(x,groundY)
  spot(c,0,0,75+height*189,19+height*29,'#170d14c7','#230e0d72','#19080a00')
  c.save()
  c.globalCompositeOperation='multiply'
  c.globalAlpha*=.57-.37*height
  c.transform(f.size*.935,f.size*.085,-f.size*.34,f.size*.197,0,3)
  for(const w of order)panel(c,w,s,f,t,true)
  c.restore()
  c.save();c.globalCompositeOperation='screen'
  spot(c,-7,0,152+161*height,17+41*height,'#ffca7959','#ffd27600')
  c.globalAlpha*=.033+.014*strength
  c.transform(f.size,.012,-f.size*.16,f.size*.172,0,4)
  for(const w of order){
    panel(c,w,s,f,t,true)
    if(strength>0){
      c.save()
      const {along:A,axis:B}=f.plane(w.sign,w.hind)
      c.transform(A[0],A[1],B[0],B[1],0,0)
      c.globalAlpha=.12*strength
      for(const pin of w.pins){
        if(pin.at>t)break
        c.drawImage(s.dot,pin.x-546,pin.y-450,92,154)
      }
      c.restore()
    }
  }
  c.restore()
  c.restore()
  key(c,t,s.flare)
  airborne(c,s,f,t,order,strength)
}

export function airborne(c:C,s:Specimen,f:Flight,t:number,order=stacking(s,f),strength=1){
  c.save();c.translate(f.x,f.y);c.scale(f.size,f.size)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=.32+.61*strength+.37*pulse(t,1.11,.36)
  spot(c,1,-28,485,345,'#ffcc7499','#ffcd8040','#f6c77400')
  c.restore()
  const farSide=f.base[2]<0?1:-1
  legs(c,f,t,farSide);legs(c,f,t,-farSide)
  // Occlusion at the shoulder follows the root. A raised wingtip
  // can be further from the viewer than the body even on the near side.
  const near=(w:Wing)=>f.plane(w.sign,w.hind).near
  for(const w of order)if(!near(w))panel(c,w,s,f,t,false)
  body(c,f,t)
  for(const w of order)if(near(w))panel(c,w,s,f,t,false)
  const pin=pulse(t,1.1,.319)+.69*pulse(t,14.23,.334)
  if(pin>.002){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=pin
    c.drawImage(s.flare,-91,-92,182,182);c.restore()
  }
  c.restore()
  whole(c)
}
