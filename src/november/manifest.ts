import land from '../june/land.json' with {type:'json'}
import {type C,type Point,ease,mix,oval,paint,pulse,sheet,spot,tint,type as text,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {focus} from './finale/stage.ts'
import {chip,dissolve,line,metal,motes,outline,pen,rand,rule,screw,shine,track} from './crossing/stage.ts'
import type {Shot} from './art.ts'
import {whole} from '../stage/whole.ts'
import {emptied} from '../overture/kept.ts'

// Use the coastline from the June globe. Ink belongs to the paper, so
// even at the page turn the equator and the strait meet at the fold.
export const onChart=(lon:number,lat:number):Point=>[180+10.2*(lon-107),14-10.65*(lat-16)]
const singapore=onChart(103.82,1.31)
const query=onChart(113.5,28.4)
const leaf=196,edge=392,top=-260,height=520
const umber='#634122',lacquer='#ab3320'
let chart:HTMLCanvasElement|undefined
emptied(()=>{chart=undefined})

function rose(c:C,x:number,y:number,r:number){
  c.save()
  c.translate(x,y)
  c.scale(r/40,r/40)
  for(const d of [21,27,29])oval(c,0,0,d,d,'#0000',0,d===27?2:.8,umber)
  for(let i=0;i<8;i++){
    c.save();c.rotate(i*Math.PI/4)
    const a=i%2?26:40
    pen(c,[[-6,0],[0,-a],[0,0]],umber,.9,umber)
    pen(c,[[0,0],[0,-a],[6,0]],'#ffe094',.9,umber)
    c.restore()
  }
  oval(c,0,0,4.1,4.1,'#ffdda1',0,1.5,umber)
  c.restore()
}

function paper(c:C,x:number,y:number,w:number,h:number){
  rule(c,x,y,w,h,1,tint(c,x,y,x+w*.7,y+h,'#c18b57','#ffe8b0','#fff1c2','#ebbd78'),2.4,umber)
  rule(c,x+8,y+8,w-16,h-16,2,null,1.2,umber)
  rule(c,x+12,y+12,w-24,h-24,2,null,1,'#a17639')
}

function print(){
  const c=sheet(edge*3,height*3)
  c.scale(3,3);c.translate(0,-top)
  paper(c,0,top,edge,height)
  c.save()
  c.clip(rule(c,14,top+14,edge-28,height-28,0,tint(c,0,-240,385,240,'#54878a','#86b8af','#669a9e'),1.5,umber))
  const coast=new Path2D()
  for(const ring of land){
    if(!ring.some((x,i)=>i%2===0&&x>8750&&x<12900&&ring[i+1]>-1000&&ring[i+1]<4300))continue
    for(let i=0;i<ring.length;i+=2){
      const p=onChart(ring[i]/100,ring[i+1]/100)
      if(i===0)coast.moveTo(...p);else coast.lineTo(...p)
    }
    coast.closePath()
  }
  c.lineJoin='round'
  for(const [weight,ink] of [[13,'#e4eac480'],[7,'#fcf0b87d'],[3,'#fef9c4']] as const)paint(c,coast,null,weight,ink)
  paint(c,coast,tint(c,72,-240,290,245,'#e5b36d','#feebaf','#e4ae64','#f8e0a8'),1.8,'#916232')
  for(let i=-2;i<12;i++){
    const [x,y]=onChart(90+5*i,-5+5*i)
    line(c,[x,-260],[x,260],.84,'#643f1853')
    line(c,[0,y],[edge,y],.84,'#62371952')
  }
  for(let i=1;i<1600;i++){
    const x=rand(3*i)*edge,y=rand(i*11)*height+top
    line(c,[x,y],[x+.6+rand(i)*2,y-.33],.56,i%2?'#5e392227':'#fff5b864')
  }
  text(c,'China',172,-178,46,'#593322','900 Gotham','center')
  line(c,[singapore[0],singapore[1]],[161,203],3,umber)
  rule(c,43,192,277,47,3,'#ffedbb',2.4,umber)
  text(c,'Singapore',181.5,228,35,'#43211b','700 Gotham','center')
  oval(c,...singapore,11,11,'#ffeabe',0,3,lacquer)
  oval(c,...singapore,5,5,lacquer)
  c.restore()
  return c.canvas
}

// The folded half opens about the spine, its free edge lifting toward
// the lens before it settles into contact with the other page.
export function fold(t:number){
  const turn=Math.PI*(1-ease(2.52,3.65,t))
  const lift=Math.sin(turn)
  const scale=1/(1-lift*.136)
  return {lift,scale,x:leaf+leaf*Math.cos(turn)*scale}
}
function map(c:C,t:number){
  const page=chart??=print()
  const {lift,scale,x}=fold(t)
  const dx=x-leaf
  c.drawImage(page,0,0,leaf*3,height*3,0,top,leaf+.22,height)
  if(lift>0){
    const cast=x+lift*53
    const path=new Path2D()
    path.moveTo(leaf,top)
    path.lineTo(cast,scale*top+lift*52)
    path.lineTo(cast,-scale*top+lift*52)
    path.lineTo(leaf,-top)
    c.save()
    c.shadowColor='#3713087a';c.shadowBlur=lift*12
    paint(c,path,'#4819086e')
    c.restore()
    whole(c)
  }
  if(dx<-.2){
    c.save()
    c.translate(leaf,0);c.scale(-dx/leaf,scale)
    paper(c,-leaf,top,leaf,height)
    rose(c,-98,-6,69)
    c.restore()
  }else if(dx>.2){
    if(lift<.001)c.drawImage(page,leaf*3,0,leaf*3,height*3,leaf,top,leaf,height)
    else{
      // A turn of a flat leaf is a projective transform. Draw ribbons
      // of the chart so only the raised edge grows toward the camera.
      for(let i=0;i<leaf;i+=2){
        const u=1/(1-lift*.136*i/leaf),v=1/(1-lift*.136*(i+2)/leaf)
        const at=i*u,wide=(i+2)*v-at
        c.drawImage(page,(leaf+i)*3,0,6,height*3,leaf+dx*at/leaf/scale,top*u,dx*wide/leaf/scale+.8,height*u)
      }
    }
  }
  rule(c,leaf-15,top,30,height,0,tint(c,leaf-15,0,leaf+15,0,'#68381b00','#89511812','#572f2040','#fffac436','#f0d59d00'))
}

export const trace=(t:number)=>ease(3.97,4.61,t)
export function route(u:number):Point{
  const a=1-u
  return [singapore[0]*a*a+655*a*u+query[0]*u*u,singapore[1]*a*a+115*a*u+(query[1]+41)*u*u]
}
function suspicion(c:C,t:number){
  const done=trace(t)
  if(done===0)return
  // No flight or delivery. The trace ends in a question, deliberately
  // short of the marker, because the shipment was under investigation.
  for(let i=0;i<10;i++){
    const a=(i+.56)/10,b=Math.min(done,a+.054)
    if(a>=b)break
    line(c,route(a),route(b),10,'#fff5bdb0')
    line(c,route(a),route(b),6.4,lacquer)
  }
  dissolve(c,ease(4.39,4.55,t),()=>{
    c.translate(...query)
    const z=.8+.2*ease(4.39,4.62,t)+.06*pulse(t,4.56,.105)
    c.scale(z,z)
    oval(c,2,7,41,40,'#4723085f')
    oval(c,0,0,41,41,'#ffeac3',0,3.4,lacquer)
    text(c,'?',0,26,70,lacquer,'900 Gotham','center')
  })
}

function tray(c:C,im:HTMLImageElement,t:number){
  c.save()
  c.translate(-214,0)
  rule(c,-171,-244,342,488,12,tint(c,-130,-216,60,274,'#28524c','#142a29','#263d37','#103334'),4,umber)
  rule(c,-161,-234,322,468,8,null,2.5,'#d4ae67')
  for(const x of [-145,145])for(const y of [-218,218])screw(c,x,y,6.2)
  text(c,'Megaspeed',0,-163,42,'#ffe2a0','900 Gotham','center',294)
  line(c,[-130,-145],[130,-145],1.35,'#d3a267')
  spot(c,13,22,193,190,'#060f16fa','#141417aa','#14141700')
  c.translate(0,3)
  chip(c,im,311,0)
  const on=windowed(t,.72,1.58,1.68,2.32)
  dissolve(c,on,()=>{
    c.save()
    c.clip(rule(c,-120,-120,240,240,5,null))
    c.globalCompositeOperation='screen'
    const x=mix(-210,205,ease(.68,2.43,t))
    rule(c,-123,-125,246,250,0,tint(c,x-80,0,x+48,51,'#ffe6ae00','#fffac445','#fffaf462','#fff2ae14','#ffe19800'))
    c.restore()
    shine(c,35,-38,67,pulse(t,1.6,.169),-.2)
  })
  line(c,[-130,154],[130,154],1.35,'#d3a267')
  text(c,'NVIDIA chip',0,201,32,'#fff2cd','700 Gotham','center')
  c.restore()
}

function binder(c:C,t:number,im:HTMLImageElement){
  const leather=tint(c,-276,-168,83,390,'#301720','#944324','#481d16','#672d17')
  c.shadowColor='#1b0b0ac4';c.shadowOffsetY=18;c.shadowBlur=31
  const board=rule(c,-427,-302,854,617,23,'#341614')
  whole(c)
  paint(c,board,null,4,outline)
  c.shadowColor='#0000';c.shadowOffsetY=0;c.shadowBlur=0
  whole(c)
  rule(c,-427,-306,854,610,19,leather,3)
  rule(c,-416,-295,832,588,14,null,2.8,'#cb8844')
  for(const x of [-1,1]){
    c.save();c.scale(x,1)
    for(let j=4;j>0;j--)rule(c,6+2*j,-281+j*3,388,557,6,j%2?'#9d5d32':'#d99d4b',1.6,'#60311d')
    rule(c,-14,-281,419,558,5,tint(c,0,0,404,120,'#b47745','#ecbf80','#ffefbf','#ffe2a1','#f6d398'),2.6,umber)
    for(const y of [-1,1]){
      c.save()
      c.scale(1,y)
      pen(c,[[344,305],[425,224],[425,291],[413,305]],tint(c,351,251,400,304,...metal),3)
      screw(c,404,284,7)
      c.restore()
    }
    c.restore()
  }
  tray(c,im,t)
  map(c,t)
  rule(c,-35,-280,27,556,0,tint(c,-35,0,-8,0,'#491c1000','#46160585','#391711cc','#b2714055','#bf804100'))
  for(const y of [-213,-164,-24,24,164,213]){
    for(const x of [-49,6])oval(c,x,y,9.1,10,'#341d16',0,1.2,'#e6b769')
    rule(c,-52,y-4,61,14,6,'#5d260cc4')
    rule(c,-52,y-7,61,13,6,tint(c,-52,0,9,0,...metal),1.6,umber)
    line(c,[-48,y-3],[6,y-3],1.6,'#fff1d490')
  }
  suspicion(c,t)
  shine(c,392,-283,74,pulse(t,3.04,.2),-.36)
}

export function survey(t:number){
  return {
    x:track(t,[[-.35,-238,22],[1.58,-169,47],[3.22,-19,68],[4.14,5,19],[6.42,49,24]]),
    y:track(t,[[-.35,32,-18],[1.58,-6,-5],[3.22,-8],[6.42,8,6]]),
    zoom:track(t,[[-.35,1.73,-.103],[1.58,1.37,-.33],[3.22,.925],[4.14,.939,.023],[6.42,1.049,.078]]),
    angle:track(t,[[-.35,.11,-.042],[3.22,-.047,-.008],[6.42,-.058]])
  }
}
export const manifest:Shot=(c,w,h,t,a)=>{
  const {x,y,k}=focus(w,h)
  const p=survey(t),z=k*p.zoom
  c.save()
  c.translate(x,y)
  c.scale(z,z)
  c.rotate(p.angle)
  c.translate(-p.x,-p.y)
  // Keep the blotter and its cast shadow fixed to the grain on the table.
  const span=Math.hypot(w,h)/k+420
  const board=source(a.oak)
  c.save()
  c.rotate(-1.468)
  c.drawImage(board,-span,-span,2*span,2*span)
  rule(c,-span,-span,2*span,2*span,0,tint(c,-600,0,600,0,'#1509156e','#42201545','#36141192'))
  c.restore()
  spot(c,-199,-53,930,631,'#ffe39971','#ffbe651f','#df8e0300')
  binder(c,t,a.chip)
  c.restore()
  motes(c,w,h,t,[x,y],k*1024)
}
export function releaseMap(){chart=undefined}
