import {type C,ease,mix,paint,oval,sheet,spot} from '../overture/paint.ts'
import {Plume} from './plume.ts'
import {whole} from '../stage/whole.ts'
import {emptied} from '../overture/kept.ts'

function foldedMap(){
  const q=sheet(384,253)
  q.scale(3,3);q.translate(64,42)
  q.fillStyle='#ede0b5';q.fillRect(-64,-42,128,85)
  paint(q,'M-64 -42H19Q-4 -23 5 -19 Q11 -10 -11 -8 T-37 16L-50 43H-64Z','#56969d')
  paint(q,'M-23 38Q-12 5 4 9Q19 14 35 -26',null,2.25,'#b66238')
  for(let i=0;i<4;i++){
    const path=new Path2D()
    path.moveTo(-65,33+i*3);path.bezierCurveTo(3,-31,54,64,70,-17+i*5)
    paint(q,path,null,.69,'#9e853e61')
  }
  oval(q,35,-26,5.75,5.75,'#b93121',0,1,'#f9eec9')
  oval(q,35,-26,2.12,2.12,'#ffe882')
  return q.canvas
}
function stock(c:C,im:HTMLCanvasElement,w:number,h:number,pitch:number,pad:number){
  const sn=Math.sin(pitch),cs=Math.cos(pitch),f=740
  const scale=(v:number)=>f/(f-(v-.5)*h*sn)
  const y=(v:number)=>(v-.5)*h*cs*scale(v)
  const top=scale(0),low=scale(1)
  // The back edge of the print is further from the eye until it lifts.
  // Project horizontal strips of the sketch in the same pinhole lens.
  const p=new Path2D()
  p.moveTo(-(w*.5+pad)*top,y(0)-pad);p.lineTo((w*.5+pad)*top,y(0)-pad)
  p.lineTo((w*.5+pad)*low,y(1)+pad);p.lineTo(-(w*.5+pad)*low,y(1)+pad)
  p.closePath()
  paint(c,p,'#fff4d9')
  if(pitch===0)c.drawImage(im,-w*.5,-h*.5,w,h)
  else{
    const n=Math.ceil(h*.33)
    for(let i=0;i<n;i++){
      const v=i/n,next=(i+1)/n,width=w*scale(v+.5/n)
      c.drawImage(im,0,im.height*v,im.width,im.height/n,-width/2,y(v),width,y(next)-y(v)+.62)
    }
  }
}
export class Delivery {
  private smoke=new Plume()
  private map=foldedMap()
  constructor(){emptied(me=>{me.map=foldedMap()},this)}
  draw(c:C,t:number,art:HTMLCanvasElement,cx:number,cy:number,vw:number,vh:number,reduced:boolean){
    if(t<6.1)return
    const push=reduced?+(t>=9):ease(7.65,9.24,t)
    const first=t-6.1,second=t-6.5
    if(first>.173){
      c.save();c.translate(428,476)
      c.rotate(-.184)
      spot(c,0,9,96,33,'#411e13b8','#4b210f00')
      const rise=reduced?1:ease(.21,.67,first)
      stock(c,this.map,85+24*rise,71,1.21-.31*rise,4)
      c.restore()
    }
    if(second>.173){
      const rise=reduced?1:ease(.22,1.097,second)
      const scale=Math.min(179/vw,144/vh)
      const pitch=(1-rise)*1.258
      const depth=mix(scale*(.65+.35*rise),1,push)
      const W=vw*depth,H=vh*depth
      const x=mix(528-3*rise,cx,push)
      const y=mix(485-rise*(H*.5+35),cy,push)
      c.save()
      c.globalAlpha*=1-push
      spot(c,544,494,119,25,'#3c180ebe','#43150600')
      c.restore()
      c.save();c.translate(x,y)
      c.rotate((.116-.217*rise)*(1-push))
      c.save();c.globalAlpha*=rise*(1-push)
      c.shadowColor='#180b0d7a';c.shadowOffsetY=11;c.shadowBlur=13
      c.fillStyle='#412312';c.fillRect(-W*.5,-H*.5,W,H)
      c.restore()
      whole(c)
      stock(c,art,W,H,pitch,5.71*(1-push))
      c.restore()
    }
    if(!reduced){
      this.smoke.draw(c,437,481,first,false)
      this.smoke.draw(c,528,485,second,true)
    }
  }
}
