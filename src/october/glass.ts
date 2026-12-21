import {type C,type Point,ease,oval,paint,pulse,spot,tint} from '../overture/paint.ts'
import {alpha,flare} from '../august/stage.ts'
import {travel} from '../september/camera.ts'

// The painted bell is a cylinder with a rounded crown above the wings.
// Coordinates are in the same 1,000-unit room as the shelves and brass foot.
const radius=166,inside=157,glassIndex=1.5
const outline='M334 566V308C334 208 409 129 500 129S666 208 666 308V566C666 605 334 605 334 566Z'

// For a ray crossing two concentric surfaces, subtract the bends in
// the glass from the bends in air. The displacement reverses as the
// insect flies from the back of the dome toward the camera. Below the
// shoulder, the sides are straight so only horizontal distances change.
// Use coordinates relative to the centre of that shoulder.
export function refract(x:number,y:number,z:number):Point{
  const up=Math.min(0,y)
  const r=Math.hypot(x,up*.937)
  if(!r)return [x,y]
  const q=Math.min(r,inside-1)
  const bend=(a:number)=>Math.asin(a/inside)-Math.asin(a/radius)
  const angle=bend(q)-bend(q/glassIndex)
  const shift=Math.cos(angle)-1+z*Math.sin(angle)/r
  return [x+x*shift,y+up*shift]
}

// The arched window opposite the table is reflected across the front.
// Track its half-angle as the camera settles, then pushes through the
// final page. Curved panes narrow toward the crown and the outer walls.
export function windowAngle(t:number){
  return travel(t,[[4.26,.55],[5.18,.021],[6.78,-.47],[8.37,-.374],[9.69,-.184],[10.57,-.069],[11.54,.693],[12,.78]])
}
export function reflection(angle:number,u:number,v:number):Point{
  const arc=Math.max(0,(306-v)/162)
  const a=angle+u+.00065*(303-v)+.19*arc*arc-.047*Math.sin((v-306)*.014)
  const y=v+29*(Math.cos(1.66*a)-.86)+6*Math.sin(a)
  const rise=Math.max(0,(306-y)/177)
  return [500+radius*Math.sqrt(Math.max(0,1-rise*rise))*Math.sin(a),y]
}

function pane(angle:number,left:number,right:number,top:number,bottom:number){
  const p=new Path2D()
  for(let i=0;i<=8;i++)p.lineTo(...reflection(angle,left+(right-left)*i/8,top))
  for(let i=1;i<=28;i++)p.lineTo(...reflection(angle,right,top+(bottom-top)*i/28))
  for(let i=1;i<=8;i++)p.lineTo(...reflection(angle,right+(left-right)*i/8,bottom))
  for(let i=1;i<=28;i++)p.lineTo(...reflection(angle,left,bottom+(top-bottom)*i/28))
  return p
}

export function catchlight(t:number):Point{
  const y=travel(t,[[4.63,181],[5.21,305],[6.31,492],[7.83,285],[8.51,243],[9.76,478],[10.7,511],[11.39,284]])
  return reflection(windowAngle(t),.102,y)
}

function panes(c:C,t:number){
  const angle=windowAngle(t)
  const arch=(left:number,right:number,top:number,bottom:number)=>pane(angle,left,right,top,bottom)
  // The faint dark return beside the skylight keeps the glass visible
  // over the white pages as well as over the copper wing ribs.
  paint(c,arch(.114,.215,163,582),tint(c,0,162,0,577,'#24374400','#2540562d','#1c354327','#2b415200'))
  c.globalCompositeOperation='screen'
  const daylight=tint(c,0,154,0,583,'#fffde400','#fffdf549','#d7ffff30','#b1ebff1e','#e1fff830','#ffc85b00')
  const edge=tint(c,0,155,0,585,'#fffff800','#fffee686','#dbffff39','#d3ffff17','#f6ffff69','#ffec8c00')
  for(const [top,bottom] of [[155,217],[224,395],[404,584]]){
    paint(c,arch(-.114,.108,top,bottom),daylight)
    paint(c,arch(.074,.109,top,bottom),edge)
    paint(c,arch(-.182,-.152,top,bottom),daylight)
  }
  // A second, more distant window on the opposite side. Its reflection
  // stays nearer the rim even as the nearer sash sweeps across the bug.
  const other=.682+.226*angle
  const cool=tint(c,0,173,0,579,'#ecf7ff00','#d1f2ff4d','#a3edff14','#dceaff0e','#ffe9b740','#ffecb800')
  for(const [top,bottom] of [[148,254],[264,440],[451,583]]){
    paint(c,pane(other,-.086,.123,top,bottom),cool)
    paint(c,pane(other,-.091,-.064,top,bottom),cool)
  }
  const [x,y]=catchlight(t)
  spot(c,x,y,8,66,'#f1ffff60','#b6edff15','#a1e6ff00')
  flare(c,x,y,15,'#f4ffff',.53*(pulse(t,5.26,.25)+pulse(t,7.91,.25)+pulse(t,9.76,.31)))
}

function sides(c:C,t:number,x:number,y:number){
  for(const side of [-1,1]){
    c.save();c.translate(500,0);c.scale(side,1)
    const lip='M42 136C119 157 164 227 164 308V564'
    paint(c,lip,null,4.4,tint(c,0,130,0,566,'#ffffff00','#e3fffcbf','#d9fff259','#fff7c364'))
    paint(c,'M67 151C116 176 156 225 156 313V558',null,2.25,
      tint(c,0,146,0,567,'#3c566100','#2a535ca5','#17374444','#b1e5df2e'))
    c.globalCompositeOperation='screen'
    const light=side===-1?'#fff6d1':'#c7eeff'
    const wash=tint(c,0,172,0,566,light+'00',light+'80',light+'27',light+'0c',light+'3c',light+'00')
    paint(c,'M80 172Q146 227 147 311L145 565Q130 550 130 384Q136 236 80 172Z',wash)
    // Internal reflections of the lantern travel along the two walls.
    const near=(x-500)*side
    alpha(c,.097+.78*ease(-53,83,near),()=>{
      const a=137+near*.095,b=y+7+side*13
      spot(c,a,b,29,74,'#ffec8c97','#ffbe5a30','#ffb14500')
      oval(c,a,b,2.9,16,'#fff6bba1',.035)
      oval(c,a+6,b+2,1.1,8.5,'#fff2bd72')
      flare(c,a,b,21,'#ffe598',.51+.21*Math.cos(11*t))
    })
    c.restore()
  }
  // The near lip catches the desk lamp in front of the paper carousel.
  const rim='M335 564C335 602 665 602 665 564'
  paint(c,rim,null,6,tint(c,336,0,664,0,'#cadcca7f','#4b737b76','#9dcdd576','#557b817c','#fff0b494'))
  paint(c,rim,null,2.3,tint(c,336,0,664,0,'#ffffeda1','#fffdcfed','#eeffff65','#ffeedaa4','#fff8c298'))
}

export function frontGlass(c:C,t:number,x:number,y:number){
  c.save()
  c.clip(new Path2D(outline))
  // A clear centre with much stronger reflection at grazing angles.
  c.fillStyle=tint(c,334,0,666,0,'#59777b63','#6ca3be1e','#accddc0e','#aee1ef0a','#b0d4e211','#a7d6de18','#45657656')
  c.fillRect(333,128,334,469)
  alpha(c,1-ease(10.95,11.36,t),()=>panes(c,t))
  sides(c,t,x,y)
  c.restore()
}
