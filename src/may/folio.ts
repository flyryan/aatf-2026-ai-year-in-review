import {type C,type Point,type Ink,ease,paint,oval,spot,pulse,tint,type as letters} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'

// An upright volume, seen from just above the desk. The hinge, the edges of
// each section and the ink share a projection. Positive depth faces the lens.
export type Face=(u:number,v:number)=>Point
const W=144,H=224
const binding='#361820',edge='#5a3322'
const cy=Math.cos(.307),sy=Math.sin(.307),ct=Math.cos(.477),st=Math.sin(.477)
const cr=Math.cos(-.122),sr=Math.sin(-.122)
function project(x:number,y:number,z:number):Point{
  const n=ct*z-st*y
  const dx=cy*x+sy*n,dy=-ct*y-st*z
  const perspective=.768*1060/(1060+sy*x-cy*n)
  return [559+perspective*(cr*dx-sr*dy),438+perspective*(sr*dx+cr*dy)]
}

function outline(points:Point[]){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(let i=1;i<points.length;i++)p.lineTo(...points[i])
  p.closePath()
  return p
}

function surface(f:Face,from=0,to=1){
  const p:Point[]=[]
  for(let j=0;j<=12;j++)p.push(f(j/12,from))
  for(let j=12;j>=0;j--)p.push(f(j/12,to))
  return outline(p)
}

function stroke(c:C,f:Face,v:number,from:number,to:number,colour:Ink,width:number){
  c.beginPath()
  for(let j=0;j<=10;j++){
    const [x,y]=f(from+(to-from)*j/10,v)
    if(j)c.lineTo(x,y)
    else c.moveTo(x,y)
  }
  c.lineWidth=width;c.strokeStyle=colour;c.stroke()
}

// Set a baseline in the page's own tangent plane. Only the impression of
// the letters is flat. The baseline slopes and foreshortens with the leaf.
function line(c:C,f:Face,y:number,txt:string,size:number,colour:string,font:string,center=false){
  const a=f(.105,y),b=f(.895,y),m=f(.5,y),d=f(.5,y-.04)
  c.save()
  c.transform((b[0]-a[0])/(.79*W),(b[1]-a[1])/(.79*W),(m[0]-d[0])/(.04*H),(m[1]-d[1])/(.04*H),...m)
  letters(c,txt,center?0:-W*.395,0,size,colour,font,center?'center':'left',.79*W)
  c.restore()
}

