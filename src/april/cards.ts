import {type C,ease,paint,oval,tint,type,pulse,spot} from '../overture/paint.ts'

const contour='#4e2b1b',ink='#252028',scarlet='#af2b20',jade='#106454'
const page='M-218 5Q-217 -1 -207 0L209 2Q216 2 217 10L218 247Q51 253 -213 250Q-219 248 -219 240Z'

// `lean` is the cosine of the front leaf's angle. Its holes rise with it.
function binding(c:C,x:number,lean=1){
  c.save();c.translate(x,0)
  oval(c,1,14*lean,7,5.96*lean,'#6f5134',0,1.41,'#271812')
  oval(c,.63,14*lean,4.2,3.2*lean,'#1e0f09')
  const path=`M-6 -4C-19 -25 -6 -39 4 -28C13 -16 7 ${lean} 1 ${14*lean}`
  paint(c,path,null,9.51,'#492616')
  paint(c,path,null,6.36,tint(c,-13,-10,9,1,'#ad793c','#ffdc82','#9b6829','#fee18d','#915324'))
  paint(c,'M-5 -31Q1 -33 5 -25 M7 -17Q8 -8 4 1',null,1.52,'#ffecad')
  c.restore()
}

const stops=[[7.13],[7.55,7.87,8.19]]

// A flap has the old digit on one side and the next one on its back.
// Derive both halves from the playhead so a seek can land mid-turn.
export function scoreAt(row:number,t:number){
  const beats=stops[row]
  const previous=beats.filter(at=>at<=t+1e-8).length
  const at=beats[previous]
  if(at===undefined||t<=at-.184)return {previous,next:previous,turn:0}
  return {previous,next:previous+1,turn:ease(at-.184,at,t)}
}

function hingedNumber(c:C,row:number,t:number){
  const {previous,next,turn}=scoreAt(row,t)
  c.save();c.translate(142,0)
  paint(c,'M-40 -26Q-40 -31 -33 -31H34Q40 -31 40 -25V25Q40 30 34 30H-33Q-40 30 -40 25Z','#af7d52',1.2,'#765036')
  const panel=(number:number,upper:boolean,shade=0)=>{
    c.save()
    const panel=new Path2D()
    panel.rect(-37,upper?-29:0,74,29)
    c.clip(panel)
    c.fillStyle=tint(c,0,-29,0,29,'#ddbc84','#ffefc9','#fff6df','#faddad')
    c.fillRect(-37,-29,74,58)
    if(number)type(c,String(number),0,18,48,jade,'900 Gotham','center')
    if(shade>0){
      c.globalAlpha*=shade
      c.fillStyle='#7b451e';c.fillRect(-37,-29,74,58)
    }
    c.restore()
  }
  panel(next,true)
  panel(previous,false)
  if(turn){
    const z=Math.cos(Math.PI*turn)
    if(Math.abs(z)>.014){
      c.save()
      c.scale(1,Math.abs(z))
      panel(z>0?previous:next,z>0,.32*(1-Math.abs(z)))
      c.restore()
    }
  }
  paint(c,'M-38 0H38',null,1.24,'#6d402971')
  for(const i of [-37,37])oval(c,i,0,2.4,4.1,'#ffc458',0,1.57,contour)
  c.restore()
}

function printed(c:C,t:number,stock:HTMLImageElement,old:boolean){
  c.save()
  const outline=paint(c,page,'#fff2d4',1.93,contour)
  c.clip(outline)
  c.drawImage(stock,-219,-2,438,254)
  c.fillStyle=tint(c,-2,-2,11,259,'#ab6f375d','#f4cc8828','#ffe6b400','#fdecbd25','#dea8655a')
  c.fillRect(-219,-2,438,255)
  for(let i=0;i<8;i++)oval(c,-175+50*i,15,7,6,'#633d27')
  const title=old?'Ace’s wins   ·   April 2025':'Pros Ace beat'
  type(c,title,-178,64,32,ink,'700 Gotham','left',365)
  paint(c,'M-178 79H182',null,1.55,'#8f6c4c')
  paint(c,'M-177 156H182',null,1,'#87623c77')
  for(let i=0;i<2;i++){
    const y=119+i*73
    type(c,old?['Elite','Pros'][i]:['December 2025','March 2026'][i],-177,y+11,30.5,ink,'600 Work','left',251)
    if(old)type(c,i?'0 of 2':'3 of 5',172,y+12,34,i?scarlet:ink,'700 Gotham','right')
    else{
      c.save();c.translate(0,y);hingedNumber(c,i,t);c.restore()
    }
  }
  paint(c,'M-219 217Q-206 232 -181 249Q-199 232 -219 217Z','#ab75497e')
  paint(c,'M-218 217L-182 249L-211 250Q-219 249 -218 217Z','#edca8f',1.06,'#a26c41')
  paint(c,'M179 237L217 219L216 247H182Z','#7134180e')
  c.restore()
}

export function scorecard(c:C,stock:HTMLImageElement,t:number){
  const turn=ease(6.24,6.477,t),rot=turn*Math.PI
  c.save()
  c.translate(697,203+1.8*pulse(t,6.488,.04)+1.17*pulse(t,7.14,.04)+pulse(t,7.56,.04))
  c.rotate(-.106);c.scale(.949,.949)
  c.transform(1,0,.038,1,0,0)
  spot(c,-49,251,367,92,'#1d0f08ea','#220f0aa1','#2d100800')
  paint(c,'M-217 -8L-289 217L-254 278L229 281L228 -7Z','#67402b',2.39,'#351a13')
  paint(c,'M-222 22L-274 216L-242 260Z','#341911',2.48,'#2d140b')
  paint(c,'M-228 17Q-228 -10 -215 -10H217Q229 -10 229 3L232 269Q232 283 222 283H-221Q-231 283 -231 277Z',
    tint(c,-112,-20,128,277,'#be7741','#8e4a2c','#6f3620','#af6239'),2.48,contour)
  paint(c,'M-222 16V273H223 M-218 -5H200',null,1.61,'#f0ab6d')
  for(let j=3;j>0;j--){
    c.save();c.translate(1.26*j,j*4.7)
    paint(c,page,j%2?'#d9af71':'#efd5a7',1.59,'#6e452b')
    c.restore()
  }
  if(turn>0)printed(c,t,stock,false)
  if(turn<1){
    c.save()
    if(turn<.5){
      c.transform(1,0,-.148*Math.sin(rot),Math.max(.003,Math.cos(rot)),0,0)
      printed(c,t,stock,true)
      c.globalAlpha*=.39*Math.sin(rot)
      paint(c,page,'#815431')
    }else{
      c.transform(1,0,-.137*Math.sin(rot),-.81*Math.sin((turn-.5)*Math.PI*2),0,0)
      paint(c,page,tint(c,0,0,0,245,'#938066','#cdb995','#fff1ca'),2.07,contour)
      for(let j=0;j<8;j++)oval(c,-175+50*j,15,7,6,'#613d29')
    }
    c.restore()
  }
  for(let i=0;i<8;i++)binding(c,-175+50*i,turn<.5?Math.cos(rot):1)
  c.restore()
}
