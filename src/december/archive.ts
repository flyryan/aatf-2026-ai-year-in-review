import {type Set,type Art,type C,spot,tint,line,rand,text,rect,cover,edge,paint,oval,TAU,brass,ease,mix,pulse,sheet,focus,locate} from './stage.ts'
import {format,stride,windowLength,feed} from '../astra/roller.ts'
import {duration} from '../astra/cues.ts'
import type {ArchivePass} from '../astra/reel.ts'

// Integrate the speed of the sprockets. Eight perforations per frame.
// Brake to a halt on frame 8. Advance one sheet under the scanner, then
// pull through the remaining pages faster as the focus holds.
export function advance(t:number){
  const a=ease(0,.8,t-.8),brake=Math.max(0,Math.min(1,(t-.8)/.8))
  const early=Math.min(.8,t)*2.5+2*brake*(1-brake*brake+.5*brake**3)
  const turn=Math.min(1,Math.max(0,(t-3.2)/.8))
  const later=Math.max(0,t-4.48),run=Math.min(later,1.6)
  const rate=2.5*(1-a)+7.5*turn*(1-turn)+3.5*run
  const count=early+ease(0,1,turn)+1.75*run*run+5.6*(later-run)
  const blur=(1-ease(1.25,1.94,t))*.78+.27*pulse(t,2.07,.082)
  const scan=-.2+1.4*ease(2.15,3.2,t)
  return {travel:feed(duration)+count*stride,speed:rate*stride,blur,scan}
}

function plate(c:C,i:number){
  const k='#3f3228'
  // Additional engravings on the next leaves of the maritime section.
  if(i===1){
    for(let y=174;y<240;y+=4)for(let n=0;n<8;n++){
      const x=48*n+13*rand(n*y)
      line(c,[x,y],[x+21*rand(y*n)+13,y+1],1.4,k)
    }
    paint(c,'M35 147L82 163H324Q314 189 290 193H112Q84 189 35 147',k)
    for(const [x,top] of [[118,52],[195,11],[271,52]]){
      line(c,[x,top],[x,172],4,k)
      paint(c,'M'+x+' '+top+'q20 6 32 2q-17 14 -32 12',k)
      for(let j=top+24;j<151;j+=38){
        paint(c,'M'+(x-27)+' '+j+'h59l4 30q-31 -6 -68 1q-9 -15 5 -31','#ffefcd',2,k)
        for(let b=0;b<5;b++)line(c,[x+21-b*3,j+4],[x+19-b*3,j+22],1,k)
      }
    }
    line(c,[39,147],[194,11],1.5,k)
    line(c,[195,10],[318,160],1.5,k)
  }else if(i===2){
    for(let j=0;j<2;j++){
      const x=95+174*j
      oval(c,x,122,87,87,'transparent',0,4,k)
      for(let n=1;n<6;n++){
        oval(c,x,122,14*n,87,'transparent',0,1,k)
        oval(c,x,122,87,14*n,'transparent',0,1,k)
      }
      for(let n=0;n<23;n++){
        const a=rand(37*j+n)*TAU,l=rand(n+13)*76
        oval(c,x+l*Math.cos(a),122+l*Math.sin(a),7,4,k,a+.49)
      }
    }
  }else{
    for(let n=0;n<37;n++){
      const g=5+6*n
      line(c,[3,g],[358,g],1,'#6349339b')
    }
    paint(c,'M9 211L87 128L124 141L165 99L219 158L293 116L353 211Z',k)
    paint(c,'M2 216L124 151L207 175L249 163L356 211Z','#d9bb8f',3,k)
    paint(c,'M204 186L216 55H236L249 179Z','#fff3d4',3,k)
    rect(c,201,49,51,9,1,k)
    rect(c,211,27,31,22,0,'#ffedba',3,k)
    paint(c,'M205 26L226 8L248 26Z',k)
    for(let n=0;n<27;n++)line(c,[230,60+n*4.46],[235+.43*n,60+n*4.46],2,k)
  }
}

const titles=['The crossing','At first light','Under sail','The tide','Across the bay','At the pier','The lighthouse','Far from shore','Before dusk','The logbook','A new chart','Sounds at sea']
const body=('the morning. The first ship cleared the breakwater as the wind changed and a pale sun began to warm the wooden deck. '+
  'The pilot came on board with the mail. He brought a drawing from the coast and a small packet of charts for the captain. '+
  'The men at the rail caught sight of a whale. For a moment its broad back rose above the water like an island, then went down in a circle of foam. '+
  'Out in the bay a small boat put to sea. We saw the sails disappear under the western sky as the last light faded, and the wick in the lamp burned low until').split(' ')

