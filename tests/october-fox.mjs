import test from 'node:test'
import assert from 'node:assert/strict'

Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
globalThis.Path2D??=class{addPath(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} ellipse(){} closePath(){}}
const {fox}=await import('../src/october/genie.ts')
const {throughLeaf}=await import('../src/october/postcard.ts')
const {leaf,edgeOn,arrival}=await import('../src/october/leaf.ts')

const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]
const put=([a,b,c,d,e,f],[x,y])=>[a*x+c*y+e,b*x+d*y+f]
// A pen that only remembers where each picture went.
function pen(){
  let m=[1,0,0,1,0,0]
  const kept=[],drawn=[],turn=n=>{m=times(m,n)}
  return new Proxy({drawn,save(){kept.push(m)},restore(){m=kept.pop()},
    translate(x,y){turn([1,0,0,1,x,y])},scale(x,y){turn([x,0,0,y,0,0])},transform(...n){turn(n)},
    rotate(r){turn([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0])},
    drawImage(image,...n){drawn.push({image,m,n})}
  },{get:(o,k)=>k in o?o[k]:()=>k.startsWith?.('create')?{addColorStop(){}}:undefined})
}

// The drawing is 820 wide and 820 high, and cut into four parts. Each joint lies under
// fur or the scarf, which hide a hundredth of the drawing's height, the paw's a little more.
const joints={tail:[[498,647],.01],leg:[[202,555],12],head:[[246,350],9]}
test('the fox holds together: neck, shoulder and rump stay where they are drawn, from the page turn to the next story',()=>{
  for(let t=172;t<=181;t+=.02){
    const c=pen();fox(c,{},t)
    const [tail,leg,body,head]=c.drawn.map(d=>d.m),scale=Math.hypot(body[0],body[1])
    assert.equal(c.drawn.length,4)
    for(const [name,part] of Object.entries({tail,leg,head})){
      const [at,slack]=joints[name],p=put(part,at),q=put(body,at)
      assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])/scale<=slack,name+' at '+t.toFixed(2)+': '+Math.hypot(p[0]-q[0],p[1]-q[1])/scale)
      // Turned only, never stretched.
      assert.ok(Math.abs(Math.hypot(part[0],part[1])-scale)+Math.abs(Math.hypot(part[2],part[3])-scale)<1e-9)
    }
  }
})

test('the meadow on the turning page is never drawn taller or wider than it is, and arrives without a jump',()=>{
  for(const [w,h] of [[1920,1080],[1440,1080],[1080,1920],[2160,1000],[2296,1430]]){
    const canvas={width:w,height:h}
    for(let t=edgeOn+.01;t<arrival;t+=.02){
      const c=pen(),{ratio}=leaf(w,h,t);throughLeaf(c,{canvas},w,h,t)
      for(const {m,n:[x,y,wide,high,X,Y,W,H]} of c.drawn){
        assert.ok(x>=0&&y>=0&&x+wide<=w+1e-6&&y+high<=h+1e-6,w+'x'+h+' at '+t.toFixed(2)+' asks for more than there is')
        if(t<173.11)continue
        // Flat towards us by now: every point lies where it will lie when the page is gone.
        for(const [p,q] of [[[x,y],[X,Y]],[[x+wide,y+high],[X+W,Y+H]]]){
          const at=put(m,q)
          assert.ok(Math.hypot(at[0]-p[0],at[1]-p[1])<1e-6&&ratio===1,w+'x'+h+' at '+t.toFixed(2))
        }
      }
    }
  }
})