// Both leaves belong to the Rust edition. The code samples illustrate
// the page contents, and are not excerpts from the Bun source tree.
const rust=[
  'pub fn sum(','    bytes: &[u8],',') -> u64 {','    let mut n = 0;','    for &b in bytes {',
  '        n += b as u64;','    }','    n','}', '',
  'pub fn odd(n: u32) -> bool {','    (n & 1) == 1','}'
]
export function leaf(c:C,f:Face,stock:HTMLImageElement,content:'endpaper'|'Rust'|'blank',arriving=1){
  const rustPage=content==='Rust'
  const accent='#922f23'
  const paper=surface(f)
  const a=f(0,.52),b=f(1,.52)
  const left=content==='endpaper'
  const first=left?b:a,last=left?a:b
  const ivory=tint(c,...first,...last,'#c99564','#ffe6b7','#ffefc8','#fce6bd','#e1b581')
  paint(c,paper,ivory,1.26,edge)
  c.save();c.clip(paper)
  const top=f(0,0),right=f(1,0),bottom=f(0,1)
  c.save()
  c.transform(right[0]-top[0],right[1]-top[1],bottom[0]-top[0],bottom[1]-top[1],...top)
  c.globalAlpha*=.24
  c.drawImage(stock,-.21,-.24,1.44,1.48)
  c.restore()
  if(left){
    const gilt='#b87a3c'
    for(const k of [.082,.11]){
      paint(c,outline([f(k,k*.66),f(1-k,k*.66),f(1-k,1-k*.66),f(k,1-k*.66)]),null,.74,gilt)
    }
    // A printer's ornament on the flyleaf repeats the glider on the binding.
    const nose=f(.822,.324),tip=f(.194,.439),keel=f(.427,.503),wing=f(.575,.648)
    paint(c,outline([tip,nose,keel]),'#d9a458',1.54,'#86572f')
    paint(c,outline([keel,nose,wing]),'#995731',1.03,'#77301e')
    paint(c,outline([f(.49,.485),nose,wing]),'#f3c874',1.11,'#86401f')
    for(const y of [.271,.706])stroke(c,f,y,.26,.74,gilt,1.08)
    for(const k of [.4,.5,.6])oval(c,...f(k,.79),k===.5?2.3:1.1,k===.5?2.3:1.1,gilt)
  }else if(rustPage){
    c.save()
    c.globalAlpha*=ease(.11,.66,arriving)
    stroke(c,f,.076,.091,.909,accent,1.23)
    stroke(c,f,.249,.091,.909,accent,1.5)
    stroke(c,f,.262,.091,.909,accent,.61)
    line(c,f,.207,content,32,accent,'900 Gotham',true)
    const code=rust
    for(let j=0;j<code.length;j++){
      const y=.336+.043*j
      if(code[j])line(c,f,y,code[j],6.97,code[j].startsWith('pub')?accent:'#39352a','600 Jet')
    }
    stroke(c,f,.909,.091,.909,accent,.66)
    for(const k of [.46,.5,.54])oval(c,...f(k,.939),k===.5?1.7:.69,k===.5?1.7:.69,accent)
    c.restore()
  }else{
    for(let i=0;i<14;i++)stroke(c,f,.285+.044*i,.13,.9,'#af805e9d',.64)
  }
  c.restore()
}

function corner(c:C,f:Face,x:number,y:number,dx:number,dy:number,metal:Ink){
  const pts=[[0,0],[1,0],[1,.17],[.83,.19],[.78,.31],[.49,.49],[.31,.78],[.19,.83],[.17,1],[0,1]]
  paint(c,outline(pts.map(([a,b])=>f(x+a*dx,y+b*dy))),metal,1.06,edge)
  oval(c,...f(x+.27*dx,y+.27*dy),1.72,1.57,'#fff0b9',0,.67,edge)
}

function leather(c:C,f:Face,stock:HTMLImageElement,t:number,title:'Zig'|'Rust'='Rust'){
  const zig=title==='Zig'
  const [x,y]=f(0,0),[a,b]=f(1,1)
  const cover=surface(f)
  const dye=zig?tint(c,x,y,a,b,'#133746','#275a68','#1b4a57','#123540','#091e2c'):
    tint(c,x,y,a,b,'#6f1c24','#b2392c','#8a2825','#681922','#43131d')
  paint(c,cover,dye,2.1,zig?'#0c1621':binding)
  c.save();c.clip(cover)
  c.save();c.globalAlpha*=.061
  c.drawImage(stock,x-60,y-51,325,391)
  c.restore()
  const gilt=tint(c,x,y,a,b,'#c3874d','#fdda85','#fff2b9','#e5ae50','#ffc976')
  for(const k of [.075,.105]){
    const m=k*.715
    paint(c,outline([f(k,m),f(1-k,m),f(1-k,1-m),f(k,1-m)]),null,k<.08?1.5:.6,gilt)
  }
  for(const left of [true,false])for(const top of [true,false])
    corner(c,f,left?0:1,top?0:1,left?.214:-.214,top?.147:-.147,gilt)
  const groove=(k:number,col:string,size:number)=>paint(c,outline([f(k,0),f(k,1)]),null,size,col)
  groove(.041,zig?'#0a2232':'#531123',4)
  groove(.054,zig?'#87cbbb9e':'#e6866175',1.41)
  // The same dart comes to rest as a gold impression in the leather.
  const nose=f(.759,.255),tip=f(.235,.33),keel=f(.446,.401),wing=f(.536,.478)
  paint(c,outline([tip,nose,keel]),gilt,1.17,'#592122')
  paint(c,outline([keel,nose,wing]),'#a65d34',1.04,'#501522')
  paint(c,outline([f(.506,.367),nose,wing]),gilt,1.07,'#4b1422')
  line(c,f,.677,title,38,zig?'#0b2430':'#511823','900 Gotham',true)
  line(c,f,.665,title,38,'#ffe59e','900 Gotham',true)
  stroke(c,f,.737,.235,.765,gilt,1.2)
  for(const u of [.426,.5,.574]){
    const r=u===.5?.035:.013
    paint(c,outline([f(u-r,.79),f(u,.79-r*.7),f(u+r,.79),f(u,.79+r*.7)]),gilt)
  }
  const shine=zig?ease(.49,1.69,t):ease(10.64,11.47,t)
  if(shine>0&&shine<1){
    const u=x-97+(a-x+157)*shine
    c.fillStyle=tint(c,u,y,u+65,y-27,'#ffecaa00','#ffeba421','#fff6c054','#ffeba421','#ffcf7700')
    c.fillRect(x-60,y-51,325,391)
  }
  c.restore()
}

