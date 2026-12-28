import {type C,type Point,paint,tint,spot,oval,type,ease,pulse,TAU,mix} from '../overture/paint.ts'
import {compression,release} from './pressPose.ts'
import {rand} from '../stage/math.ts'
import {feed,gearAngle,roller,wheel} from './counter.ts'
import drive from './press-drive.json' with {type:'json'}

function gear(c:C,x:number,y:number,rx:number,ry:number,spin:number,n:number){
  c.save();c.translate(x,y);c.transform(rx,-rx*.16,.032*ry,ry,0,0)
  const border='#3e251a'
  const plate=tint(c,0,-1,.18,1,'#fff1bd','#ce9450','#845132','#cf9750')
  c.save();c.rotate(spin)
  const contour=new Path2D()
  for(let j=0;j<n;j++){
    for(const [u,r] of [[0,.804],[.13,.804],[.23,.997],[.62,.997],[.7,.804]]){
      const a=TAU*(j+u)/n
      contour.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
  }
  contour.closePath()
  paint(c,contour,plate,.053,border)
  oval(c,0,0,.65,.65,'#603c2a',0,.019,'#f9dfa4')
  for(let j=0;j<5;j++){
    c.rotate(TAU/5)
    paint(c,'M-.1 0 L-.122 -.62 Q0 -.68 .122 -.62 L.1 0Z',plate,.032,border)
  }
  c.restore()
  oval(c,0,0,.32,.32,plate,0,.05,border)
  oval(c,0,0,.17,.17,'#9d6234',0,.04,border)
  c.rotate(spin);paint(c,'M-.126 0H.126',null,.04,border)
  c.restore()
}
// Leave elbow room between the handle and the edge of the printing press.
// Only the feeding end of the sheet moves with the machine.
export const machineX=-13
export function machine(c:C,image:HTMLImageElement,t:number,emblem:HTMLImageElement){
  const spin=gearAngle(t)
  c.drawImage(image,0,0,1000,750)
  gear(c,270,424,46,61,spin,drive.teeth)
  gear(c,338,499,46,59,-spin+.17,drive.teeth)
  c.save();c.translate(211,303);c.scale(.694,1)
  c.rotate(-spin*.61)
  for(let i=0;i<3;i++){
    c.rotate(TAU/3)
    oval(c,0,-43,5,5,'#94592d',0,1.55,'#492b1d')
    oval(c,0,-45,3,2,'#ffe4a4')
  }
  c.restore()
  // The same four brass wings are inlaid beside the counter. The final
  // tick catches the metal rim a moment before the stamp arrives.
  c.save()
  c.transform(1,-.121,.087,1,454,260)
  c.drawImage(emblem,-47,-35.25,94,70.5)
  const shine=pulse(t,.962,.17)+pulse(t,6.65,.14)
  if(shine>.007){
    c.globalCompositeOperation='lighter'
    c.globalAlpha*=shine*.82
    spot(c,3,0,34,33,'#fff6be','#ffc85466','#ffa54400')
    paint(c,'M0 -30Q1 -1 23 0Q1 1 0 30Q-1 1 -23 0Q-1 -1 0 -30Z','#fff0c0')
  }
  c.restore()
  // Project all three drums into the brass bezel. Carry between adjacent
  // wheels only when the last digit rolls through 9.
  c.save();c.transform(1,-.125,.107,1,534,231)
  c.clip(new Path2D('M0 0H95Q100 14 98 43H1Z'))
  for(const [j,unit] of [100,10,1].entries()){
    const v=wheel(t,unit),num=Math.floor(v)
    c.fillStyle=tint(c,0,-1,0,45,'#836039','#ffebbd','#fff5d7','#f2d79e','#846238')
    c.fillRect(1+j*32,0,30,44)
    for(let row=0;row<2;row++)
      type(c,String((num+row)%10),16+j*32,34+43*(num-v+row),36,'#352621','700 Gotham','center',28)
  }
  c.restore()
  c.save();c.transform(.983,-.171,.091,1,455,367)
  c.clip(new Path2D('M0 -11H308V25H0Z'))
  const v=(spin*16)%34
  paint(c,'M1 '+(v-12)+'H308',null,2.2,'#18171a7f')
  paint(c,'M1 '+(v-9)+'H308',null,1.4,'#ffc7886d')
  c.restore()
}

function row(c:C,x:number,y:number,i:number,dy:number){
  c.save();c.transform(1,-.172,.2,dy,x,y)
  const length=32+45*rand(i*21.4)
  paint(c,'M12 0H'+length+' M'+(length+5)+' 0h12',null,1.37,'#795d42b0')
  paint(c,'M110 -1L113 2L119 -5',null,2.25,'#166153')
  c.restore()
}

export function roll(c:C,t:number){
  // Start of the paper touches the underside of the roller. The
  // leading seven lines travel over the lip. Eleven fit on each fold.
  const n=t<drive.firstContact?roller(t):feed(t)
  const count=Math.max(0,n-7),leaves=count/11
  const pressed=compression(t)
  const x0=567,y0=471+pressed,dx=109,dy=49
  const depth=leaves*1.96
  const x=x0,y=y0-depth
  const sheet=(x:number,y:number,k:number)=>
    'M'+x+' '+y+'l132 -22.7 '+(dx*k)+' '+(dy*k)+' -132 22.7 Z'
  if(leaves>0){
    // Its shadow grows with the first fold.
    c.save();c.globalAlpha*=ease(0,1,leaves)
    spot(c,681,494,163,52,'#281109f0','#28130985','#210f0c00')
    c.restore()
    paint(c,sheet(x0+2,y0+3,Math.min(1,leaves)),'#281008b5')
    for(let i=0;i<Math.ceil(leaves);i++){
      const at=Math.min(leaves,i+1)
      const a=x0+rand(i+81)*5,b=y0-1.96*at
      const k=i===0?Math.min(1,leaves):1
      paint(c,sheet(a,b,k),i%2?'#e6c998':'#ffecc2',.83,'#64452e')
    }
    // The top leaf springs away from the stack before the weight of
    // the next fold presses it flat.
    const k=Math.min(1,leaves)
    const flex=6.3*Math.sin(Math.PI*(leaves%1))*ease(0,1,leaves)
    const end=y+dy*k-flex
    const top=paint(c,'M'+x+' '+y+'l132 -22.7 L'+(x+132+dx*k)+' '+(end-22.7)+' l-132 22.7Z',
      tint(c,x,y-10,x+dx,end,'#dfbd82','#ffefcb','#fff8db'),.9,'#88552e')
    c.save();c.clip(top)
    for(let i=Math.floor(count);i>=Math.max(0,Math.floor(count)-11);i--){
      const f=(count-i+.2)/11
      row(c,x+dx*f,mix(y,end,f/k),i,.45)
    }
    if(t>release){
      c.save();c.globalAlpha*=ease(release,release+.066,t)
      c.transform(.86,-.14,.29,.69,692,y+12)
      c.fillStyle='#ffeccdba';c.fillRect(-47,-14,94,28)
      paint(c,'M-46 -14H46V14H-46Z',null,2.7,'#a32a18')
      type(c,'FIXED',0,8,23,'#a32a18','900 Gotham','center',85)
      c.restore()
    }
    c.restore()
  }
  if(n>0){
    const cap=Math.min(1,n/7)
    const flutter=Math.sin(leaves*Math.PI*2)*5*ease(0,.71,leaves)
    const at=(f:number):Point=>{
      const b=1-f,k=3*f*b
      return [(519+machineX)*b*b*b+k*(b*(572+machineX)+f*(540+.45*machineX+flutter))+x*f*f*f,
              355*b*b*b+k*(b*350+f*(y-9))+y*f*f*f]
    }
    const ribbon=new Path2D()
    for(let j=0;j<=20;j++)ribbon.lineTo(...at(j*cap/20))
    for(let j=20;j>=0;j--){
      const [u,v]=at(j*cap/20)
      ribbon.lineTo(u+132,v-22.7)
    }
    ribbon.closePath()
    paint(c,ribbon,tint(c,523+machineX,355,540,y,'#8e6949','#f4d899','#fff4d1','#ffedc9','#bd945e'),.83,'#795935')
    c.save();c.clip(ribbon)
    for(let i=Math.floor(n);i>=Math.max(1,Math.floor(n)-7);i--){
      const f=(n-i+.48)/7
      if(f<=1)row(c,...at(f),i,.94)
    }
    c.restore()
  }
}
