import test from 'node:test'
import assert from 'node:assert/strict'
import {origin} from '../src/january/glider.ts'
import {mail} from '../src/september/airmail.ts'
import {air,approach,centre,rail,skyPlate,spans} from '../src/september/interchange.ts'

const near=(v,w)=>assert.ok(Math.abs(v-w)<1e-8,`${v} differs from ${w}`)

test('the station sky paints all corners throughout the rise, including the bottom of ultrawides',()=>{
  for(const [w,h] of [[820,1810],[800,1024],[1200,900],[1440,810],[1840,690],[3000,840]]){
    for(let j=0;j<=260;j++){
      const t=7.8+j/20,f=air(w,h,t)
      const {plate,x,y,scale}=skyPlate(f,t,approach(t))
      for(const u of [0,1])for(const v of [0,1]){
        near(x+scale*(plate.left+plate.width*u-500),f.left+f.width*u)
        near(y+scale*(plate.top+plate.width*h/w*v-310),f.top+f.width*h/w*v)
      }
    }
  }
})

test('each track stays joined to the station and reaches a terminus or runs out of frame',()=>{
  for(const [w,h] of [[820,1810],[1440,810],[1840,690],[3000,840]]){
    for(let j=0;j<=90;j++){
      const t=11.9+j/10,view=approach(t),f=air(w,h,t)
      for(const span of spans){
        for(const [i,point] of [span.a,span.b].entries()){
          const xy=view.project(rail(span)(0,i))
          for(const axis of [0,1])near(xy[axis],view.origin[axis]+(point[axis]-centre[axis])*view.scale(0))
        }
        const end=rail(span)(1),[x,y]=view.project(end)
        assert.ok(view.scale(end[2])>0)
        if(!span.stop)assert.ok(x<f.left||x>f.left+f.width||y<f.top||y>f.top+f.width*h/w)
      }
    }
  }
})

test('red and ivory planes may cross but do not shadow each other for a quarter second',()=>{
  let overlaps=new Map()
  for(let tick=1190;tick<=2090;tick++){
    const t=tick/100,view=approach(t)
    const planes=mail(t).filter(p=>p.pose.alpha>.46).map(({i,lead,pose})=>{
      const {x,y,len}=origin(pose),k=view.scale(0)
      if(lead)return {i,x,y,len,red:true}
      return {i,x:view.origin[0]+(x-500)*k,y:view.origin[1]+(y-245)*k,len:len*k,red:pose.red}
    })
    const next=new Map()
    for(const a of planes)for(const b of planes){
      if(!a.red||b.red)continue
      const length=a.len+b.len
      if(Math.abs(a.x-b.x)>.51*length||Math.abs(a.y-b.y)>.19*length)continue
      const key=a.i+','+b.i,duration=(overlaps.get(key)??0)+1
      assert.ok(duration<25,`gliders ${key} overlapping at ${t}`)
      next.set(key,duration)
    }
    overlaps=next
  }
})
