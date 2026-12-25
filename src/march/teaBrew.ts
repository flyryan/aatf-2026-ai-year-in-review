import {type C, type Point, TAU, ease, mix, keys, pulse, spot, tint, oval, paint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {emptied} from '../overture/kept.ts'

// Coordinates on the 1092 × 728 cup painting, relative to the waterline.
// The two arcs follow the liquid and the near lip of the glazed mug.
const water=new Path2D('M-167 -1 C-109 -37 107 -38 167 -1 C90 25 -90 25 -167 -1Z')
const packet=new Path2D('M-44 -4 L-43 -96 L-25 -120 Q-23 -123 -18 -123 L21 -124 L42 -99 L45 -3 Q22 0 0 -2 Z')
const leaves=new Path2D('M-43 -44 Q-30 -56 -14 -50 Q4 -42 27 -56 Q38 -58 43 -53 L45 -8 L-44 -9Z')
const outline='#593e32'
let paper:HTMLCanvasElement|undefined
emptied(()=>{paper=undefined})

// Cache the flecks and paper fibres once. They stay fixed to the sachet as
// it swings, even if playback is paused or moved backwards.
export function prepareBrew(){
  if(paper)return
  const surface=document.createElement('canvas')
  surface.width=300;surface.height=408
  const c=surface.getContext('2d',{willReadFrequently:true})!
  c.scale(3,3);c.translate(50,130)
  paint(c,packet,tint(c,-39,-94,45,-85,'#ccad83','#fbe7bd','#fff5d7','#fff8e4','#dbbf8c'),2.8,outline)
  c.save();c.clip(packet)
  paint(c,leaves,tint(c,0,-59,0,-5,'#c59c6480','#a2724dd0','#775038ed'))
  c.save();c.clip(leaves)
  const flecks=['#6941297f','#512e25ad','#b4814290','#f8e2b88f','#774731b0','#6d5a32b0']
  for(let i=0;i<324;i++){
    const f=i*11
    oval(c,91*rand(f)-45,-58+55*rand(f+1),.8+rand(f+2)*1.9,.46+rand(f+3)*.81,
      flecks[i%flecks.length],TAU*rand(f+4))
  }
  c.restore()
  paint(c,'M-41 -95 L-25 -120 L0 -102 L21 -124 L40 -98 L21 -101 L0 -94Z','#b786593c')
  paint(c,'M-22 -121 L0 -101 L19 -122 M-42 -99 Q0 -93 41 -99 M-35 -88 L-12 -62 L-35 -77 M30 -93 L39 -42 L23 -23 L33 -44Z','#ad835124',1.1,'#86624863')
  paint(c,'M-43 -95 L-37 -77 L-35 -13 L-43 -3 M38 -96 L35 -41 L44 -5 L43 -96','#b581525b')
  paint(c,'M-38 -95 Q3 -91 38 -96 M-39 -6 Q0 -4 41 -7 M-34 -79 L-36 -9 M34 -87 L35 -28',null,1.5,'#fff9dfca')
  paint(c,'M-42 -8 Q7 -6 43 -9 M-22 -113 L28 -114',null,.9,'#7e5637a6')
  for(let i=0;i<60;i++){
    c.fillStyle=i%2?'#fff5ca29':'#8c623512'
    c.fillRect(i*1.5-45,-118,.43,119)
    c.fillRect(-44,i*2-121,86,.52)
  }
  c.restore()
  paint(c,'M-8 -115 L-7 -118 L6 -118 L8 -115',null,2.7,'#725035')
  paint(c,'M-7 -117 L6 -118',null,1.4,'#fffae8')
  paper=c.canvas
}

function vapour(c:C,t:number){
  // Move the bends up each plume and let them widen and drift into light.
  c.save()
  const opacity=c.globalAlpha
  for(let i=0;i<3;i++){
    const h=240+i*43+21*Math.sin(t*1.82+i*2.48)
    const phase=i*3.82+t*(3.14-.13*i)
    const points:Point[]=[]
    const widths:number[]=[]
    for(let j=0;j<=24;j++){
      const u=j/24
      const swing=(4+27*u)*Math.sin(phase-u*8.4)+11*u*Math.cos(phase*.56-u*12.7)
      const drift=39*u*u*Math.cos(phase*.33)
      points.push([(i-1)*58+swing+drift,-7-u*h])
      widths.push((3+u*17)*(1+.42*Math.sin(u*9-phase+1)))
    }
    for(const k of [2.1,1.25,.71]){
      const path=new Path2D()
      for(const sign of [1,-1]){
        let j=sign===1?0:24
        let x=points[j][0]-sign*k*widths[j]
        path.lineTo(x,points[j][1])
        for(let i=0;i<24;i++){
          const next=points[j+sign][0]-sign*k*widths[j+sign]
          path.quadraticCurveTo(x,points[j][1],(x+next)*.5,(points[j][1]+points[j+sign][1])*.5)
          x=next;j+=sign
        }
        path.lineTo(x,points[j][1])
      }
      path.closePath()
      c.globalAlpha=opacity*(i===1?.76:.6)*(k>2?.21:k>1?.44:.85)
      paint(c,path,tint(c,0,1,0,-h,'#fffcebaa','#fff5de78','#fff6e83e','#fffefa00'))
    }
  }
  c.restore()
}

function surface(c:C,age:number){
  const infusion=ease(.03,1.2,age)
  c.save();c.clip(water)
  // Start with clear hot water. The amber in the painting returns as the
  // loose eddies unfurl from the wet paper.
  if(infusion<1){
    c.save();c.globalAlpha*=1-infusion
    c.fillStyle=tint(c,-108,-26,-102,16,'#9c7650','#bf996d','#efd2a1','#f6dfb7')
    c.fillRect(-180,-31,360,54)
    paint(c,'M-185 6 Q-114 -40 75 -19 Q-21 -20 -107 17Z','#87624684')
    paint(c,'M48 -25 L83 -21 L68 -6 L31 -12Z M91 -20 L122 -17 L102 -3 L75 -7Z','#fff9dba6')
    paint(c,'M-161 1 Q-129 -20 -38 -23',null,2.3,'#fff0cf68')
    if(age>0){
      c.save();c.scale(1,.17)
      for(let i=0;i<7;i++){
        const a=i*TAU/7+age*(.94+rand(i)),r=age*(46+rand(i*4)*64)
        spot(c,r*Math.cos(a),r*Math.sin(a),age*96,age*75,'#8d381190','#ad4f1e77','#d7792000')
      }
      c.restore()
    }
    c.restore()
  }
  if(age<.32&&age>-.52){
    c.save();c.globalAlpha*=pulse(age,.017,.164)
    spot(c,-17,4,108,21,'#78431db0','#7a351000')
    c.restore()
  }
  c.restore()
}

function ripples(c:C,age:number){
  if(age<0||age>2.55)return
  c.save();c.clip(water)
  c.scale(1,.182)
  for(const [start,rate,force] of [[0,236,1],[.113,207,.87],[.252,194,.56],[.59,177,.49],[.95,152,.46],[1.13,143,.28],[1.34,135,.19]]){
    const f=age-start
    if(f<=0||f>1.25)continue
    const r=13+(1-Math.exp(-f*.88))*rate*1.5
    c.save();c.globalAlpha*=force*(1-ease(.18,1.19,f))
    const x=start<.1?-64:start<.5?-13:-37
    oval(c,x,-4,r,r,'#94402110',0,9,'#6e3617ae')
    const arc=new Path2D()
    arc.arc(x,-4,r+4,.08,2.57)
    arc.moveTo(x-r-3,-4);arc.arc(x,-4,r+3,Math.PI,Math.PI*1.92)
    paint(c,arc,null,5.7,'#fff5cbf0')
    c.restore()
  }
  c.restore()
  if(age<.4){
    for(const [x,v,h] of [[-44,-45,39],[25,84,34],[53,63,17],[-63,-154,14]]){
      const u=age/(h*.005+.17)
      if(u<=0||u>=1)continue
      const y=-h*4*u*(1-u)
      oval(c,x+u*v,y,3.2,4.55,'#f5cc85',Math.sign(v)*.45,1.1,'#875928')
      oval(c,x+u*v+.74,y-1.5,1.6,1.9,'#fffbd6')
    }
  }
}

function tag(k:number){
  const d=Math.max(0,k)
  const tilt=.014+.38*Math.sin(13*d+.2)*Math.exp(-4.3*d)
  const x=-132+17*Math.cos(12*d+.2)*Math.exp(-4.1*d)
  const y=143+14*Math.sin(16*d)*Math.exp(-5*d)
  return {x,y,tilt}
}

function ticket(c:C,x:number,y:number,tilt:number){
  const shape='M-35 12 L-19 -6 L19 -6 L35 12 L35 74 L-35 74Z'
  c.save();c.translate(x,y);c.rotate(tilt)
  if(y>12){
    c.save();c.translate(-4,5)
    paint(c,shape,'#4e131274',4,'#52141346')
    c.restore()
  }
  paint(c,shape,tint(c,-30,2,33,66,'#fff0ad','#ffc65b','#e4963b'),2.7,'#6f3525')
  paint(c,'M-29 15 L-17 0 L17 0 L29 15 L29 68 L-29 68Z',null,1.5,'#ffecb1')
  paint(c,'M-11 52 Q-31 25 16 15 Q26 49 -11 52Z','#246258',1.5,'#254635')
  paint(c,'M-15 56 Q-10 41 10 24 M-9 45 L6 40 M-3 37 L-5 28',null,2.5,'#efe09c')
  oval(c,0,6,5.2,4.3,'#87452a',0,1.9,'#fff1bd')
  c.restore()
}

function thread(c:C,path:Path2D){
  paint(c,path,null,6.7,'#5d3829')
  paint(c,path,null,3.68,'#fff3c9')
}

function dip(c:C,age:number,view:number){
  if(age< -1.12)return
  if(!paper)prepareBrew()
  // The leading corner meets the surface at age zero. The packet sinks,
  // lifts a little and settles, losing angular momentum in the water.
  const angle=keys(age,[[-1.12,-.45],[-.66,.39],[-.33,.14],[-.034,-.13],[.46,.066],[1,-.057],[2,0]])
  const x=keys(age,[[-1.12,432],[-.78,194],[-.36,-83],[.21,6],[.73,-38],[1.34,-56],[2.23,-47]])
  const k=1.22
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const edge=Math.max(45*sin-3*cos,-44*sin-4*cos,-2*cos)
  const dive=302*(ease(-.34,.24,age)-ease(-.34,.24,0))
  const y=k*(dive-edge-42*pulse(age,.57,.174)*ease(0,.22,age)
    +24*ease(.66,.98,age)-6*pulse(age,1.28,.17))
    -(view+64)*(Math.min(0,age+.34)/.478)**2
  const at=[x+k*117*sin,y-k*117*cos]
  if(age<1.12){
    const draw=()=>{
      c.translate(x,y);c.rotate(angle);c.scale(k,k)
      c.imageSmoothingQuality='medium'
      c.drawImage(paper!,-50,-130,100,136)
    }
    if(y>0){
      c.save();c.clip(water);c.globalAlpha*=.46*(1-ease(.76,1.1,age));draw();c.restore()
    }
    c.save();c.beginPath();c.rect(-900,-4000,1800,4000);c.clip()
    draw()
    c.restore()
  }
  ripples(c,age)
  // The tag drops from the hand above frame and swings over the near rim.
  // Its two lengths of thread meet at a single fixed point on the lip.
  const freed=age-1.37
  const folded=ease(1.12,1.32,age)
  const end=tag(freed)
  const tilt=end.tilt+.32*ease(0,.28,-freed)
  const anchorX=mix(at[0],-44,ease(.82,1.12,age))
  const anchorY=Math.min(0,at[1])
  const held=anchorX+Math.min(700,Math.max(0,view+100+anchorY))*sin*.72
  const toss=end.x+97*Math.min(0,freed)
  const tipX=mix(held,toss,ease(.38,.92,age))
  const tipY=mix(-view-122,end.y,Math.min(1,Math.max(0,1+freed/.49))**2)
  const tieX=tipX-6*Math.sin(tilt),tieY=tipY+6*Math.cos(tilt)
  const hingeX=mix(mix(anchorX,tieX,.38),-124,folded)
  const hingeY=mix(mix(anchorY,tieY,.38),13,folded)
  const rope=new Path2D()
  rope.moveTo(anchorX,anchorY)
  rope.quadraticCurveTo((anchorX+hingeX)/2,(anchorY+hingeY)/2-13*folded,hingeX,hingeY)
  rope.bezierCurveTo(mix(hingeX,tieX,.22)-15*folded,mix(hingeY,tieY,.22),
    mix(hingeX,tieX,.62+.32*folded),mix(hingeY,tieY,.62),tieX,tieY)
  thread(c,rope)
  if(tipY> -view-105){
    ticket(c,tipX,tipY,tilt)
    c.save();c.translate(tipX,tipY);c.rotate(tilt)
    paint(c,'M0 -5 V6',null,3.3,'#fff4d3')
    c.restore()
  }
}

export function brew(c:C,cup:CanvasImageSource,x:number,y:number,width:number,t:number,age:number,view=600){
  c.save();c.translate(x,y);c.scale(width/456,width/456)
  spot(c,5,358,419,128,'#401611dc','#481719a8','#4b201300')
  spot(c,116,367,343,107,'#441612af','#42191700')
  spot(c,6,399,255,48,'#38170cd8','#32100b00')
  c.drawImage(cup,-534,-206,1092,728)
  surface(c,age)
  dip(c,age,view)
  vapour(c,t)
  c.restore()
}
