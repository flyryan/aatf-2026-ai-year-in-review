import assert from 'node:assert/strict'
import test from 'node:test'
import {whole} from '../src/stage/whole.ts'

test('two points with nothing in them, in opposite corners, whatever is set on the canvas',()=>{
  const plain={globalAlpha:1,globalCompositeOperation:'source-over',shadowColor:'#0000',fillStyle:'#000',moved:false}
  const old=[],drawn=[]
  const c={...plain,canvas:{width:1920,height:1080},globalAlpha:.3,globalCompositeOperation:'multiply',shadowColor:'#000',fillStyle:'#fff',moved:true,
    save(){old.push(Object.fromEntries(Object.keys(plain).map(k=>[k,this[k]])))},restore(){Object.assign(this,old.pop())},resetTransform(){this.moved=false},
    fillRect(...at){drawn.push({at,alpha:this.globalAlpha,how:this.globalCompositeOperation,shadow:this.shadowColor,color:this.fillStyle,moved:this.moved})}}
  whole(c)
  assert.deepEqual(drawn.map(p=>p.at),[[0,0,1,1],[1919,1079,1,1]])
  // Black added to the picture is the same picture.
  for(const p of drawn)assert.deepEqual([p.alpha,p.how,p.shadow,p.color,p.moved],[1,'lighter','#0000','#00000001',false])
  assert.equal(old.length,0);assert.deepEqual([c.globalAlpha,c.globalCompositeOperation,c.fillStyle,c.moved],[.3,'multiply','#fff',true])
})
