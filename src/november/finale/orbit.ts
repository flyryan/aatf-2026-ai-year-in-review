// Gold marks the single prototype from October. Blue dashes are the
// separate SpaceX proposal. No second physical satellite appears.
import {antenna,craft} from '../../october/sky/craft.ts'
import {earth} from '../../june/earth.ts'
import {type C,type Art,ease,track,halo,spot,sparkle,TAU,pulse,text,focus,oval,
  dissolve,foley,windowed,rand,mix} from './stage.ts'
import {night} from './whirl.ts'

function horizon(w:number,h:number,t:number){
  const {x,y,k}=focus(w,h)
  const px=x-158*k*ease(294.67,296.53,t),py=y+k*(-127+132*ease(294.17,296.51,t))
  const W=Math.max(px/.414,(w-px)/.551,py/.171,(h-py)/.369)*(1.076-.03*(t-294.17))
  const H=W*9/16
  return {px,py,W,H,k}
}
function sunrise(c:C,w:number,h:number,t:number,a:Art){
  const {px,py,W,H,k}=horizon(w,h,t)
  c.save()
  c.translate(px,py)
  c.drawImage(a.earth,-W*.432,-H*.31,W,H)
  const flash=pulse(t,foley.sunrise,.258)
  c.globalCompositeOperation='screen'
  halo(c,0,0,k*(328+228*flash),k*(247+126*flash))
  halo(c,0,0,711*k,(5+21*flash)*k)
  sparkle(c,0,0,k*(23+91*flash),.32)
  c.restore()
}

export function satellite(t:number){
  // Match both position and tangent as the prototype becomes a point.
  const angle=-2.2+(t-297.6)*.46
  const x=340*Math.cos(angle),y=297*Math.sin(angle)-40
  const z=track(t,[[294.19,.04],[294.78,.48,1.22],[295.51,.879,.14],[296.15,.96,-.102],[296.99,.159,-.65],[297.6,.012]])
  const dx=track(t,[[294.19,679,-1010],[294.89,147,-392],[295.84,-37,-78],[296.4,-102,-243],[297.6,-200.09038,126.45]])
  const dy=track(t,[[294.19,37,-166],[295.43,-69,-20],[296.17,-84,-63],[297.6,-280.123,-80.4]])
  return {x:t<297.6?dx:x,y:t<297.6?dy:y,angle:-.17+.11*(t-295.6),scale:z}
}
function craftAndEcho(c:C,t:number,a:Art){
  const p=satellite(t)
  if(t<297.5){
    craft(c,p,8,a['sky-catcher'])
    const [ax,ay]=antenna(p)
    for(const note of foley.haiku){
      const u=(t-note)/.88
      if(u<0||u>1)continue
      dissolve(c,1-u,()=>{
        const r=4+158*u
        const sx=ax-r*.79,sy=ay+r*1.26
        c.beginPath();c.ellipse(sx,sy,r,r*.233,.563,.14,Math.PI-.14)
        c.strokeStyle='#ffed9e';c.lineWidth=4.3;c.stroke()
        halo(c,ax,ay,65,65)
        sparkle(c,ax,ay,27*(1-u),.23)
      })
    }
  }
  const gold=ease(296.61,297.53,t)*(1-ease(300.29,300.79,t))
  dissolve(c,gold,()=>{
    c.save()
    c.globalCompositeOperation='lighter'
    halo(c,p.x,p.y,49,49)
    sparkle(c,p.x,p.y,17+5*Math.cos(9*t),-.23,'#ffdc7b')
    c.restore()
    oval(c,p.x,p.y,6,6,'#fff0ba')
  })
  dissolve(c,windowed(t,294.79,295.13,296.34,296.71),()=>{
    c.save()
    spot(c,0,235,569,158,'#071a2bdf','#071a2bad','#071a2b00')
    c.shadowColor='#040e1b';c.shadowBlur=5
    text(c,'October’s prototype',0,213,35,'#fff5d2','700 Gotham','center')
    text(c,'Google and Planet Labs',0,272,46,'#fff5d2','700 Gotham','center',741)
    c.restore()
  })
}

