import {type C,sheet,tint,ease,mix,spot,oval,paint,TAU} from '../overture/paint.ts'
import {type Lens,lane,widthAt,cliff} from './lens.ts'
import {google} from '../overture/plates.ts'
import {level} from '../overture/near.ts'
import {rand} from '../stage/math.ts'

const floorScale=56, depth=46, fieldLeft=-17
const posts=Array.from({length:15},(_,i)=>26.8-1.65*i)
type Tile=HTMLImageElement|ImageBitmap
function fence(z:number,side:number){
  return lane(z)+side*(1.33+.03*Math.sin(z*42+side))
}
export function* meadow(grass:Tile,trail:Tile){
  // Chrome paints this fill in main memory, and would first fetch the whole sheet back from the
  // graphics card. So there the sheet is in main memory from the start; it looks just the same.
  const el=document.createElement('canvas');el.width=44*floorScale;el.height=depth*floorScale
  const q=el.getContext('2d',google?{willReadFrequently:true}:undefined)!
  q.save()
  // The atlas is a true plan view. Map one end of every fence shadow
  // to the same world point that its upright uses in projection.
  q.translate(0,q.canvas.height);q.scale(floorScale,-floorScale);q.translate(-fieldLeft,0)
  function repeat(im:Tile,meters:number){
    const mat=q.createPattern(im,'repeat')!
    mat.setTransform(new DOMMatrix().scale(meters/im.width))
    return mat
  }
  const bank=new Path2D()
  for(let i=0;i<=420;i++){
    const z=depth*i/420
    bank.lineTo(cliff(z)+rand(i+.42)*.12,z)
  }
  bank.lineTo(28,depth);bank.lineTo(28,0);bank.closePath()
  q.clip(bank)
  // A quarter of the sheet a step, cut between two rows of dots.
  const quarters=function*(){for(let i=0;i<4;i++){q.fillRect(fieldLeft,depth/4*i,44,depth/4);yield}}
  q.fillStyle=repeat(grass,9);yield* quarters()
  q.fillStyle=tint(q,-7,6,11,31,'#ffba495c','#ffce5535','#fcc1641f','#ffe9a449');yield* quarters()
  for(let i=0;i<148;i++){
    const x=rand(i+.17)*25-12,z=rand(i*1.83)*depth
    oval(q,x,z,.4+rand(i+.4)*2,.23+rand(i+.84)*1.21,i%2?'#fcb94233':'#66432f1f',rand(i)*Math.PI)
  }
  const path=new Path2D()
  for(const side of [-1,1])for(let i=0;i<=512;i++){
    const z=29*(side===-1?i:512-i)/512
    path.lineTo(lane(z)+side*(widthAt(z)+rand(i+side*.6)*.091),z)
  }
  path.closePath();yield
  paint(q,path,'#dfb663',.195,'#e3b76096');yield
  paint(q,path,repeat(trail,4.7),.04,'#87653d76')
  yield
  for(let i=0;i<1200;i++){
    if(i%300===0)yield
    const z=rand(i)*29,s=i%2?1:-1
    const x=lane(z)+s*widthAt(z)*(.51+.81*rand(i*3.746))
    const a=.02+rand(i+5.34)**5*.156
    oval(q,x,z,a,.52*a,i%3?'#55403466':'#fff1c88c',TAU*rand(i+1.3))
  }
  yield
  for(const z of posts)for(const s of [-1,1]){
    const x=fence(z,s)
    paint(q,'M'+x+' '+z+'l.68 .28',null,.135,'#49382b58')
    oval(q,x,z,.28,.23,'#57361e49')
  }
  oval(q,3.88,32.06,7.35,3.19,'#28162a58',.388)
  oval(q,.15,30,3.6,3.52,'#28182258')
  q.fillStyle=tint(q,0,depth-9,0,depth,'#eab95c00','#eca34527','#e2ad526b')
  q.fillRect(fieldLeft,depth-9,44,9)
  q.restore()
  return new Meadow(q.canvas)
}

// Reproject the ground by horizontal scanline, sampling a continuous range
// in z for each output row. Near stones move much faster than distant grass.
// Chrome makes a copy of the sheet in every size it needs here, one after the other from the far
// rows to the near ones. Each begins a step of its own.
function* terrain(c:C,v:Lens,img:HTMLCanvasElement){
  let size=-1
  const {w,h,x,y,z,f,hy,front}=v
  const top=hy+y*v.size(depth)
  const band=Math.max(1,Math.round(h/691))
  for(let py=Math.floor(top);py<h;py+=band){
    const near=y*f/(py+band-hy)
    const far=Math.min(depth-z,y*f/(py-hy))
    if(far<near)continue
    const k=f/((near+far)*.5)
    const su=Math.max(0,(x-front/k-fieldLeft)*floorScale-2)
    const sw=Math.min(img.width-su,w/k*floorScale+5)
    const sy=(depth-far-z)*floorScale,sh=Math.max(.2,(far-near)*floorScale)
    const next=level(img.width,img.height,k/floorScale,(band+.07)/sh)
    if(size>=0&&next!==size)yield
    size=next
    c.drawImage(img,su,sy,sw,sh,front+(su/floorScale+fieldLeft-x)*k,py,sw*k/floorScale,band+.07)
  }
}

