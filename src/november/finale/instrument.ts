import {type C,type Point,foley,ease,track,tint,line,pen,brass,rect,
  oval,text,spot,halo,dissolve,sparkle,rand,mix,pulse,TAU,paint} from './stage.ts'

// A copper feed enters a meter bolted into the cabinet. The next shot
// continues on this same spindle, top down, at 33 1/3 rpm.
const ink='#20161b'
function ring(c:C,r:number){
  const g=tint(c,-250,-240,240,278,'#6e4730','#ffe9a5','#ae7237','#6c4627','#ca8c51','#f9c16a','#503124')
  spot(c,19,39,1.36*r,1.23*r,'#120917f7','#120818d6','#15071000')
  oval(c,0,12,r+3,r+4,'#442a1f',0,5,ink)
  oval(c,0,0,r,r,g,0,7,ink)
  oval(c,0,0,r-9,r-9,'#3b2524',0,2,'#fff0a4')
  oval(c,0,0,r-14,r-14,tint(c,173,217,-222,-145,'#d8984e','#765034','#ffde9e','#a57532','#fff3c0'),0,4,'#150e1d')
  oval(c,0,0,r-25,r-25,'#1c1920',0,5,'#573328')
}
function pin(c:C,r:number){
  oval(c,2,6,r,r,'#251828ab')
  oval(c,0,0,r,r,brass(c,-r,r),0,4,ink)
  oval(c,0,0,.7*r,.7*r,brass(c,r*.7,-r*.74),0,1.7,'#68391c')
  oval(c,0,0,.27*r,.27*r,'#4a2d27',0,1.6,'#ffcd90')
  line(c,[-r*.167,r*.05],[r*.177,-r*.072],2,'#190f1c')
}

export function consumption(t:number){
  const [first,second]=foley.requests
  return track(t,[[first-.005,0],[first+.09,67,316],[first+.27,100],[first+.37,98.9],[first+.51,100],
    [second-.051,100],[second+.39,26],[second+.54,31.4],[foley.rest,30]])
}
function meter(c:C,t:number){
  const face=c.createRadialGradient(-32,-47,144,0,0,311)
  face.addColorStop(0,'#fdefc9');face.addColorStop(.76,'#f5d49b')
  face.addColorStop(.91,'#cb9d6c');face.addColorStop(1,'#352228')
  const glass=oval(c,0,0,313,313,face,0,3,ink)
  const a0=-2.926,a1=-.215
  const point=(t:number,r:number):Point=>[r*Math.cos(mix(a0,a1,t)),r*Math.sin(mix(a0,a1,t))]
  const first=t<foley.requests[1]
  const value=consumption(t)
  const arc=(r:number,width:number,fill:string,until:number)=>{
    c.beginPath()
    c.arc(0,0,r,a0,mix(a0,a1,until/100))
    c.lineWidth=width;c.strokeStyle=fill;c.stroke()
  }
  c.save();c.lineCap='butt'
  arc(275,18,'#49302546',100)
  arc(275,18,first?'#ae4630':'#167568',value)
  arc(246,3,'#482624',100)
  for(let i=0;i<=100;i++){
    const a=i/100,major=i%10===0
    line(c,point(a,263),point(a,major?229:i%5?249:242),major?5:2.13,'#45322c')
    if(major&&i%20===0){
      const [x,y]=point(a,195)
      text(c,String(i),x,y+11,34,'#352624','700 Gotham','center')
    }
  }
  c.restore()
  c.save();c.clip(glass)
  // Show the two readings as the needle arrives. Its spring overshoot
  // belongs to the mechanism and never changes the measured percentage.
  const [start,rewrite]=foley.requests
  const before=ease(start+.22,start+.36,t)*(1-ease(rewrite-.17,rewrite-.03,t))
  const after=ease(rewrite+.32,rewrite+.51,t)
  text(c,'CPU per request',0,79,39,'#28212a','700 Gotham','center')
  for(const [opacity,title,at] of [[before,'Before',rewrite-.18],[after,'After rewrite',foley.rest]] as const)
    dissolve(c,opacity,()=>{
      text(c,title,0,198,39,'#782c23','700 Gotham','center')
      text(c,Math.round(consumption(at))+'%',0,154,72,first?'#9e3429':'#00695e','900 Gotham','center')
    })
  c.rotate(mix(a0,a1,value/100)+Math.PI/2)
  const arrow:Point[]=[[-9.5,33],[-7,-67],[-1.82,-281],[1.82,-281],[7,-67],[9.5,33]]
  c.save();c.translate(8,-3.5);pen(c,arrow,'#3e180e30');c.restore()
  pen(c,arrow,tint(c,-8,0,7,0,'#921820','#ff9664','#e33322','#6a1912'),2.35,'#44111a')
  c.restore();pin(c,28)
  c.save();c.clip(glass);c.globalCompositeOperation='screen'
  const dx=45*Math.sin((t-305)*.82)
  paint(c,'M-308 -22L-75 -307H38L-297 21ZM-287 68L79 -310H93L-280 82Z',
    tint(c,dx-302,0,dx,0,'#ffffff49','#fffcee26','#fffbe800'))
  c.restore()
}

