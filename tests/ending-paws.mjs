import assert from 'node:assert/strict'
import {after,before,test} from 'node:test'
import {createServer} from 'vite'
import cues from '../art/ending/landing/cues.json' with {type:'json'}

// His two paws above the page: every frame has a new shape, and no shape is far from the one before.
let server,load
before(async()=>{server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});load=p=>server.ssrLoadModule(p)})
after(()=>server.close())
const rate=240,ways=['index','middle','ring','thumb']
// All that is told to the card in one frame, by finger: where its corners are on the page.
async function stage(phone){
  const {hand,other,setHand,setOther}=await load('/src/ending/landing/hand.ts'),{sized}=await load('/src/ending/landing/arms.ts'),{Paw,left,right,holds,scale}=await load('/src/ending/landing/paws.ts')
  const L=new Paw('left'),R=new Paw('right');for(const p of [L,R])for(const _ of p.make());
  const shape=(paw,shown,{at:[x,y],turn,near},side)=>{
    const k=sized(phone)*near/scale,[X,Y]=holds(side),c=Math.cos(turn)*k,s=Math.sin(turn)*k,out={}
    for(const one of shown){
      const key=typeof one==='string'?one:one[0],{at,bound}=paw.parts.get(key),finger=key.split('.')[1]
      if(!ways.includes(finger))continue
      // The finger's own middle, from its second joint on, in eight steps.
      const n=Array(8).fill(0),px=Array(8).fill(0),py=Array(8).fill(0)
      for(let i=0;i<bound.length/3;i++){const j=Math.floor((bound[i*3]-16)/2);if(j>=0&&j<8&&Math.abs(bound[i*3+1])<.5){n[j]++;px[j]+=at[i*3];py[j]+=at[i*3+1]}}
      out[finger]=n.map((m,j)=>{const a=px[j]/m-X,b=py[j]/m-Y;return [x+a*c-b*s,y+a*s+b*c]});out[finger].drawing=key.split('.')[0]
    }
    return out
  }
  return t=>{
    const o=other(t,phone),h=hand(t,phone),now={}
    if(o)setOther({right(way,lies){const {under,thumb}=right(R,way);now.right={...shape(R,[...under,thumb],lies,'right'),lies}}},t,o,phone)
    if(h)setHand({left(how,pencil,lies){now.left={...shape(L,left(L,how,pencil),lies,'left'),lies,pencil,how}}},h,phone)
    return {...now,o,h}
  }
}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

test('no finger ever jumps: against the arm it goes a little further each frame, through all changes of the grip',async()=>{
  for(const phone of [false,true]){
    const at=await stage(phone)
    let old,most=0,when=0
    for(let f=Math.round(cues.paws.right[0]*rate)+2;f<cues.paws.left[1]*rate-2;f++){
      const now=at(f/rate)
      for(const side of ['left','right'])if(old?.[side]&&now[side])for(const finger of ways){
        const a=old[side][finger],b=now[side][finger]
        if(!a||!b||a.drawing!==b.drawing)continue
        const d=Math.max(...a.map((p,j)=>far([p[0]-old[side].lies.at[0],p[1]-old[side].lies.at[1]],[b[j][0]-now[side].lies.at[0],b[j][1]-now[side].lies.at[1]])));if(d>most){most=d;when=f/rate}
      }
      old=now
    }
    assert(most<3.4,`${most.toFixed(2)} units in 1/${rate} s at ${when.toFixed(3)}`)
  }
})

test('where the drawing of the open paw takes over from the writing one, both have the same shape',async()=>{
  const {Paw,left,meets,pinch}=await load('/src/ending/landing/paws.ts'),paw=new Paw('left');for(const _ of paw.make());
  const open={index:0,middle:0,ring:0,thumb:0},grip=roll=>left(paw,{roll,lays:0,opens:open,dx:0,dy:0},{...pinch(roll,0),z:()=>0})
  const shapes=[grip(meets-1e-9),grip(meets)].map(shown=>Object.fromEntries(['index','thumb'].map(f=>{
    const key=shown.map(s=>typeof s==='string'?s:s[0]).find(k=>k.endsWith('.'+f)),{at,bound}=paw.parts.get(key),ring=[]
    // Its outline from the second joint to the tip, on both sides.
    for(let i=0;i<bound.length/3;i++)if(bound[i*3]>14&&Math.abs(Math.abs(bound[i*3+1])-1)<.12)ring.push([at[i*3],at[i*3+1]])
    return [f,ring]
  })))
  for(const f of ['index','thumb']){
    const [a,b]=shapes.map(s=>s[f]),off=(p,q)=>Math.max(...p.map(v=>Math.min(...q.map(w=>far(v,w)))))
    assert(a.length>8&&b.length>8);assert(Math.max(off(a,b),off(b,a))<26,`${f}: ${off(a,b).toFixed(1)} and ${off(b,a).toFixed(1)} pixels of the drawing apart`)
  }
})

test('the corner of the leaf stays between his fingers, and the point of the pencil on the paper',async()=>{
  for(const phone of [false,true]){
    const at=await stage(phone),{scale,holds}=await load('/src/ending/landing/paws.ts'),{sized}=await load('/src/ending/landing/arms.ts')
    for(let t=cues.leaf.lift;t<cues.leaf.upright-.14;t+=1/60){
      const {right,o}=at(t),tips=[right.thumb.at(-1),right.index.at(-1)]
      assert(o.thumb,'the thumb is before the paper at '+t.toFixed(3));for(const p of tips)assert(far(p,o.at)<34*sized(phone),'closed on it at '+t.toFixed(3))
    }
    for(let t=cues.paws.left[0]+.02;t<cues.laid[1];t+=1/60){
      const {left:{lies,pencil:{x,y,turn}},h}=at(t),k=sized(phone)*lies.near/scale,[X,Y]=holds('left'),a=x-272*Math.cos(turn)-X,b=y-272*Math.sin(turn)-Y,c=Math.cos(lies.turn)*k,s=Math.sin(lies.turn)*k
      const point=[lies.at[0]+a*c-b*s,lies.at[1]+a*s+b*c]
      assert(far(point,h.tip)<9*h.lift+.02+far(h.tip,h.at)*h.lift*.06,'its point at '+t.toFixed(3)+': '+far(point,h.tip).toFixed(2))
    }
  }
})
