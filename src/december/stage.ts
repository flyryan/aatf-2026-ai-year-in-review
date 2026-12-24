import {type C,type Art,type Ink,type Point,focus,paint,tint,spot} from '../november/finale/stage.ts'
import {oval,rect,brass,bolt,rand,TAU,line,dissolve,halo} from '../november/finale/stage.ts'
import {source} from '../overture/plates.ts'
export * from '../november/finale/stage.ts'
export const edge='#221c25',pearl='#ffefc5',cyan='#91f5e2',gold='#ffd480',scarlet='#e35531'
export type Set=ReturnType<typeof focus>&{w:number,h:number,c:C,a:Art,t:number,low:boolean}
export type Draw=(s:Set)=>void

// At any scale the optical axis falls on the prop, leaving space to
// read at left in landscape and on top in portrait. Local Y runs down.
export function stage(c:C,w:number,h:number,t:number,a:Art,low=false):Set{
  const gate=focus(w,h)
  return {...gate,c,w,h,a,t,low}
}
export function locate(s:Set,z=1,dx=0,dy=0,angle=0){
  const {c,k,x,y}=s
  c.translate(x+k*dx,y+k*dy)
  c.scale(k*z,k*z)
  c.rotate(angle)
}
export function bench(s:Set,key:string,table=.733,level=135,centre=.54,pad=1.06){
  const {c,a,k,w,h,x,y}=s
  const horizon=y+k*level
  // Support the tabletop and all of its props with a single camera.
  const H=Math.max(horizon/table,(h-horizon)/(1-table),w*9/16,710*k)*pad,W=H*16/9
  const left=Math.min(-1,Math.max(w-W+1,x-W*centre))
  c.drawImage(source(a[key]),left,horizon-H*table,W,H)
}
export function camera(s:Set,z:number,dx=0,dy=0){
  const {c,x,y,k}=s
  c.translate(x+k*dx,y+k*dy)
  c.scale(z,z)
  c.translate(-x,-y)
}
export function specks(c:C,t:number,n=37){
  for(let i=1;i<=n;i++){
    const x=1240*(rand(i)-.5)+23*Math.sin(i*2.2+t*.54),y=850*(rand(i*5)-.51)-t*(4+rand(i*4)*4)
    const r=rand(i*17)*1.8+.7
    dissolve(c,.16+.14*Math.sin(i+t*2.7),()=>oval(c,x,y,r,r,'#ffefbd'))
  }
}
export function steel(c:C,y:number,end:number){
  return tint(c,0,y,0,end,'#385362','#a8c6c3','#fff6ce','#97a6a0','#405563','#1b2330')
}
export function enamel(c:C,y:number,end:number){
  return tint(c,0,y,0,end,'#122c3a','#477983','#29505d','#152d40','#091c2b')
}
export function cabinet(c:C,x:number,y:number,w:number,h:number,r=18,base:Ink=enamel(c,y,y+h),studs=true){
  rect(c,x,y+10,w,h,r,'#131a23',4,edge)
  rect(c,x,y,w,h,r,base,4,edge)
  rect(c,x+6,y+5,w-12,h-12,Math.max(3,r-5),null,1.6,'#ffeaac9c')
  if(studs)for(const u of [x+17,x+w-17])for(const v of [y+17,y+h-17])bolt(c,u,v,5.7,u*v)
}
export function indicator(c:C,x:number,y:number,r:number,v:number,light=cyan){
  oval(c,x,y,r*1.44,r*1.44,brass(c,y-r*1.34,y+r*1.44),0,2,edge)
  oval(c,x,y,r,r,'#163339',0,1.8,edge)
  dissolve(c,v,()=>{
    oval(c,x,y,r,r,light)
    spot(c,x,y,r*4.1,r*4.1,light+'95',light+'00')
  })
  oval(c,x-r*.27,y-r*.4,r*.47,r*.25,'#ffffdcaa',-.32)
}
export function spin(c:C,x:number,y:number,r:number,t:number,n:number,live=true){
  c.save();c.translate(x,y);c.rotate(t)
  oval(c,0,0,r,r,brass(c,-r,r),0,3,edge)
  oval(c,0,0,r*.92,r*.92,enamel(c,-r,r),0,2,edge)
  for(let i=0;i<n;i++){
    c.rotate(TAU/n)
    const rx=.67*r
    oval(c,rx,0,r*.18,r*.22,'#0a1c27',0,1.8,'#85a5a8')
    if(live)line(c,[r*.23,0],[r*.45,0],r*.038,'#90ccbe')
  }
  oval(c,0,0,r*.32,r*.32,brass(c,-.38*r,.38*r),0,2,edge)
  bolt(c,0,0,r*.15,0)
  c.restore()
}
export function paper(c:C,x:number,y:number,w:number,h:number,stacks=2){
  for(let i=stacks;i>=0;i--){
    const a=x-i*1.3,b=y+i*3.5
    rect(c,a,b,w,h,4,i?'#cca370':tint(c,a,b,a+w,b+h,'#ffedc2','#fff7dc','#f9d297'),i?1.5:3,'#653423')
  }
}
export function flecks(c:C,u:number,x:number,y:number,n=38,r=180){
  if(u<0||u>1)return
  for(let i=0;i<n;i++){
    const a=TAU*rand(i+5),d=r*(1-(1-u)**3)*(.13+rand(i*8)),b=2+rand(i*3)*3
    dissolve(c,(1-u)**1.3,()=>{
      const h=x+Math.cos(a)*d,j=y+Math.sin(a)*d+66*u*u
      if(i%3===0)halo(c,h,j,b*3,b*3)
      oval(c,h,j,b,b*.64,'#ffec99',a+5*u)
    })
  }
}
export function sparkTrail(c:C,x:number,y:number,angle:number,size:number){
  c.save();c.translate(x,y);c.rotate(angle)
  paint(c,'M0 0 Q-57 -3 -180 0 Q-57 6 0 0',tint(c,-167,0,0,0,'#fb9e2c00','#ffcf54bd','#fffece'))
  halo(c,0,0,size*3,size*3)
  oval(c,0,0,size*.33,size*.3,'#fffbe6')
  c.restore()
}
