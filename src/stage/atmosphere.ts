import {clocksAt} from '../content/story.ts'
import {clockFallback} from './fermat-clock.ts'
import {image,plate,ready,word,glow,type Frame} from './frame.ts'
import {fract,rand,smooth,TAU,sat} from './math.ts'
import {daily} from './newsreel.ts'
import {days} from '../content/story.ts'
import {emptied} from '../overture/kept.ts'

export const backdrops=[
 ['#020918','#154877'],['#101a2c','#123a62'],['#051124','#185684'],['#4fd5e1','#cdf9f2'],
 ['#160917','#812323'],['#041a31','#16537a'],['#f6e7c5','#fff7e6'],['#180c35','#70275e'],
 ['#081724','#21574f'],['#131529','#1f5265'],['#101a2c','#123a62'],['#080d23','#314366'],
 ['#0a1629','#255579'],['#050a1d','#103d69']
]
const {sin,cos,PI}=Math
let paper:HTMLCanvasElement|undefined
emptied(()=>{paper=undefined})
function print(c:CanvasRenderingContext2D,f:Frame){
 const {w,h,t,cx,cy,size:s,index}=f
 c.save()
 if(!paper){
   paper=document.createElement('canvas');paper.width=paper.height=48
   const p=paper.getContext('2d')!
   p.fillStyle='#234565'
   for(let i=0;i<16;i++){
     p.beginPath();p.arc(i%4*12+6,Math.floor(i/4)*12+6,1.2,0,TAU);p.fill()
   }
 }
 c.globalAlpha=.21;c.translate(cx,cy);c.rotate(index===6?-.14:.23)
 c.fillStyle=c.createPattern(paper,'repeat')!
 c.fillRect(-w*2,-h*2,w*4,h*4)
 if(index===3){
   c.rotate(t*.035)
   for(let i=0;i<57;i++){
     c.rotate(TAU/57)
     c.fillStyle=i%4===1?'#f4ffff':'#12bad9';c.beginPath()
     c.moveTo(-12,w);c.lineTo(0,s*(.26+rand(i)*.44));c.lineTo((i%3?30:89),w);c.fill()
   }
 }else{
   c.strokeStyle='#146f90';c.lineWidth=1.5
   for(let i=0;i<6;i++){
     c.beginPath();c.arc(0,0,s*(.23+.086*i),i+t*.09,i*2+t*.09+1.1);c.stroke()
   }
   for(let i=-17;i<18;i++){
     const x=i*s/9
     c.lineWidth=i%4===0?.97:.5
     c.beginPath();c.moveTo(x,-h*1.3);c.lineTo(x,h*1.3);c.moveTo(-w*1.3,x);c.lineTo(w*1.3,x);c.stroke()
   }
 }
 c.restore()
}
function city(c:CanvasRenderingContext2D,f:Frame){
 const {h,w,cx,cy,size:s,t,input}=f
 c.save()
 for(let i=0;i<3;i++){
   const a=i/2
   for(let j=0;j<42;j++){
     const x=(j-1)*(w/38)+(a*29-15)+input.x*8*i
     const y=cy+s*(.16+a*.19+.12*rand(i*55+j))-(j%3?0:s*.2*rand(j))
     c.fillStyle=['#071b35a1','#071936','#041027'][i]
     c.fillRect(x,y,w*.048,h)
     c.fillRect(x+w*.01,y-6,9,6)
     if(j%4===0){
       c.fillRect(x+w*.013,y-46,1,56)
       c.fillStyle='#fc795c';c.fillRect(x+w*.013-1,y-46,2,3)
     }
     c.fillStyle=j%2?'#ffbb634a':'#84dcff48'
     for(let k=0;k<14;k++)if(rand(k*9+j*6)> .5)c.fillRect(x+8+Math.floor(k%3)*7,y+12+Math.floor(k/3)*10,3,4)
   }
 }
 c.globalCompositeOperation='lighter'
 for(let j=0;j<8;j++){
   const a=fract(rand(j)+.086*t)
   c.globalAlpha=.5*sin(PI*a)
   const x=w*a,y=cy+s*rand(j*9)*.36
   const ray=c.createLinearGradient(x-s*.27,0,x,0)
   ray.addColorStop(0,'transparent');ray.addColorStop(1,j%2?'#ffab59':'#7be4ff')
   c.fillStyle=ray;c.fillRect(x-.27*s,y,.27*s,1.5)
 }
 c.restore()
}
function blueprints(c:CanvasRenderingContext2D,f:Frame){
 const {cx,cy,size:s,w,h,t,index}=f
 c.save()
 c.translate(cx,cy)
 c.rotate(-.17)
 c.strokeStyle=index===4?'#fca464':'#b5efff'
 c.globalAlpha=.145
 c.lineWidth=.82
 const measure=s/12
 for(let i=-31;i<32;i++){
   const k=measure*i
   c.beginPath();c.moveTo(k,-h*2);c.lineTo(k,h*2);c.moveTo(-w*2,k);c.lineTo(w*2,k);c.stroke()
 }
 for(let j=0;j<5;j++){
   const r=s*(.37+.115*j)
   c.rotate(t*(j%2?-.036:.057))
   c.lineWidth=j%3===1?4:1
   c.beginPath();c.arc(0,0,r,j*1.765,j*1.765+2.36);c.stroke()
 }
 c.restore()
}

