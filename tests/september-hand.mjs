import test from 'node:test'
import assert from 'node:assert/strict'
import {bones,handPose,holdAt,knuckles,letGo,segments,view} from '../src/september/hand.ts'
import {contact,release,retrieve} from '../src/september/reach.ts'

const far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const see=t=>{
  const p=retrieve(t),pose=handPose(t)
  return bones(pose).fingers.map(line=>line.map(view(p.wrist,p.roll,pose.turn,pose.droop)))
}
test('The humanoid’s fingers keep their number and length',()=>{
  for(let t=167;t<176;t+=1/30){
    const {fingers,thumb}=bones(handPose(t))
    assert.equal(fingers.length,4);assert.equal(thumb.length,4)
    fingers.forEach((line,i)=>segments[i].forEach((length,j)=>assert.ok(Math.abs(far(line[j],line[j+1])-length)<1e-9)))
    ;[5.3,4.6,3.7].forEach((length,j)=>assert.ok(Math.abs(far(thumb[j],thumb[j+1])-length)<1e-9))
  }
})
test('The fingers close one by one before the carton moves, and let go one by one',()=>{
  for(let i=0;i<4;i++){
    assert.ok(holdAt(i)[1]<=contact+.01&&letGo(i)[1]<=release+.05)
    if(i)assert.ok(holdAt(i)[0]>holdAt(i-1)[0]&&letGo(i)[0]<letGo(i-1)[0])
  }
  // While he holds it, all four fingertips lie on the front of the carton.
  const {carton}=retrieve(171)
  for(const line of see(171)){
    const [x,y]=line[3]
    assert.ok(x>carton[0]-4&&x<carton[0]+11&&y>carton[1]-12&&y<carton[1]+14)
  }
})
test('The hand moves without a jump and hangs after the drop',()=>{
  let last=see(167.3)
  for(let t=167.3;t<176;t+=1/60){
    const next=see(t)
    next.forEach((line,i)=>line.forEach((p,j)=>assert.ok(far(p.slice(0,2),last[i][j].slice(0,2))<3.2,'finger '+i+' at '+t)))
    last=next
  }
  for(const line of see(173.1))assert.ok(line[3][1]>line[0][1]+4,'the fingertips hang below the knuckles')
  assert.equal(knuckles.length,4)
})
