// A block of lines seen edge-on. The height is proportional to the file
// length, with a separate printed cover and leather pad of fixed thickness.
import {instrument} from './instrument.ts'
import {type C,type Art,type Point,focus,pen,foley,rand,spot,tint,track,cover,
  line,rect,halo,dissolve,ease,text,mix} from './stage.ts'

export const original=17374215,concise=112827
export function compact(t:number){
  const [a,b]=foley.compact
  return mix(1,concise/original,ease(a,b,t))
}
function paragraph(c:C,t:number){
  const turn=ease(301,301.81,t)
  const squeeze=1-compact(t)
  // All ink belongs to the face of the top sheet. Use an identical
  // projection for the straightened constellation and the printed page.
  c.save()
  c.transform(1,.027,mix(0,-.36,turn),1,0,0)
  const page=tint(c,-330,-97,270,142,'#d39b6b','#fae2b4','#fff5d8','#fff8e0','#eaba82')
  rect(c,-338,-128,676,256,9,page,3.6,'#472b1f')
  rect(c,-321,-114,642,228,3,null,1.74,'#aa7847')
  // The first two lines make room before the title comes.
  const room=ease(301.17,301.36,t),title=ease(301.36,301.66,t)
  const ink=tint(c,-310,0,291,80,'#39303c','#674436','#211c2f')
  for(let j=0;j<9;j++){
    const origin=-310+rand(j*423)*11
    const length=j===8?325:604-44*rand(j*32.16)
    const y=(j-4)*25
    c.save()
    if(j<2)c.globalAlpha*=1-room
    for(let i=0;i<100;){
      const r=rand(i*3.7+j*764)
      const size=Math.round(3+10*r)
      const width=Math.min(size,100-i)*length/100
      const x=origin+i*length/100
      rect(c,x,y-2,width,4.8,1.2,ink)
      for(let n=0;n<Math.floor(width/6);n++){
        const a=5+rand(n*33.57+i*19+j)*5
        c.fillStyle=ink;c.fillRect(x+n*6,y+2-a,2.75,a)
      }
      i+=size+1.43
    }
    c.restore()
  }
  dissolve(c,title,()=>{
    text(c,'Riemann hypothesis',0,-70,38,'#392633','700 Gotham','center')
    line(c,[-298,-60],[298,-60],2.1,'#9d6136')
  })
  if(squeeze>.001&&squeeze<.991){
    c.clip(new Path2D("M-336 -125H336V125H-336Z"))
    c.globalAlpha*=Math.sin(Math.PI*squeeze)
    const h=mix(305,-385,squeeze)
    c.globalCompositeOperation='screen'
    halo(c,h,0,58,232)
    halo(c,h,13,147,143)
  }
  c.restore()
}

function edges(c:C,t:number,height:number,base:number,tilt:number){
  const A:Point=[-338+tilt,base-9.12],B:Point=[338+tilt,base+9.12]
  const D:Point=[338-tilt,base-256+9.12]
  const up=([x,y]:Point):Point=>[x,y-height]
  const side=tint(c,270,base-39,392,base+31,'#885432','#cb9661','#d19b69','#925639')
  const edge=tint(c,-325,base,287,base+55,'#a5734b','#e2b681','#f1d7aa','#fce7c7','#c19154')
  pen(c,[A,B,up(B),up(A)],edge,2.9,'#5f3c31')
  pen(c,[D,B,up(B),up(D)],side,2.52,'#5a3827')
  for(let i=1;i<=69;i++){
    const f=(i-.27*rand(i))/70,d=f*height
    const a=Math.min(1,height/146)
    const offset=Math.min(1,height/111)*Math.sin(i*31.3+t*2)*2
    c.save();c.globalAlpha*=a
    const tone=i%5?'#77332356':'#5d28178f'
    const thick=(i%6?1.28:2.83)
    const x=-338+tilt+offset
    line(c,[x,A[1]-d],[B[0]+offset,B[1]-d],thick,tone)
    line(c,[B[0]+offset,B[1]-d],[D[0]+offset,D[1]-d],thick,'#4115188d')
    const dy=A[1]-d+1.26
    line(c,[x+9,dy],[B[0]-8,dy+18.12],1.15,'#fff5c6c4')
    c.restore()
  }
}

function cabinet(c:C,w:number,h:number,t:number,a:Art,offset:number,travel:number){
  const {x,y,k}=focus(w,h)
  c.save()
  c.translate(x,y)
  const z=track(t,[[301,1.047,.01],[304.33,1.155,.06],[305.4,1.095,-.013],[309,1.069,-.01],[313.64,1.121,.018]])
  c.scale(z,z)
  c.translate(-x,-y-offset*k)
  cover(c,a.plinth,w,h+travel*k,.671,.49)
  c.fillStyle='#160c1e55';c.fillRect(0,0,w,h+travel*k)
  c.restore()
}
function numbers(c:C,t:number){
  const fade=ease(301.13,301.48,t)*(1-ease(304.22,304.53,t))
  dissolve(c,fade,()=>{
    spot(c,0,-263,537,132,'#060f22e9','#060d1be6','#1f081100')
    text(c,'Lines of Lean code',0,-321,39,'#fff5d5','700 Gotham','center')
    text(c,'17,374,215',-194,-238,58,'#fffaea','900 Gotham','center',345)
    text(c,'112,827',202,-238,67,'#ffd47d','900 Gotham','center',297)
    c.lineCap='round'
    line(c,[3,-260],[55,-260],6,'#fff6df')
    for(const dy of [-21,21])line(c,[34,dy-260],[55,-260],6,'#fff6df')
  })
}

export function proof(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h)
  // Clear the page's lower edge even with the optical axis below centre.
  const travel=Math.max(836,y/k+305)
  const offset=travel*ease(304.26,305.433,t)
  dissolve(c,ease(301.17,301.62,t),()=>cabinet(c,w,h,t,a,offset,travel))
  c.save();c.translate(x,y);c.scale(k,k)
  const gain=ease(301.1,301.53,t)
  const compacted=compact(t)
  const turn=ease(301,301.81,t),height=258*gain*compacted
  const base=128+227*gain-75*(1-compacted)
  const tilt=-46.08*turn
  // Truck down the same walnut panel to the inset meter. The artwork,
  // page edges and meter all share the move, even at the sides of a phone.
  c.save()
  c.translate(0,-offset)
  dissolve(c,gain,()=>{
    spot(c,13,base-39,508,173,'#130915ee','#1f1013be','#1b060000')
    edges(c,t,height+2.2,base,tilt)
    c.save();c.translate(0,base-height-128-2);paragraph(c,t);c.restore()
  })
  // Carry the line counts upward with the manuscript during the pull away.
  numbers(c,t)
  c.translate(0,travel)
  instrument(c,t)
  c.restore()
  c.restore()
}