type Block=(u:number,v:number,depth:number)=>Point
function section(c:C,B:Block,thickness:number,front:boolean){
  const a=B(0,0,0),b=B(1,1,0)
  const light=tint(c,...a,...b,'#a05d39','#d39c62','#ffe2a5','#cc8a55')
  // The end grain wraps round all four sides, including the free edge
  // that comes towards us halfway through the turn.
  const side=(u:number,v:number,s:number,d:number)=>{
    const face=(x:number,y:number):Point=>B(u+(s-u)*x,v+(d-v)*x,-thickness*y)
    const p=face(0,0),q=face(1,0),r=face(0,1)
    if((q[0]-p[0])*(r[1]-p[1])>(q[1]-p[1])*(r[0]-p[0]))return
    paint(c,surface(face),light,1.32,edge)
    for(let i=1;i<=thickness/2;i++)stroke(c,face,i*2/thickness,0,1,i%3?'#7e512960':'#fff3c490',.71)
  }
  if(front){side(0,0,1,0);side(1,0,1,1);side(1,1,0,1);side(0,1,0,0)}
  else {side(1,0,0,0);side(1,1,1,0);side(0,1,1,1);side(0,0,0,1)}
}

function board(c:C,f:Block,depth:number,show:boolean,stock:HTMLImageElement,t:number){
  const wrap=(u:number,v:number,d:number)=>f(u*1.058,v*1.063-.0315,-depth-d)
  const back:Face=(u,v)=>wrap(u,v,6)
  const a=wrap(0,1,0),b=wrap(1,1,0)
  paint(c,surface(back),'#64212a',2.05,binding)
  for(const [u,v,s,d] of [[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]]){
    const wall=(x:number,y:number)=>wrap(u+(s-u)*x,v+(d-v)*x,6*y)
    paint(c,surface(wall),tint(c,...a,...b,'#4e171d','#ac392f','#7e2b28'),1.23,binding)
  }
  if(show)leather(c,back,stock,t)
  else paint(c,surface((u,v)=>wrap(u,v,0)),'#942522',1.57,binding)
}

const carriage=(t:number)=>ease(10.34,10.816,t)
function stand(c:C,t:number){
  const close=carriage(t)
  c.save();c.translate(491,473);c.rotate(-.113)
  c.scale(1.422-.39*close,1)
  spot(c,6,19,229,44,'#3b1806de','#3b180690','#3b180600')
  spot(c,9,19,152,21,'#240c0cbf','#35150700')
  for(const x of [-74,91]){
    c.save();c.translate(x,0)
    paint(c,'M-75 -23L-30 -129L30 -22H10L-28 -92L-65 -22Z',
      tint(c,-48,-65,-6,-46,'#511d16','#d58739','#8b552f','#492414'),1.8,'#361c13')
    paint(c,'M-72 -25L-31 -122',null,1.12,'#ffc672')
    paint(c,'M-61 -25L-63 -23L-60 -17L-55 -18L-61 -27Z','#71402b',1.85,edge)
    c.restore()
  }
  paint(c,'M-134 -19L-137 -35H101L133 -20L129 -2H-132Z',
    tint(c,0,-37,0,1,'#591e16','#b46b38','#783015','#571d14'),1.8,'#3b1716')
  paint(c,'M-134 -19L-137 -35H101L133 -20Z','#e09857',1.58,'#351c14')
  c.restore()
}