// Split the shoreline into weathered rock faces. The folded ledge masks
// the near edge of the grass, and drops away toward the sea on the left.
function headland(c:C,v:Lens){
  const edge=(z:number)=>cliff(z)
  for(let i=0;i<50;i++){
    const z=depth-i*.735
    if(z<v.z+3.4)break
    const a=edge(z),b=edge(z-.84)
    const fall=3+rand(i+.7)*2
    const [x1,y1]=v.p(a+.35,-.01,z),[x2,y2]=v.p(b+.26,-.01,z-.84)
    const [x3,y3]=v.p(b-1.02,-fall,z-.94),[x4,y4]=v.p(a-1.28,-fall,z)
    if(x1+v.size(z)*2<0)continue
    const bluff=new Path2D()
    bluff.moveTo(x1,y1);bluff.lineTo(x2,y2);bluff.lineTo(x3,y3)
    bluff.lineTo(x4,y4);bluff.closePath()
    paint(c,bluff,tint(c,x1,y1,x4,y4,'#72512e','#eebc71','#bc855a','#624e49'),.74,'#59353167')
    const ridges=new Path2D()
    ridges.moveTo(mix(x1,x2,.65),mix(y1,y2,.65))
    ridges.lineTo(x1-(y4-y1)*.19,y1+(y4-y1)*.47)
    ridges.lineTo(x4,y4);ridges.lineTo(x3,y3)
    paint(c,ridges,i%3===0?'#6c40353b':'#fff1a134')
  }
  // No rectangular ground edge at the horizon. The long, low ridgeline
  // behind the mill continues the furthest contour in the painted bay.
  const crest=new Path2D()
  const x0=edge(depth)
  for(let i=0;i<=164;i++){
    const x=x0+(47-x0)*i/164
    const h=.95+.47*Math.sin(.29*x)+1.5*ease(2,14,x)+.38*Math.cos(.61*x)
    crest.lineTo(...v.p(x,h*ease(0,6,i)+.13*rand(i),depth-.2))
  }
  crest.lineTo(...v.p(46,-5,depth));crest.lineTo(...v.p(x0+1.4,-2.4,depth))
  crest.closePath()
  const py=v.hy+v.y*v.size(depth)
  paint(c,crest,tint(c,0,py-4*v.size(depth),0,py+2*v.size(depth),'#525a40','#999440','#d6a34b','#9e8a3a','#7b642b'),.84,'#564621')
  c.save();c.clip(crest)
  for(let i=0;i<37;i++){
    const x=rand(i)*39-15,z=depth-.2
    const [a,b]=v.p(x,rand(i+2)*2.62,z)
    const k=v.size(z)
    oval(c,a,b,k*(.6+rand(i)*2.41),k*(.041+rand(i+.2)*.18),i%2?'#fae99358':'#423a242e',-.17)
  }
  c.restore()
}

function shadow(c:C,v:Lens,theta:number){
  c.save()
  const base=v.p(0,0,30),s=v.size(30)
  c.translate(...base)
  c.scale(s,s*.082);c.rotate(-.23)
  spot(c,1,0,4.4,4.2,'#3e261898','#2e141200')
  c.translate(5,-1);c.rotate(theta)
  for(let j=0;j<4;j++){
    c.fillStyle='#54341c52';c.fillRect(.8,-.4,6,1)
    c.rotate(Math.PI*.5)
  }
  c.restore()
}
function barrier(c:C,v:Lens,z:number,side:number,back:number){
  const X=fence(z,side),k=v.size(z)
  const [x,y]=v.p(X,0,z)
  const tilt=Math.sin(z*39)*.064+side*.026, height=.78+Math.sin(17*z)*.054
  const [x0,y0]=v.p(fence(back,side),.58,back)
  const [x1,y1]=v.p(X,.58,z)
  if(back!==z){
    const rope=new Path2D()
    rope.moveTo(x0,y0);rope.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+.163*k,x1,y1)
    paint(c,rope,null,Math.max(.91,k*.035),'#36251e')
    c.save();c.translate(0,-k*.012);paint(c,rope,null,k*.01,'#efbd76');c.restore()
  }
  if(x<-k||x>v.w+k)return
  c.save();c.translate(x,y);c.scale(k/100,k/100);c.rotate(tilt)
  const a=-height*100
  const beam=new Path2D()
  beam.moveTo(-5,2);beam.lineTo(-6,a+3);beam.lineTo(-3,a-1);beam.lineTo(6,a);beam.lineTo(6.2,0);beam.closePath()
  paint(c,beam,tint(c,-6,0,6,0,'#ecc686','#bd8b55','#946345','#624335','#3f3630'),1.91,'#35261c')
  paint(c,'M-5 '+(a+3)+'l5 -4 6 2 -5 4Z','#f7c58a',.96,'#382b25')
  paint(c,'M-3 -71L-4 -13 M2 -65L2 -43 M2 -38L1 -25',null,.86,'#473022aa')
  paint(c,'M-6 -58L6 -60M-6 -55L6 -57',null,2.35,'#51321e')
  paint(c,'M-6 -59L2 -60M-6 -56L1 -57',null,1,'#e0ae73')
  c.restore()
}

