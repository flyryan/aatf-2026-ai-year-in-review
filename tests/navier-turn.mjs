import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {portraitSheet} from '../src/september/pose.ts'

async function sheet(name,{cols,rows,tile}){
  const {data,info}=await sharp('public/september/'+name+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height],[cols*tile,rows*tile])
  const offset=(i,x,y)=>4*((tile*Math.floor(i/cols)+y)*info.width+tile*(i%cols)+x)
  return {offset,data}
}

// Check the delivered pixels. A correctly ordered atlas can still contain
// one distorted drawing or a mouth that jumps between two source views.
test('the muzzle sweeps continuously from front to profile across all head angles',async()=>{
  const {cols,rows,tile}=portraitSheet
  const {offset,data:rgba}=await sheet('portrait',portraitSheet)
  let previous
  for(let i=0;i<cols*rows;i++){
    let area=0,xSum=0,tongue=0
    for(let y=0;y<tile;y++){
      for(let x=0;x<tile;x++){
        const p=offset(i,x,y)
        if(rgba[p+3]<128)continue
        area++
        // His pink tongue is the only red shape below the nose.
        if(y>tile*.78&&rgba[p]>100&&rgba[p]-rgba[p+1]>45&&rgba[p+2]<rgba[p+1]+9){
          xSum+=x
          tongue++
        }
      }
    }
    assert.ok(tongue>20,'smile disappeared at '+i)
    const x=xSum/tongue
    if(i===0)assert.ok(Math.abs(x/tile-.5)<.02)
    if(previous){
      assert.ok(Math.abs(area/previous.area-1)<.011,'silhouette popped at '+i)
      assert.ok(Math.abs(x-previous.x)<2.5,'mouth jumped at '+i)
    }
    previous={area,x}
  }
  assert.ok(previous.x/tile<.32)
})