function* page(c:C,w:number,h:number,a:Art,i:number):Generator<void>{
  // A deliberately undated photostat, with the historical engraving
  // already entering on the final frames of Astra.
  c.save()
  c.fillStyle='#231d1d';c.fillRect(0,0,w,h)
  const W=w*.954,H=h*.951
  c.translate((w-W)*.5,(h-H)*.5)
  rect(c,0,0,W,H,2,tint(c,0,0,W,H,'#d2b689','#ffefc9','#f3d598','#fff1c9'))
  const ink='#2a1b19'
  const head=Math.min(H*.173,W*.137)
  text(c,i===0?'The Gazette':['','The Coast','Navigation','Beacon Lights'][i],W*.5,head,head*1.01,ink,'900 Georgia','center',W*.88)
  line(c,[16,head*1.22],[W-16,head*1.22],6,ink)
  line(c,[16,head*1.22+9],[W-16,head*1.22+9],2,ink)
  yield
  const n=w>h?5:3,gutter=14,width=(W-gutter*(n+1))/n
  for(let j=0;j<n;j++){
    const x=gutter+j*(width+gutter)
    const top=head*1.22+23
    let y=top
    if(j>0)line(c,[x-gutter/2,y],[x-gutter/2,H-17],1.6,ink)
    const pic=n===3?(i%2):1+i%3
    if(j>=pic&&j<pic+2){
      const h0=(2*width+gutter)/1.51
      if(j===pic+1){
        c.fillStyle='#ebd7a8';c.fillRect(x-width-gutter,y,2*width+gutter,h0)
        c.save();c.globalCompositeOperation='multiply'
        if(i===0)c.drawImage(a.plate,x-width-gutter,y,2*width+gutter,h0)
        else{
          c.translate(x-width-gutter,y)
          c.scale((2*width+gutter)/360,h0/240)
          plate(c,i)
        }
        c.restore()
        rect(c,x-width-gutter,y,2*width+gutter,h0,0,null,2,ink)
        line(c,[x-width-gutter,y+h0+10],[x+width,y+h0+10],3,ink)
        yield
      }
      y+=h0+21
    }
    let row=0
    while(y<H-17){
      const heading=row%13===0
      const section=(j*4+Math.floor(row/13)+i)%titles.length
      if(heading)text(c,titles[section],x+width/2,y+14,16,ink,'bold Georgia','center',width-5)
      else{
        const start=(section*11+row%13+29*i)%body.length
        const words=body.slice(start).concat(body.slice(0,start))
        let len=0,str=''
        for(const part of words){
          str+=part+' ';len+=part.length+1
          if(len>width*.23)break
        }
        text(c,str,x,y+8,10,ink,'500 Georgia','left',width)
      }
      row++;y+=heading?23:11
      if(row%6===0)yield
    }
  }
  c.restore()
}
// Four pages of small type. In one go they stopped the picture on the cut from
// Astra's film, so the player has them set six lines at a time before it.
export function* printing(a:Art,tall:boolean):Generator<void,HTMLCanvasElement>{
  const w=tall?612:978,h=tall?996:595,c=sheet(2*w,2*h)
  for(let i=0;i<4;i++){
    c.save();c.translate(w*(i%2),h*Math.floor(i/2))
    yield* page(c,w,h,a,i);c.restore()
  }
  return c.canvas
}
export function scanning(t:number,image:HTMLCanvasElement):ArchivePass{
  return {...advance(t),image,aim(camera,ratio){
    if(t<=0)return
    const {tall,picture}=format(ratio)
    const view=focus(1080*ratio,1080)
    const u=ease(.0,1.98,t),inward=ease(1.66,3.19,t),out=ease(3.52,6.32,t)
    const v=(tall?.5*windowLength:picture)*(1+2.07+.182*ease(55.9,58.39,t+duration))
    const close=(tall?windowLength*.5:picture)*1080/(800*view.k)
    const fov=mix(v,close*(1.12-.2*inward+.39*out),u)
    const dist=mix(11.16,7.53,u)
    // Match the exact live camera at the splice. Finish nearly normal
    // to the film so the tiny columns come into focus together.
    const late=ease(55.9,58.39,t+duration)
    camera.position.set(mix(-3.76+1.77*late,.37+.52*out,u),mix(3.61+.37*late,.21+out,u),dist)
    camera.fov=360/Math.PI*Math.atan(fov/dist)
    camera.up.set(tall?-1:0,tall?0:1,0)
    camera.lookAt(mix(.36-.57*late,0,u),mix(-.21,0,u),mix(-.05,0,u))
    camera.rotateZ(mix(-.096-.064*late,-.02+.089*out,u))
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8]-=(2*view.x/(ratio*1080)-1)*u
    camera.projectionMatrix.elements[9]+=(2*view.y/1080-1)*u
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }}
}

// A real filmstrip also remains available in the 2D accessibility cut.
export function archiveStill(s:Set,atlas:HTMLCanvasElement){
  const {c,w,h,t,tall}=s
  cover(c,s.a.archive,w,h)
  c.save();locate(s)
  const width=tall?456:788,height=tall?708:452
  const y=-height*.5
  spot(c,0,84,711,495,'#080e1bda','#010c1400')
  if(tall)c.rotate(Math.PI*.5)
  const rim=(tall?width:height)*.5
  for(let sign of [-1,1]){
    const y=sign*(rim+37)
    rect(c,-2350,y-19,4700,38,0,brass(c,y-19,y+19),4,edge)
  }
  rect(c,-2350,-rim-26,4700,rim*2+52,0,'#0d1219')
  const step=(tall?height:width)+14
  const pos=advance(t).travel/4
  for(let i=-3;i<=3;i++){
    const x=step*(Math.floor(pos)+i-pos)
    c.save();c.translate(x,0)
    for(let side of [-1,1])for(let j=0;j<16;j++)rect(c,(j-7.79)*step/16,side*(rim+12)-5,24,11,2,'#cca771')
    if(tall)c.rotate(-Math.PI/2)
    const sw=atlas.width/2,sh=atlas.height/2
    c.drawImage(atlas,sw*(Math.abs(i)%2),0,sw,sh,-width*.5,y,width,height)
    c.restore()
  }
  c.restore()
}