// Brushwork is painted once at high resolution. Sprigs are planted in
// world coordinates, leaning into the wind at their individual roots.
function tuft(id:number){
  const c=sheet(124,132)
  c.translate(62,123)
  spot(c,0,-4,45,9,'#30240f99','#4a321900')
  const palette=['#625827','#826c2c','#ac8d39','#c6a24d','#f7d16a','#f7c04c','#4e512a']
  for(let j=0;j<19;j++){
    const n=id*23.27+j, side=rand(n)*2-1, top=-21-rand(n+2.8)*58
    const p=new Path2D()
    p.moveTo(-5+side*12,0)
    p.quadraticCurveTo(side*15-6,top*.57,side*54,top*(1-.49*Math.abs(side)))
    p.quadraticCurveTo(side*15+4,top*.46,side*13+6,0)
    paint(c,p,palette[(j+id)%7],.71,'#614425aa')
  }
  if(id%4===0){
    paint(c,'M3 -2Q-5 -43 6 -91',null,3,'#574921')
    paint(c,'M6 -83 Q-16 -89 -15 -107 Q-5 -111 -1 -107 Q8 -118 14 -106 Q24 -109 24 -103 Q23 -88 6 -83Z',
      tint(c,0,-115,5,-83,'#ffbc39','#ff742c','#aa3023'),2,'#753c1c')
    paint(c,'M-10 -103Q-9 -91 2 -88 M12 -104L5 -87',null,2,'#efac35')
    oval(c,6,-86,4.5,2.4,'#552d1f')
  }
  return c.canvas
}
type Sprig={x:number,z:number,img:number,h:number}
function field(){
  const plants:Sprig[]=[]
  for(let i=0;i<2320;i++){
    const z=2+rand(i*3.762)*34
    const side=i%2?1:-1, near=i%3===1
    const x=near?lane(z)+side*(widthAt(z)+rand(i+9.1)*.82):cliff(z)+rand(i+7.7)*(.31+18*+(i%5!==0))
    if(Math.abs(x-lane(z))<widthAt(z)*.975||x>9)continue
    if(z>26.6&&Math.abs(x)<3.9)continue
    const img=Math.floor(rand(i+3.3)*20)%10
    plants.push({x,z,img:img===8||img===4?7:img,h:(.26+rand(i+7.81)*.56)*(near?.89:1.07)})
  }
  for(let j=0;j<310;j++){
    const z=5+rand(j+.5)*22, x=cliff(z)+.02+rand(j)*1.45
    if(x<lane(z)-widthAt(z))plants.push({x,z,h:.49+rand(j+.43)*.64,img:j%13===0?0:1+j%3})
  }
  return plants.sort((a,b)=>b.z-a.z)
}
export class Meadow{
  private tufts=Array.from({length:10},(_,i)=>tuft(i))
  private blades=field()
  private atlas:HTMLCanvasElement
  constructor(atlas:HTMLCanvasElement){this.atlas=atlas}
  *floor(c:C,v:Lens,angle:number){
    headland(c,v)
    yield
    yield* terrain(c,v,this.atlas)
    shadow(c,v,angle)
  }
  plants(c:C,v:Lens,t:number){
    let post=0
    for(const g of this.blades){
      if(g.z<v.z+1.69)break
      while(post<posts.length&&posts[post]>g.z){
        for(const side of [-1,1])barrier(c,v,posts[post],side,posts[Math.max(0,post-1)])
        post++
      }
      const k=v.size(g.z),height=k*g.h
      const x=v.front+(g.x-v.x)*k,y=v.hy+v.y*k
      if(x< -height||x>v.w+height||y>v.h+height)continue
      const shear=.21+.14*Math.sin(t*2.44+g.z*2)+.064*Math.sin(t*4.82+g.x*7)
      c.save();c.translate(x,y)
      c.transform(1,0,-shear,1,0,0)
      c.drawImage(this.tufts[g.img],-height*.465,-height*.913,height*.93,height)
      c.restore()
    }
  }
}
