import {type C,paint,oval,type,tint,mix,ease} from '../overture/paint.ts'
import {glass} from './reach.ts'
import slate from './claude-slate.json' with {type:'json'}

// The two original vector paths in Anthropic’s press kit stay sharp during
// the move past the phone. Dispatch was the thread name in Claude Cowork.
// https://claude.com/resources/articles/dispatch-and-computer-use
const logo=slate.paths.map(({d,fill})=>({shape:new Path2D(d),fill}))
const ink='#191815',clay='#c36340'
function box(c:C,x:number,y:number,w:number,h:number,r:number,color:string){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}

export function conversation(c:C,touch:number,sent:number){
  c.save()
  // Stay inside the bezel, clear of the notch and curled fingers.
  c.beginPath();c.roundRect(126.5,79,167,361,20);c.clip()
  c.fillStyle=tint(c,0,94,0,440,'#faf9f5','#faf8f4','#f1dcd0')
  c.fillRect(126,92.5,168,350)
  c.save()
  const k=128/slate.viewBox[2]
  c.translate(146,109);c.scale(k,k)
  for(const {shape,fill} of logo)paint(c,shape,fill)
  c.restore()
  type(c,'Dispatch',210,169,23,ink,'600 Work','center')
  box(c,174,177,72,21,11,'#e6efdc')
  oval(c,186,187.5,3.35,3.35,'#397121')
  type(c,'Online',213.5,192.1,13.4,'#2d541b','600 Work','center')

  // Send lifts the draft out of its composer and leaves the arrow
  // inactive as the camera follows the request to the Mac.
  const send=ease(0,.95,sent)
  box(c,136,220+115*send,148,181-115*send,18,'#decfc3')
  box(c,136,219+115*send,148,180-115*send,18,'#fffefa')
  if(send){
    c.save();c.globalAlpha*=send
    box(c,144,218,140,107,17,clay)
    c.restore()
  }
  const text=mix(27,24,send)
  for(const [i,line] of ['Open my','windmill','photo.'].entries()){
    type(c,line,148+6*send,258-11*send+i*(32-5*send),text,
      send>.55?'#fffdf9':ink,'600 Work','left',121)
  }
  c.save()
  c.translate(160,366)
  paint(c,'M-7 0H7M0 -7V7',null,2.2,'#58534c')
  c.restore()
  c.save()
  c.translate(glass.x,glass.y)
  const press=1-.145*touch
  c.scale(press,press)
  c.globalAlpha*=1-.61*send
  oval(c,0,0,21.4,21.4,clay)
  paint(c,'M0 10V-10M-9 -1L0 -10L9 -1',null,3,'#fffefa')
  c.restore()
  c.restore()
}