function input(c:C,t:number){
  for(const offset of [-27,27]){
    const y=offset+74
    rect(c,-1021,y-11,775,22,6,'#312026',3,'#754729')
    rect(c,-1021,y-7,775,14,6,tint(c,0,y-7,0,y+7,'#5f3630','#d38b52','#502b1f'))
    for(let i=0;i<3;i++)rect(c,-411+i*17,y-16,15,32,4,brass(c,y-16,y+16),2.42,ink)
    for(const time of foley.requests){
      const x=-317+(t-time)*1240
      if(x>60||x< -1070)continue
      dissolve(c,ease(-792,-573,x),()=>{
        c.save();c.globalCompositeOperation='screen'
        halo(c,x,y,224,25,'cyan')
        line(c,[x-142,y],[x,y],6,tint(c,x-142,y,x,y,'#5addfa00','#c1f9ed','#fffcea'))
        halo(c,x,y,46,46,'cyan')
        c.restore()
      })
    }
  }
}
export function rpm(t:number){
  const d=Math.max(0,t-foley.spin+.39)
  // Smooth acceleration followed by constant angular velocity. Integrate
  // the ease to avoid the sudden jump from angle-times-speed.
  const x=Math.min(1,d/.84)
  return TAU*(100/3)/60*(.84*(x*x*x-.5*x*x*x*x)+Math.max(0,d-.84))
}

