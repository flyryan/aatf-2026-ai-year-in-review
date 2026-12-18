import {type C,ease,mix,spot,paint,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {project,strip,span} from './folding.ts'
import {fold} from './timing.ts'

// The two stitched hems travel with the fabric, including when the top
// half is turned over. Sample the bend and the seams more closely.
const columns=32
const seams=[0,2,4,12,14,17.5,20,22,24,27,32]
const rows=[...seams,...Array.from({length:49},(_,i)=>36+4*i),...seams.map(x=>span-x).reverse()]
const colors=['#ac271e','#541516','#a0261a','#df5940','#ffd69c','#c03b2a','#ffe4b0','#ce4230','#9c2920','#a7281f']
function band(s:number){
  const v=Math.min(s,span-s)
  if(v<2)return 0
  if(v<4)return 1
  if(v<12)return 2
  if(v<14)return 3
  if(v<17.5)return 4
  if(v<20)return 5
  if(v<22)return 6
  if(v<24)return 7
  if(v<27)return 8
  return 9
}
const fabric=colors.map(c=>parseInt(c.slice(1),16))
function shade(tone:number,v:number){
  const a=fabric[tone],light=Math.max(0,v-1)
  return 'rgb('+Math.min(255,(a>>16)*v+light*24)+','+Math.min(255,((a>>8)&255)*v+light*42)+','+Math.min(255,(a&255)*v+light*43)+')'
}

export function towel(c:C,t:number){
  const strips=Array.from({length:columns+1},(_,i)=>strip(t,2*i/columns-1))
  const mesh=rows.map(s=>strips.map(at=>at(s)))
  const surface=mesh.map(line=>line.map(project))
  const curl=ease(fold.lift,fold.land,t),hang=Math.sin(Math.PI*curl)
  const near=project(strips[columns/2](0))
  const limit=Math.min(...surface.map(line=>line[columns/2].y))
  const edge=Math.max(-62,Math.min(0,limit+hang*135))
  c.save()
  // Contact with the table stays dark. A second, diffuse shadow follows
  // the rising flap and fades as the two layers meet.
  c.rotate(.096)
  spot(c,-15,edge*.5+near.y*.5+3,212,62-edge*.46,'#280c02ef','#340f0399','#38140a00')
  spot(c,-6,edge+9,181,36+hang*29,'#4d150553','#45130500')
  c.restore()
  c.save()
  const under=new Path2D()
  for(const point of surface[0])under.lineTo(point.x-1,point.y+4)
  for(const at of strips.slice().reverse()){
    const ground=project(at(span*(1-.5*ease(fold.lift,fold.lift+1.4,t))))
    under.lineTo(ground.x-1,edge+.087*ground.x)
  }
  under.closePath()
  c.shadowColor='#270b07a3';c.shadowBlur=5
  paint(c,under,'#4b2618b8')
  c.restore()
  c.lineJoin='round'
  // Traverse from the stationary hem towards the grippers. A lifted fold
  // then covers precisely the part of the lower layer it lies on.
  for(let j=1;j<surface.length;j++){
    const prev=surface[j-1],row=surface[j],tone=band((rows[j-1]+rows[j])*.5)
    const mid=row[columns/2]
    const g=c.createLinearGradient(row[0].x,row[0].y,row[columns].x,row[columns].y)
    const ribbon=new Path2D()
    for(let i=0;i<=columns;i++){
      const [x,y,z]=mesh[j][i]
      const [,py,pz]=mesh[j-1][i]
      const s=(z-pz)/Math.max(1,Math.hypot(y-py,z-pz))
      const across=(mesh[j][Math.min(i+1,columns)][2]-mesh[j][Math.max(0,i-1)][2])*.061
      // The ridges radiate down and inward from the two pinches. Tie
      // the highlights to the surface so that they follow the same folds.
      const depth=1-rows[j]/span
      const u=i/columns*2-1
      const ridge=1-Math.abs(u)-depth*.65
      const sideLight=Math.exp(-(((ridge-.06)/.126)**2))-.91*Math.exp(-(((ridge-.185)/.14)**2))
      const folds=hang*sideLight*ease(.59,0,depth)*.39
      const gloss=across*(.39+.17*hang)+folds
      const inside=.34*hang*ease(1,32,rows[j])*ease(146,94,rows[j])*ease(0,80,mid.y-limit)
      const light=1.06-.15*s+.067*Math.cos(.032*y)+.145*Math.cos(.014*x)+gloss-inside
      g.addColorStop(i/columns,shade(tone,Math.max(.52,light+(i===0||i===columns?-.27:0))))
      ribbon.lineTo(prev[i].x,prev[i].y)
    }
    for(let i=columns;i>=0;i--)ribbon.lineTo(row[i].x,row[i].y)
    ribbon.closePath()
    // Tiny overlaps prevent antialiasing cracks on retina and phone canvases.
    paint(c,ribbon,g,.96,g)
    for(const i of [0,columns]){
      const rim=new Path2D()
      rim.moveTo(prev[i].x,prev[i].y);rim.lineTo(row[i].x,row[i].y)
      paint(c,rim,null,1.55,'#42151a')
    }
    if(j===1||j===surface.length-1){
      // Softly rounded cross section of the terry border.
      const border=j===1?prev:row
      const edgePath=new Path2D()
      for(const v of border)edgePath.lineTo(v.x,v.y)
      c.save();c.translate(0,1.85)
      paint(c,edgePath,null,3.8,'#481719')
      c.translate(0,-1.25)
      paint(c,edgePath,null,2.38,tint(c,border[0].x,0,border[columns].x,0,'#7b231d','#b03927','#6b201a'))
      c.translate(0,-1.19)
      paint(c,edgePath,null,1.03,'#fda079b3')
      c.restore()
    }
    nap(c,j,prev,row)
  }
}

// Short warm and dark threads anchored in the same parameter space as
// the hem, so they do not crawl across the picture when it folds.
type Screen=ReturnType<typeof project>
function nap(c:C,j:number,a:Screen[],b:Screen[]){
  for(let which=0;which<2;which++){
    c.beginPath()
    for(let i=0;i<columns;i++){
      const seed=j*89+i*2+which
      const u=rand(seed),v=rand(seed+2.1)
      const x=mix(mix(a[i].x,b[i].x,u),mix(a[i+1].x,b[i+1].x,u),v)
      const y=mix(mix(a[i].y,b[i].y,u),mix(a[i+1].y,b[i+1].y,u),v)
      c.moveTo(x,y);c.lineTo(x+.89+.83*u,y-.31+.54*v)
    }
    c.strokeStyle=which?'#ffdec524':'#310d0d33';c.lineWidth=.71;c.stroke()
  }
}
