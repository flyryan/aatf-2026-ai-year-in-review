import test from 'node:test'
import assert from 'node:assert/strict'
import {worktop} from '../src/may/desk.ts'
import {benchCamera} from '../src/may/compass.ts'
import {lens} from '../src/march/camera.ts'

const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]
// A pen that tells where each piece of the desk lands, and what it is cut to.
function pen(alpha){
  let m=[1,0,0,1,0,0],cut,path
  const kept=[],pieces=[],turn=n=>{m=times(m,n)}
  const box=(x,y,w,h)=>{const n=times(m,[w,0,0,h,x,y]);return [Math.min(n[4],n[4]+n[0]),Math.min(n[5],n[5]+n[3]),Math.max(n[4],n[4]+n[0]),Math.max(n[5],n[5]+n[3])]}
  return {pieces,globalAlpha:alpha,
    save(){kept.push([m,cut])},restore(){[m,cut]=kept.pop()},
    translate(x,y){turn([1,0,0,1,x,y])},scale(x,y){turn([x,0,0,y,0,0])},
    setTransform(...n){m=typeof n[0]==='object'?[n[0].a,n[0].b,n[0].c,n[0].d,n[0].e,n[0].f]:n},
    getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},
    beginPath(){path=undefined},rect(...n){path=box(...n)},clip(){cut=path},
    drawImage(_,...n){pieces.push({at:box(...n),cut})}
  }
}

// Overlapping pieces showed a light line across the desk while it faded in.
test('While May’s desk fades in, its pieces cover every pixel exactly once',()=>{
  for(const [w,h] of [[1920,1080],[1170,2532],[780,1688],[2520,1080],[3840,2160],[1024,1366]]){
    for(let t=4.16;t<6.1;t+=.02){
      const c=pen(.5),{frame}=benchCamera(w,h,t),name=w+'x'+h+' at '+t.toFixed(2)
      lens(c,frame);worktop(c,{},frame)
      let covered=0
      for(const [i,{at,cut}] of c.pieces.entries()){
        assert.ok(cut?.every(Number.isInteger),name+': cut at '+cut)
        // The piece reaches past its cut, so no pixel is left half empty.
        assert.ok(at[0]<=cut[0]&&at[1]<=cut[1]&&at[2]>=cut[2]&&at[3]>=cut[3],name+': '+at+' in '+cut)
        for(const {cut:b} of c.pieces.slice(i+1))assert.ok(cut[2]<=b[0]||b[2]<=cut[0]||cut[3]<=b[1]||b[3]<=cut[1],name+': '+cut+' over '+b)
        covered+=Math.max(0,Math.min(w,cut[2])-Math.max(0,cut[0]))*Math.max(0,Math.min(h,cut[3])-Math.max(0,cut[1]))
      }
      assert.equal(covered,w*h,name)
    }
  }
})

test('May’s solid desk is drawn without cuts',()=>{
  const c=pen(1),{frame}=benchCamera(1170,2532,7)
  lens(c,frame);worktop(c,{},frame)
  assert.ok(c.pieces.length>1&&c.pieces.every(p=>!p.cut))
})