export function atmosphere(f:Frame){
 const {world:c,index,cx,cy,t,w,h,size:s,input}=f
 c.save()
 if(index===3||index===6)print(c,f)
 if(index===2||(index===11&&t<clocksAt))city(c,f)
 if([4,5,8,9].includes(index)||index===11&&t>=clocksAt)blueprints(c,f)
 if([8,12].includes(index)){
    c.globalAlpha=index===12?.68:.32;plate(c,'lab',0,0,w,h)
    c.globalAlpha=1
 }
 if(index===7){
    c.translate(cx,cy)
    for(let j=0;j<28;j++){
      const a=t*.3+j*.067
      c.strokeStyle=j%2?'#f675b2':'#9acfff'
      c.lineWidth=1.38
      c.globalAlpha=.08+.056*cos(t*1.8+j)
      c.beginPath()
      for(let i=0;i<=90;i++){
        const u=i/90
        c.lineTo((u-.5)*w*2.2,(.6*sin(u*9+a+j*.07)+.21*cos(t*.69-u*14)-.27)*s)
      }
      c.stroke()
    }
    c.translate(-cx,-cy)
 }
 if(index!==3&&index!==6){
   for(let i=0;i<104;i++){
      const z=rand(i)
      const y=fract(rand(i+63)-t*(.006+.018*z))*h,x=rand(i+136)*w+15*z*input.x
      const r=.3+1.65*z
      c.globalAlpha=.27*(.6+.4*sin(i+.83*t))
      c.fillStyle=i%3===0?'#ffb869':'#e5f6ff'
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   }
 }
 if(index>0&&index<13&&index!==7){
   c.globalAlpha=index===3||index===6?.25:.56;c.translate(cx,cy+.408*s);c.scale(1,.158)
   glow(c,0,0,.51*s,'#051320')
 }
 c.restore()
}

export function substitution(f:Frame){
 const {ctx:c,cx,cy,chapter,size:s,index,t,input}=f
 if(index===11&&t>=clocksAt||index===9&&t>=15)return clockFallback(f)
 c.save();c.translate(cx,cy)
 const i=days.findIndex(day=>day.date===chapter.cover)
 c.fillStyle='#ffefca';c.rotate(-.053)
 c.fillRect(-s*.48,-s*.29,s*.96,s*.57)
 daily(f,i,-s*.45,-s*.263,s*.90,s*.394)
 let label=days[i].date
 if(index===9&&t<15)label=(input.adaptor??t>=7)?'98.6%':'62.7%'
 word(c,label,0,s*.23,s*.064,'#10253a','Ticker')
 c.restore()
}
