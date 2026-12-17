import {type C,type Point,ease,oval,paint,spot,pulse,TAU} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,plate,shot,type Frame} from './camera.ts'
import {train} from './mechanism.ts'
import {scripted,type Performance} from './route.ts'
import {model,atRest,onBoard} from './windmill.ts'

const sea='M596 141L928 187L915 203L901 181L873 187L746 162L721 180L703 212L729 225L711 258L741 279L784 288L807 315L843 324L793 427L611 383L634 359L608 320L584 304L548 301L539 278L550 265L534 237L524 235Z'
function swell(c:C,t:number,wake:number){
  c.save()
  c.clip(new Path2D(sea))
  const arcs:Point[]=[[611,179],[657,189],[594,211],[547,226],[660,163],[722,348],[707,371],[748,384],[778,333],[795,366],[682,360],[565,269],[626,242],[676,211]]
  for(let i=0;i<arcs.length;i++){
    const [x,y]=arcs[i]
    const phase=(t*.39+rand(i)*2)%1
    c.save()
    c.translate(x-6*phase,y+9*phase);c.scale(1.2+.5*phase,1+phase*.38)
    c.globalAlpha*=.71*Math.sin(Math.PI*phase)**2
    paint(c,'M-18 3Q-9 3 1 -2Q6 1 15 -1Q7 3 0 1Q-10 4 -18 3','#ffecc2')
    paint(c,'M-7 6L-2 5M18 0L21 -1',null,.99,'#fcf4ca')
    c.restore()
  }
  if(wake){
    for(let i=0;i<5;i++){
      const age=(wake-i*.255)/1.71
      if(age<0||age>1)continue
      c.save();c.globalAlpha*=.59*Math.sin(age*Math.PI)
      oval(c,787,214,28+216*age,16+145*age,'#ffdd7806',0,1.7,'#fff6b9');c.restore()
    }
  }
  c.restore()
}
function grass(c:C,x:number,y:number,k:number,t:number){
  c.save();c.translate(x,y);c.scale(k,k)
  const lean=Math.sin(t*2+.1*x)
  for(let i=0;i<8;i++){
    const dx=13*rand(8*x+i),h=5+9*rand(i)
    const side=dx-6+lean
    paint(c,'M'+dx+' 1q1 -5 '+side+' '+(-h)+'q-3 3 -2 '+h+'Z',i%2?'#77822b':'#474f24')
  }
  c.translate(lean+2,-7)
  for(let i=0;i<5;i++){
    c.rotate(TAU/5);oval(c,2.29,0,2.38,1.64,'#fff4d2')
  }
  oval(c,0,0,1.99,1.9,'#ed9829')
  c.restore()
}
function light(c:C,x:number,y:number,k:number){
  if(k<.01)return
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(.19*k)
  spot(c,0,0,28,28,'#fffabaeb','#ffcb4300')
  paint(c,'M-15 0Q0 0 0 -19Q0 0 15 0Q0 0 0 19Q0 0 -15 0Z','#fffdda')
  c.restore()
}
export function harborCamera(w:number,h:number,state:Performance):Frame {
  const {t,finish}=state,a=w/h,mobile=a<1.12
  const close=ease(.49,3.82,t)-ease(5.01,7.02,t)
  const follow=ease(5.14,7.62,t)-ease(7.95,10.89,t)
  const settle=ease(.1,2.65,finish)
  const base=mobile?Math.max(644,a*963):Math.max(1064,a*562)
  const vw=base/(1+close*(mobile?.26:.22)+follow*.23+settle*.062)
  const u=mobile?.5:.686
  const v=mobile?.595+.04*ease(.52,.83,a):.502
  const f=shot(w,h,664-44*close+57*follow,269+13*close-42*follow,vw,u,v)
  if(f.left+vw>1000)f.left=1000-vw
  return f
}
export function modelBoard(c:C,f:Frame,state:Performance,tex:HTMLImageElement,board:HTMLImageElement,showTower=true,surface=plate){
  const {t,finish}=state
  c.save();lens(c,f)
  surface(c,board,f)
  swell(c,t,finish)
  const angle=atRest-1.47*(finish-.43*(1-Math.exp(-finish/.43)))
  for(const [x,y,k] of [[526,278,.7],[521,263,.82],[744,203,1.16],[751,187,.76],[862,250,.85],[578,345,.94],[546,339,.76]]){
    grass(c,x,y,k,t+.85*finish)
  }
  train(c,state)
  // Match the depth order used while the tower descends from the photo.
  // The flower and the brass socket sit clear of its footprint.
  if(showTower)model(c,tex,onBoard.x,onBoard.y,onBoard.k,angle)
  light(c,665,264,pulse(t,4.84,.163))
  light(c,781,101,pulse(finish,.137,.125)*ease(0,.14,finish))
  for(let j=0;j<14;j++){
    const x=548+rand(j+356)*231,y=(j%2?169:344)+rand(j+83)*45
    light(c,x,y,(.33+.22*rand(j+7))*pulse(finish,.22+j*.119,.18))
  }
  c.restore()
}
export function drawHarbor(c:C,w:number,h:number,t:number,low:boolean,tex:HTMLImageElement,board:HTMLImageElement){
  const state=scripted(t,low)
  modelBoard(c,harborCamera(w,h,state),state,tex,board)
}
