import {type C,ease,type,tint,windowed} from '../overture/paint.ts'
import {shots} from './copy.ts'
import {lit,total} from './glassMotion.ts'

const gold='#ffd17a',paper='#fff7e3'
export function glassCaption(c:C,w:number,h:number,t:number,low:boolean){
  const small=w/h<1.12
  const chapter=low?1:ease(.91,1.29,t)*(1-ease(23.52,23.95,t))
  if(chapter<=0)return
  const test=t>=6&&t<16,access=t>=16
  const shot=shots[test?1:access?3:0]
  const size=small?Math.min(w*.0568,h*.031):Math.min(w*.0297,h*.0535)
  const limit=w*(small?.884:.341)
  const x=.058*w,y=h*(small?.057:.183)
  c.save();c.globalAlpha*=chapter
  if(small){
    // Keep the window light continuous across caption changes. Only
    // deepen the shade as the explanation of the lights comes in.
    const extra=low?Number(t>=11&&test):windowed(t,10.16,11.34,15.96,17.19)
    const end=y+size*(9.7+1.95*extra)
    c.fillStyle=tint(c,0,0,0,end,'#061623','#061623ff','#061623dc','#061623cb','#06162300')
    c.fillRect(0,0,w,end)
  }else{
    c.fillStyle=tint(c,0,0,w*.551,0,'#061623e3','#061623be','#06162367','#06162300')
    c.fillRect(0,0,w*.551,h)
  }
  c.translate(x,y)
  type(c,shot.date,0,0,size*(small?.675:.626),gold,'600 Jet','left',limit)
  const move=low?1:test?ease(6,6.33,t)*(1-ease(15.62,15.96,t)):access?ease(16,16.32,t):1-ease(5.64,5.96,t)
  if(!move){c.restore();return}
  c.globalAlpha*=move
  let top=.285*size
  function headline(index:number,alpha:number){
    if(alpha<=0)return
    c.save();c.globalAlpha*=alpha
    for(const line of shots[index].headline){
      const emph=typeof line!=='string',f=size*(emph?line[1]:1)
      top+=1.115*f
      if(index===1&&emph&&!low&&t<9.02)continue
      if(index===2&&emph&&!low){
        const count=lit(t)
        if(!count)continue
        type(c,count+(count===1?' time.':' times.'),0,top,f,gold,'900 Gotham','left',limit)
      }else{
        c.save()
        if(index===1&&emph&&!low)c.globalAlpha*=ease(9,9.29,t)
        if(c.globalAlpha>.0001)type(c,emph?line[0]:line,0,top,f,emph?gold:paper,emph?'900 Gotham':'700 Gotham','left',limit)
        c.restore()
      }
    }
    c.restore()
  }
  headline(test?1:access?3:0,1)
  if(test){
    top+=size*.57
    headline(2,low?Number(t>=11):ease(10.98,11.37,t))
  }
  const reveal=test?(low?Number(t>=11):ease(11,11.4,t)):low?1:access?ease(16.93,17.37,t):ease(1.76,2.16,t)
  if(reveal>0){
    c.globalAlpha*=reveal
    top+=size*.45
    const f=size*(test?.64:small?.74:.731)
    const lines=test?shots[2].detail:shot.detail
    for(const line of small&&test?[lines.join(' ')]:lines){
      top+=f*1.28
      type(c,line,0,top,f,paper,'600 Work','left',limit)
    }
  }
  c.restore()
}