function grooves(c:C,t:number){
  const count=foley.grooves.filter(at=>t>=at).length
  const angle=rpm(t)
  oval(c,0,0,318,318,'#0b1320',0,4,'#10131a')
  c.save();c.rotate(angle)
  for(let q=0;q<100;q++){
    const r=303-q*2.08
    // Four full grooves sound. Keep enough reflected light on all the
    // other grooves that we can see what remains unplayed.
    const alpha=q%12===0?'#d3e9ed5e':q%2?'#dce3e54c':'#a8c0e431'
    oval(c,0,0,r,r,'#14213300',0,q%12===0?1.88:1.04,alpha)
  }
  for(let j=0;j<95;j++){
    const r=303-204*rand(j*11+19),a=TAU*rand(j*11+3)
    c.beginPath();c.arc(0,0,r,a,a+.032+rand(j*11+5)*.393)
    c.lineWidth=.89
    c.strokeStyle='#a2d8ed50';c.stroke()
  }
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  const light=c.createConicGradient(-.316+Math.sin(angle)*.043,0,0)
  for(let r=0;r<=1;r+=.002){
    const peak=(x:number,d:number)=>Math.exp(-(((r-x)/d)**2))
    const a=.08*peak(.13,.04)+.26*peak(.237,.043)+.1*peak(.25,.018)+.39*peak(.674,.043)+.22*peak(.734,.036)+.25*peak(.854,.019)
    light.addColorStop(r,'rgba(243,236,207,'+a+')')
  }
  oval(c,0,0,311,311,light)
  c.restore()
  for(let i=0;i<count;i++){
    const r=grooveRadius(i),delta=t-foley.grooves[i]
    const tip=armPose(foley.grooves[i])
    const a=Math.atan2(tip.y,tip.x)
    const s=TAU*ease(0,.357,delta)
    c.save();c.rotate(a)
    c.globalCompositeOperation='screen'
    for(const [width,color] of [[20,'#66e1ca20'],[8,'#38eab5bb'],[3.62,'#fffed4']] as const){
      c.beginPath();c.arc(0,0,r,0,s);c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    dissolve(c,1-ease(.19,.43,delta),()=>{
      c.rotate(s)
      halo(c,r,0,57,57,'cyan')
      sparkle(c,r,0,21,.38)
    })
    c.restore()
  }
  c.save();c.rotate(angle)
  oval(c,0,0,99,99,tint(c,-69,73,66,-71,'#641825','#c44032','#d96a37','#812325'),0,4,ink)
  for(const r of [89,82,57])oval(c,0,0,r,r,'#00000000',0,1.33,'#ffd67e')
  for(let k=0;k<16;k++){c.rotate(TAU/16);sparkle(c,0,69,k%2?4.2:9.7,.31,'#ffdc8d')}
  c.restore();pin(c,17)
}

const toneX=307,toneY=-268,arm=435
const grooveRadius=(i:number)=>303-2.08*(7+i*19)
export function armPose(t:number){
  const r=Math.hypot(toneX,toneY)
  let surface=grooveRadius(0)
  for(let i=1;i<4;i++)
    surface-=(grooveRadius(i-1)-grooveRadius(i))*ease(foley.grooves[i]-.231,foley.grooves[i],t)
  const arc=Math.acos((r*r+arm*arm-surface*surface)/(2*r*arm))
  const theta=mix(1.419,Math.atan2(-toneY,-toneX)-arc,ease(309.29,310.12,t))
  const x=toneX+arm*Math.cos(theta),y=toneY+arm*Math.sin(theta)
  const lift=1-ease(309.96,foley.needle,t)
  return {x,y,theta,lift}
}
function stylus(c:C,t:number){
  const {theta,lift}=armPose(t)
  for(const shadow of [true,false]){
    c.save()
    if(shadow){
      c.translate(7+lift*26,14+lift*20)
      c.globalAlpha*=.49
    }
    const shade='#020514'
    c.translate(toneX,toneY);c.rotate(theta-Math.PI/2)
    const copper=tint(c,-18,0,16,0,'#5c3830','#d99e4e','#ffe8ae','#ce8640','#7f452a','#532e23')
    const head=tint(c,-38,0,31,0,'#081529','#486d6e','#234554','#12273a','#172938')
    oval(c,0,0,51,51,shadow?shade:copper,0,4,ink)
    rect(c,-16,-67,32,arm+53,11,shadow?shade:copper,3.31,ink)
    rect(c,-31,-96,62,54,9,shadow?shade:head,4,ink)
    rect(c,-32,arm-95,64,85,9,shadow?shade:head,4,ink)
    rect(c,-24,arm-20,48,19,2,shadow?shade:copper,4,ink)
    if(!shadow){
      pin(c,29)
      for(let i=1;i<4;i++)line(c,[-28,-94+i*12],[28,-94+i*12],3.3,'#e3bf81')
      line(c,[1,arm-97],[1,arm-38],11,'#0a2231')
      line(c,[-32,arm-67],[-83,arm-87],12,copper)
      oval(c,-82,arm-87,10,9,copper,0,2,ink)
      const a=pulse(t,foley.needle,.084)
      halo(c,0,arm,14+36*a,14+36*a,'cyan')
      oval(c,0,arm,3.6,3.6,'#fff7d2')
    }
    c.restore()
  }
}

export function instrument(c:C,t:number){
  const record=ease(308.67,309.44,t)
  const enter=ease(300.98,301.62,t)
  dissolve(c,enter,()=>{
    c.save()
    c.translate(-52*record,-54*record)
    const k=1-.122*record
    c.scale(k,k)
    dissolve(c,1-record,()=>input(c,t))
    ring(c,340)
    if(record<1)meter(c,t)
    dissolve(c,record,()=>{
      grooves(c,t)
      stylus(c,t)
    })
    c.restore()
    const count=foley.grooves.filter(f=>t>=f).length
    dissolve(c,record,()=>{
      const g=brass(c,292,378)
      rect(c,-242,290,484,85,13,g,5,ink)
      rect(c,-232,299,464,64,8,'#132833',3,'#593d24')
      text(c, count===4?'4 in 100 played':count?count+' played':'100 tracks',0,346,43,count?'#9afde9':'#fff0c8','700 Gotham','center')
    })
  })
}