export function plaque(c:C,t:number){
  const close=carriage(t)
  c.save();c.translate(491,469);c.rotate(-.113)
  c.save();c.scale(1.422-.39*close,1)
  const trim=tint(c,0,-22,0,23,'#d89f4c','#ffe5a0','#c48139','#83471d','#c7893a','#764120')
  const dark='#412016'
  paint(c,'M-130 -21H128V-4L120 1H-122L-130 -3Z',trim,1.7,dark)
  paint(c,'M-128 -18H125 M-126 -7H124',null,1.26,'#fff4bd')
  for(const x of [-108,107]){
    c.save();c.translate(x,0)
    if(x>0)c.scale(-1,1)
    spot(c,2,20,27,6,'#230d06fa','#3b130800')
    paint(c,'M12 -8C-8 -12 -3 2 -19 9Q-24 17 -17 20H-3Q4 5 21 4L46 1L45 -14Z',trim,1.67,dark)
    paint(c,'M-6 14Q-12 4 25 -4L45 -5 M-14 11Q-11 10 -8 6',null,1.45,'#f7d27c')
    paint(c,'M-10 -9Q-23 -18 -15 -29C-9 -36 3 -29 -4 -22Q1 -17 11 -19H38L48 -12H10Q-5 -8 -10 -9Z',trim,1.59,dark)
    paint(c,'M-13 -23Q-10 -16 0 -15 M9 -17H39',null,1.17,'#fff0b2')
    oval(c,0,-13,3.7,3.7,'#ffe198',0,.8,dark)
    oval(c,0,-13,1.95,2.1,'#784622')
    c.restore()
  }
  c.restore()
  // The two carriage rails meet at the fixed brass nameplate.
  const outline='M-76 -8L-68 -24Q-59 -24 -57 -32L57 -32Q59 -24 68 -24L76 -8L67 7Q59 7 56 14H-56Q-59 7 -67 7Z'
  c.save();c.translate(1,3)
  paint(c,outline,'#592919',1.6,dark);c.restore()
  paint(c,outline,tint(c,-74,-31,65,10,'#8f4f28','#fee399','#eeb860','#ffdb80','#9a592c'),1.83,dark)
  c.save();c.translate(0,-.82);c.scale(.948,.862)
  paint(c,outline,tint(c,-23,-32,15,17,'#ffd075','#ffe79c','#dc9c47'),1.08,'#99602e')
  c.restore()
  for(const x of [-56,56]){
    oval(c,x,-9,3.45,3.45,trim,0,1,'#63311f')
    paint(c,'M'+(x-1)+' -8l2 -2',null,1.1,dark)
  }
  letters(c,'Bun',0,3.8,34,'#ffdfa1','700 Georgia','center')
  letters(c,'Bun',0,2.4,34,'#4d2217','700 Georgia','center')
  c.globalAlpha*=pulse(t,10.94,.156)
  spot(c,-55,-10,20,4,'#fff5bbad','#f0931f00')
  c.restore()
}

// The first volume stays closed. Project its page block, curved spine
// and gilding through the same camera as the second book and the planes.
function original(c:C,stock:HTMLImageElement,t:number){
  const block:Block=(u,v,d)=>project(-323+W*u,H*(1-v),d+18)
  const casing:Face=(u,v)=>block(u*1.058,v*1.063-.0315,6)
  const back:Face=(u,v)=>block(u*1.058,v*1.063-.0315,-52)
  paint(c,surface(back),'#173947',4,'#0f1620')
  section(c,block,46,true)
  const spine:Face=(u,v)=>{
    const [x,y]=casing(0,v)
    return [x-12.6*Math.cos(u*Math.PI*.5),y+17*(1-Math.sin(u*Math.PI*.5))*(1-ease(.88,1,v))+(1-u)*2]
  }
  const [x,y]=spine(0,0),[a,b]=spine(0,1)
  const depth=tint(c,x,y,x+13,y-13*(a-x)/(b-y),'#0d1c27','#21455a','#376174','#1c3643')
  paint(c,surface(spine),depth,1.74,'#151c26')
  for(const v of [.09,.16,.84,.91]){
    stroke(c,spine,v+.009,0,1,'#101924',2.6)
    stroke(c,spine,v,0,1,'#dfb971',1.63)
  }
  leather(c,casing,stock,t,'Zig')
}

