import {test} from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {arms,gripAt,place,poseAt,sides} from '../src/june/hands.ts'
import {finderFrame,sewingAt,sewingFrame} from '../src/june/seam.ts'
import {cues} from '../src/june/timing.ts'

const shapes=[[1920,1080],[2340,1080],[1024,768],[1366,1024],[1080,1920],[390,844],[844,390]]
// The painted outline, every sixth row.
const outline={}
for(const side of sides){
  const {data,info}=await sharp('public/june/hand-'+side+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height],[arms[side].width,arms[side].height])
  const points=outline[side]=[]
  for(let y=0;y<info.height;y+=6){
    const row=Array.from({length:info.width},(_,x)=>data[(y*info.width+x)*4+3]>128)
    if(row.includes(true))points.push([row.indexOf(true),y],[row.lastIndexOf(true),y])
  }
}
const finger=(side,t,s=sewingAt(t))=>place(side,poseAt(side,t,s),...arms[side].tip)
const apart=([x,y],[a,b])=>Math.hypot(x-a,y-b)

test('Both hands stay inside the camera’s frame while it records, in every shape',()=>{
  for(const [w,h] of shapes){
    const {left,top,right,bottom}=finderFrame(w,h)
    for(let t=cues.tally;t<=77.3;t+=1/15){
      const f=sewingFrame(w,h,t),k=w/f.width,s=sewingAt(t)
      for(const side of sides){
        const pose=poseAt(side,t,s)
        for(const [X,Y] of outline[side])if(Y<=arms[side].wrist){
          const [x,y]=place(side,pose,X,Y),u=(x-f.left)*k,v=(y-f.top)*k
          assert.ok(u>left&&u<right&&v>top&&v<bottom,`${w}x${h} ${side} at ${t.toFixed(2)}: ${u} ${v}`)
        }
      }
    }
  }
})

test('No finger comes near the needle or the foot',()=>{
  // The foot covers 261 to 343 across and reaches down to 625.
  for(let t=68;t<79;t+=1/30)for(const side of sides){
    const pose=poseAt(side,t,sewingAt(t))
    for(const [X,Y] of outline[side])if(Y<arms[side].knuckles){
      const [x,y]=place(side,pose,X,Y)
      assert.ok(Math.hypot(Math.max(261-x,0,x-343),Math.max(540-y,0,y-625))>8,`${side} at ${t.toFixed(2)}`)
    }
  }
})

test('A hand that guides goes with the cloth, and one hand always guides',()=>{
  for(let t=cues.pedal+.02;t<cues.release;t+=1/120){
    const s=sewingAt(t),next=sewingAt(t+1/120),fed=(next.run-s.run)*12.4
    const riding=sides.filter(side=>!gripAt(side,t).lift&&!gripAt(side,t+1/120).lift)
    assert.ok(riding.length>0)
    if(t+1/120>=cues.release)continue
    for(const side of riding){
      const a=finger(side,t,s),b=finger(side,t+1/120,next)
      // The cloth runs away from her along (.93, .544).
      assert.ok(Math.abs(a[0]-b[0]-.93*fed)<.01&&Math.abs(a[1]-b[1]-.544*fed)<.01,`${side} at ${t.toFixed(3)}`)
    }
  }
})

test('In a new grip the heel leaves first, the fingertips land first and nothing jumps',()=>{
  for(const [side,from] of [['left',cues.pedal+2*cues.period],['right',cues.pedal+6*cues.period]]){
    const lifts=Array.from({length:61},(_,i)=>poseAt(side,from+i*.5/60,sewingAt(from+i*.5/60)).lift)
    const up=lifts.map(([tip,,heel])=>[tip>.5,heel>.5])
    assert.ok(up.findIndex(([,heel])=>heel)<up.findIndex(([tip])=>tip))
    assert.ok(up.findLastIndex(([tip])=>tip)<up.findLastIndex(([,heel])=>heel))
    assert.ok(Math.max(...lifts.map(l=>l[2]))>18&&Math.max(...lifts.map(l=>l[0]))<12)
    for(const end of [0,60])assert.ok(lifts[end].every(v=>v<.01))
  }
  for(const side of sides){
    const points=[[...arms[side].tip],[400,arms[side].knuckles],[400,arms[side].wrist],[500,1100]]
    let last
    for(let t=68;t<80.6;t+=1/60){
      const pose=poseAt(side,t,sewingAt(t)),now=points.map(p=>place(side,pose,...p))
      // The largest step of a hand is the pull that takes the cloth out.
      if(last)now.forEach((p,i)=>assert.ok(apart(p,last[i])<9,`${side} at ${t.toFixed(3)}: ${apart(p,last[i])}`))
      last=now
    }
  }
})

test('The pieces of an arm meet along the knuckles and the wrist',()=>{
  for(const side of sides)for(let t=69;t<79;t+=.11){
    const pose=poseAt(side,t,sewingAt(t))
    for(const row of [arms[side].knuckles,arms[side].wrist])for(const x of [0,arms[side].width])
      assert.ok(apart(place(side,pose,x,row-1e-6),place(side,pose,x,row))<.001)
  }
})

test('The cut end of a sleeve never shows',()=>{
  // The right sleeve is cut on two sides, which meet in a corner.
  const ends={left:[[[0,1207],[640,1287]]],right:[[[926,1343],[702,1789]],[[543,1708],[705,1787]]]}
  for(const [w,h] of [...shapes,[430,932],[393,852],[360,780],[412,915],[360,800],[412,924],[360,840],[344,882],[344,912]])for(let t=68;t<80.6;t+=1/20){
    const f=sewingFrame(w,h,t),high=f.width*h/w
    for(const side of sides)for(const [[a,b],[p,q]] of ends[side]){
      const pose=poseAt(side,t,sewingAt(t),w/h)
      for(let u=0;u<=1;u+=.02){
        const [x,y]=place(side,pose,a+(p-a)*u,b+(q-b)*u)
        assert.ok(x<f.left||x>f.left+f.width||y<f.top||y>f.top+high,`${w}x${h} ${side} at ${t.toFixed(2)}`)
      }
    }
  }
})

test('A narrow picture moves only her sleeves, never a hand, and a wide one nothing',()=>{
  for(const side of sides)for(let t=68;t<80.6;t+=.1){
    const s=sewingAt(t),usual=poseAt(side,t,s)
    for(const shape of [.37,.42,.45,.4615,.475]){
      const pose=poseAt(side,t,s,shape)
      assert.deepEqual([pose.ground.slice(0,3),pose.lift,pose.x,pose.y],[usual.ground.slice(0,3),usual.lift,usual.x,usual.y])
    }
    for(const shape of [.48,9/16,3/4,4/3,16/9])assert.deepEqual(poseAt(side,t,s,shape),usual)
  }
})

test('The shadow of an arm is its silhouette, as dark under the sleeve as under the hand',async()=>{
  for(const side of ['left','right']){
    const {data,info}=await sharp(`public/june/hand-${side}-shade.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const alpha=[];for(let i=3;i<data.length;i+=info.channels)alpha.push(data[i])
    const full=alpha.filter(a=>a>=250).length,half=alpha.filter(a=>a>40&&a<250).length
    // All of it is dark except for the soft edge.
    assert.ok(full>1.5*half,`${side} ${full} ${half}`)
  }
})
