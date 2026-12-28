import {type C,type Paints,type,paint,tint,keys,ease,pulse,mix,sheet,windowed} from '../overture/paint.ts'
import {fold,turn,Paper,shadeLeaf} from '../overture/paper.ts'
import {leftGrasp,pinchCorner,brace} from '../overture/hands.ts'
import {rand,sat} from '../stage/math.ts'
import {emptied,gone} from '../overture/kept.ts'

const red='#b52924',black='#1d2226',jet='600 Jet'
const lines=['theorem erdos_728_fc :','  …','0 < n ∧','ε * n < a ∧','ε * n < b ∧','a ! * b ! ∣','n ! * (a + b - n)! ∧','a + b > n + C * log n ∧',"a + b < n + C' * log n := by"]
// Reflow the Lean excerpt to fit a narrow slip. The highlighter follows
// the divisibility condition that will appear again in the paper.
function lean(c:C,m:boolean,t:number,reduced:boolean){
  c.save()
  c.translate(m?34:392,m?316:27);c.rotate(m?.015:-.024)
  const w=m?350:300,h=m?216:383
  c.save()
  const k=Math.hypot(c.getTransform().a,c.getTransform().b)
  c.shadowBlur=8*k;c.shadowOffsetX=3*k;c.shadowOffsetY=6*k;c.shadowColor='#58280d7a'
  c.fillStyle=tint(c,0,0,w,h,'#193946','#102734','#173038')
  c.fillRect(0,0,w,h);c.restore()
  const x=19, y=m?73:102, step=m?28:30
  type(c,'Lean',x,m?32:45,m?18:19,'#ffecc2','700 Gotham')
  const done=reduced?1:ease(3.82,4.21,t)
  c.save();c.globalAlpha*=done
  type(c,'Proof checked',w-20,m?32:45,m?16:15,'#a7eed3','600 Work','right')
  paint(c,'M'+(w-151)+' '+(m?24:38)+'l5 5 10 -11',null,2.6,'#a7eed3')
  c.restore()
  c.fillStyle='#8ac9d45c';c.fillRect(18,m?45:66,w-36,1)
  const list=m?[0,1,5,6,1]:[0,1,2,3,4,5,6,7,8]
  const scan=reduced?10:mix(-1,9,ease(1.52,4.09,t))
  list.forEach((id,i)=>{
    const yy=y+i*step, active=id===5||id===6
    if(active){
      c.fillStyle='rgba(242,184,70,'+.13*(reduced?1:ease(2.81,3.36,t))+')'
      c.fillRect(0,yy-step*.72,w,step)
    }
    if(!reduced){
      const a=pulse(scan,id,1)
      c.fillStyle='rgba(125,253,219,'+.14*a+')';c.fillRect(0,yy-step*.72,w,step)
      c.fillStyle='rgba(125,253,219,'+.81*a+')';c.fillRect(0,yy-step*.72,3,step)
    }
    type(c,lines[id],x+(id>1?11:0),yy,m?16:active?18:15,active?'#ffcf79':id===0?'#ffa495':'#c4e4e5',jet,'left',w-43)
  })
  c.fillStyle='#879ca970';c.fillRect(17,h-18,w-34,.8)
  c.translate(w*.348,-3)
  const hook='M0 14 V4 Q0 -7 10 -7 Q20 -7 20 4 V39 Q20 48 13 48 Q6 48 6 39 V10'
  paint(c,hook,null,4.4,'#181519')
  paint(c,hook,null,2.7,tint(c,0,0,20,0,'#736a58','#feebbd','#a19889'))
  c.restore()
}
function print(c:C,stock:HTMLImageElement,w:number,h:number,first:boolean){
  const m=w<550,x=m?34:45
  c.drawImage(stock,0,0,w,h)
  c.fillStyle=tint(c,0,0,w,h,'#f9daa93a','#fff5d523','#81431728');c.fillRect(0,0,w,h)
  c.fillStyle=tint(c,0,0,26,0,'#985a2e88','#87562a13','#87562a00');c.fillRect(0,0,26,h)
  for(let i=0;i<340;i++){
    c.fillStyle='rgba(99,61,31,'+rand(i)*.13+')'
    c.fillRect(rand(i+2)*w,rand(i+3.5)*h,rand(i+1)*2,.7)
  }
  type(c,first?'January 6, 2026':'January 12, 2026',x,m?63:82,m?21:20,red,'700 Gotham')
  if(first){
    const news=m?['GPT-5.2 Pro and','Harmonic’s Aristotle','solved Erdős','problem 728.']:
      ['GPT-5.2 Pro','and Harmonic’s','Aristotle solved','Erdős','problem 728.']
    news.forEach((s,i)=>type(c,s,x,(m?110:134)+i*(m?41:40),m?34.5:37,black,'900 Gotham','left',m?340:300))
    type(c,'The question about factorials',x,m?266:331,m?19:20,'#4c4337','600 Work','left',m?330:321)
    type(c,'had been open since 1975.',x,m?289:354,m?19:20,'#4c4337','600 Work')
  }else{
    const news=m?['Nat Sothanaphan','published the Lean','proof in standard','math notation.']:['Nat Sothanaphan published','the Lean proof in standard','mathematical notation.']
    news.forEach((s,i)=>type(c,s,x,(m?122:142)+i*(m?42:41),m?34:36,black,'900 Gotham','left',m?344:618))
    type(c,'One condition in the proof',x,m?335:277,m?20:17,'#6a5041','600 Work')
    const y=m?386:325
    c.fillStyle='#292328';c.font='italic '+(m?31:43)+'px Georgia,serif'
    c.fillText('a! b!',x,y)
    const bar=x+(m?74:103)
    c.fillRect(bar,y-(m?25:35),m?1.9:2.6,m?33:45)
    c.fillText('n! (a + b − n)!',bar+(m?12:17),y)
    type(c,'The bar means “divides evenly.”',x,m?453:381,m?20:19,'#4c4036','600 Work','left',w-2*x)
  }
}
export class Proof {
  private pages=new Map<number,HTMLCanvasElement>()
  constructor(private page:Paper,private p:Paints){emptied(me=>{gone(...me.pages.values());me.pages.clear()},this,'january')}
  prepare(m:boolean){
    const w=m?410:710,h=m?560:431
    if(this.pages.has(w))return
    for(const id of [w,-w,0]){
      const c=sheet(2*w,2*h); c.scale(2,2)
      print(c,this.p.stock,w,h,id>=0)
      if(id===w)lean(c,m,5,true)
      this.pages.set(id===0?2*w:id,c.canvas)
    }
  }
  draw(c:C,w:number,h:number,t:number,reduced:boolean){
    const m=w/h<1.01
    this.prepare(m)
    const a=reduced?+(t>.54):ease(.16,1.12,t)
    const b=reduced?+(t>5.95):ease(5.32,6.74,t)
    this.page.draw(c,w,h,52+t,reduced,(c,W,H,cover)=>{
      if(a===0)return
      if(a<1&&!this.pages.has(3*W)){
        const q=sheet(2*W,2*H);q.scale(2,2);q.drawImage(cover,0,0,W,H)
        shadeLeaf(q,W,H)
        this.pages.set(3*W,q.canvas)
      }
      if(a>0){
        if(b>0)c.drawImage(this.pages.get(-W)!,0,0,W,H)
        if(b===0){
          c.drawImage(this.pages.get(2*W)!,0,0,W,H)
          lean(c,m,t,reduced)
        }else turn(c,this.pages.get(W)!,this.p.stock,W,H,b)
      }
      if(a<1)turn(c,this.pages.get(3*W)!,this.p.stock,W,H,a)
      if(!reduced){
        if(t<1.53||t>5&&t<6.75){
          const p=t<3?a:b, s=t<3?t:t-5.08
          const arrival=1-ease(0,t<3?.18:.26,s),leave=t<3?ease(.61,1.27,s):ease(.85,1.48,s)
          const u=sat((p-.43)/.15),corner=fold(W,H,Math.min(p,.43)+.15*(u-.5*u*u))
          pinchCorner(c,corner.x+8+W*(.2*arrival+.31*leave),corner.y-4+(H+240)*(.46*arrival+leave),
            m?.54:.75,.21-.46*p+.44*leave,arrival+ease(.8,1.03,s),Math.sin(p*Math.PI))
        }
        const move=1-windowed(t,1.17,1.97,4.71,5.25)
        if(move<1)brace(c,-12-231*move,H*(m?.68:.75)+151*move,m?.29:.45,.05-.36*move,move)
      }
      if(b===1){
        const x=m?164:228, y=m?398:338, len=m?142:198
        const ink=reduced?+(t>8.7):ease(8.18,9.01,t)
        const u=x+ink*len,v=y-3*Math.sin(Math.PI*ink)
        if(ink>0){
          const trace=new Path2D()
          for(let i=0;i<=20;i++){
            const k=i/20*ink
            trace.lineTo(x+len*k,y-3*Math.sin(k*Math.PI)+.48*Math.sin(23*k))
          }
          paint(c,trace,null,m?3.2:3.7,'#b83125')
          c.save();c.translate(1,-1.7);paint(c,trace,null,1.5,'#c82b1c7b');c.restore()
        }
        if(!reduced&&t>7.26&&t<10.24){
          const inAir=1-ease(7.26,8.18,t),out=ease(9.01,10.24,t),z=inAir+out
          const lift=keys(t,[[7.26,1],[7.99,.48],[8.18,0],[9.01,0],[9.41,.56],[10.24,1]])
          // Up from below and straight back down, so the note stays readable.
          leftGrasp(c,[u-W*(inAir*.36+out*.24),v-23*lift+(inAir*.86+out*1.05)*H],.02+.11*ink+.14*z,
            m?.285:.37,lift,(1-lift)*.71,true)
        }
      }
    })
  }
}