export function volume(c:C,stock:HTMLImageElement,t:number,n:number,total:number,last:number){
  stand(c,t)
  const shift=carriage(t)
  c.save()
  c.translate(56*shift,-6.3*shift)
  original(c,stock,t)
  c.restore()
  const progress=ease(10.056,10.807,t)/ease(10.056,10.807,10.75)
  const close=Math.min(1,progress)
  const s=Math.sin(Math.PI*close),b=Math.cos(Math.PI*close)
  const height=-15+15*n/total
  const lift=(u:number)=>Math.sin(Math.PI*u)*5 + (1-Math.exp(-u*9))*4
  const right:Block=(u,v,d)=>project(W*u,H*(1-v),height+d+lift(u)*(1-close))
  const left:Block=(u,v,d)=>project(-W*u*b+s*d,H*(1-v),W*u*s+b*(d+lift(u)*(1-close)))
  const surfaceR:Face=(u,v)=>right(u,v,0)
  const surfaceL:Face=(u,v)=>left(1-u,v,0)
  const A=surfaceL(0,0),B=surfaceL(1,0),C=surfaceL(0,1)
  const outside=(B[0]-A[0])*(C[1]-A[1])<(B[1]-A[1])*(C[0]-A[0])
  const rightDepth=27+height
  c.save()
  c.translate(-52*shift,5.9*shift)
  board(c,right,rightDepth,false,stock,t)
  section(c,right,rightDepth,true)
  leaf(c,surfaceR,stock,n?'Rust':'blank')
  if(n){
    const settle=pulse(t,last,.066)
    c.save();c.globalAlpha*=.49*settle
    spot(c,...surfaceR(.54,.55),115,129,'#fffaafbc','#f9c65100')
    c.restore()
  }
  // The turning section casts a shadow that advances over the new pages.
  if(close>0){
    // It starts at the hinge, where the page already lies, so it comes softly.
    c.save();c.clip(surface(surfaceR));c.globalAlpha*=ease(0,.06,close)
    const lip=surfaceR(close*1.45,1)
    c.fillStyle=tint(c,lip[0]-78,lip[1],lip[0]+26,lip[1]-21,'#36150f9f','#32191443','#180a0800')
    c.fillRect(433,164,306,318);c.restore()
  }
  if(outside){
    section(c,left,18,false)
    board(c,left,18,true,stock,t)
    // Wrap the spine continuously between both outer boards. Its
    // leading edge follows the hinge during the entire closing stroke.
    const binding:Face=(u,v)=>{
      const p=right(0,v*1.063-.0315,-rightDepth-6)
      const q=left(0,v*1.063-.0315,-24)
      return [p[0]+u*(q[0]-p[0])-5.64*Math.sin(Math.PI*u),p[1]+u*(q[1]-p[1])]
    }
    const [x,y]=binding(0,0),[a,b]=binding(1,1)
    paint(c,surface((u,v)=>binding(v,u)),tint(c,x,y,a,b,'#641a25','#ab312a','#561424'),1.7,'#42181b')
    for(const v of [.09,.16,.84,.91])stroke(c,binding,v,0,1,'#deb571',1.5)
  }else{
    board(c,left,18,false,stock,t)
    section(c,left,18,false)
    leaf(c,surfaceL,stock,'endpaper')
  }
  c.restore()
  return (u:number,v:number,d:number)=>right(u,v,d)
}