// The dots retain their orbital velocity until the whole image tilts
// and resolves into rows of print. Their depth is tested against Earth.
export function orbitPoint(t:number,ring:number,dot:number){
  const theta=dot/104*TAU+(t-294)*.76+ring*.783
  const tilt=ring*.374+(t-297)*.135
  const radius=271+19*Math.sin(2.61*ring)
  const a=radius*Math.cos(theta),b=radius*Math.sin(theta)
  const inclination=.17+.035*(ring%4)
  const x=Math.cos(tilt)*a-Math.sin(tilt)*b*inclination
  const y=Math.sin(tilt)*a+Math.cos(tilt)*b*inclination-38
  const z=Math.sqrt(1-inclination**2)*b
  const depth=ease(300.08+.24*rand(ring+7),foley.lines+.021*rand(dot),t)
  const X=dot*6.07-311
  const Y=(ring-4)*25+X*.027
  return {x:mix(x,X,depth),y:mix(y,Y,depth),z,depth}
}
function constellation(c:C,t:number,front:boolean){
  for(let ring=0;ring<9;ring++){
    const opacity=ease(foley.orbits[0]+ring*.319,foley.orbits[0]+ring*.319+.67,t)
    if(opacity<.001)continue
    dissolve(c,opacity*(front?1:.59),()=>{
      for(let i=0;i<104;i++){
        const {x,y,z,depth}=orbitPoint(t,ring,i)
        if((z>=0)!==front)continue
        const glint=.8+.18*Math.cos(i*.16+ring+t*2.1)
        const size=glint*(2.21+.41*z/267+.68*rand(i*33+ring))
        const ink=depth<.5?(i%3?'#b0f5f4':'#76cce3'):'#fff6dd'
        if(z>0&&i%4===0)halo(c,x,y,size*5.83,size*5.83,'cyan')
        if(depth<.62)oval(c,x,y,size,size,ink)
        else{
          c.fillStyle=ink
          c.fillRect(x-2,y-size,3.9,2*size)
        }
      }
    })
  }
}
// The tangent of the painted horizon is shallow at the glint. Hold
// that tangent as we leave low orbit, pulling back on a single Earth.
function limb(w:number,h:number,t:number){
  const {x,y,k}=focus(w,h)
  const {px,py,W}=horizon(w,h,t)
  const u=ease(296.83,297.69,t)
  const r=1.66*W/k
  const size=track(t,[[296.25,r],[296.62,831,-3318],[297.44,176,-37],[299.8,166,-4],[301.1,122]])
  const side=mix((px-x)/k,0,u)+.338*size*(1-u)
  const down=mix((py-y)/k+size*.941,-38,u)
  return {size,side,down}
}
// The globe comes out of the horizon.
export const globe=296.45
function plan(c:C,w:number,h:number,t:number,low:boolean){
  const {size,side,down}=limb(w,h,t)
  const shade=ease(globe,297.07,t)
  dissolve(c,shade,()=>constellation(c,t,false))
  dissolve(c,shade*(1-ease(300,300.84,t)),()=>{
    c.save();c.translate(side,down);c.scale(size/181,size/181);c.rotate(-.283)
    halo(c,-12,-34,326,292,'cyan')
    // From low orbit the city lights would be as big as moons.
    earth(c,t,low?-42:6+(t-297.43)*18,0,1-ease(230,420,size))
    c.restore()
  })
  constellation(c,t,true)
  dissolve(c,windowed(t,297.05,297.4,300.1,300.58),()=>{
    text(c,'SpaceX plan',0,321,51,'#a6e9ee','700 Gotham','center')
  })
}

export function orbit(c:C,w:number,h:number,t:number,a:Art,low:boolean){
  const {x,y,k}=focus(w,h)
  if(t>=296.21)night(c,w,h,t,a)
  const pull=ease(296.45,297.07,t)
  dissolve(c,ease(294.19,295.07,t)*(1-pull),()=>{
    if(t>296.21){
      // Keep just one limb visible. Dissolve the sky separately from
      // the ocean while the horizon curves away from the camera.
      const {size,side,down}=limb(w,h,t)
      const outer=1-ease(296.21,296.7,t)
      dissolve(c,outer,()=>sunrise(c,w,h,t,a))
      c.beginPath()
      c.arc(x+side*k,y+down*k,size*k,0,TAU)
      c.clip()
      c.globalAlpha*=1-outer
    }
    sunrise(c,w,h,t,a)
  })
  c.save();c.translate(x,y);c.scale(k,k)
  if(pull>0)plan(c,w,h,t,low)
  craftAndEcho(c,t,a)
  c.restore()
}
