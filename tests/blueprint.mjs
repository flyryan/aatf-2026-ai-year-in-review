import test from 'node:test'
import assert from 'node:assert/strict'
import {compass} from '../src/may/compass.ts'

const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]
// A pen that keeps its transform like a canvas does, and tells what it draws.
function pen(canvas,seen){
  let m=[1,0,0,1,0,0]
  const kept=[],turn=n=>{m=times(m,n)}
  return new Proxy({globalAlpha:1,canvas,shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,
    save(){kept.push(m)},restore(){m=kept.pop()},
    translate(x,y){turn([1,0,0,1,x,y])},scale(x,y){turn([x,0,0,y,0,0])},transform(...n){turn(n)},
    rotate(r){turn([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0])},
    setTransform(...n){m=n},getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},
    drawImage(image,x,y){seen(image,times(m,[1,0,0,1,x,y]),this)}
  },{get:(o,k)=>k in o?o[k]:()=>k.startsWith('create')?{addColorStop(){}}:undefined})
}

// Drawn live, this shadow left stripes on the desk in Chrome on some cards.
test('The blueprint’s shadow is blurred once for each shape, outside the graphics card, and lies where a live one would',t=>{
  const previous={document:globalThis.document,Path2D:globalThis.Path2D}
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  globalThis.Path2D=class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){}}
  const board={},sheets=new Map()
  globalThis.document={createElement:()=>{
    const canvas={getContext:(kind,options)=>pen(canvas,(image,m,c)=>{
      if(image===board)sheets.set(canvas,{m:times([1,0,0,1,c.shadowOffsetX,c.shadowOffsetY],m),blur:c.shadowBlur,options})
    })}
    return canvas
  }}
  const character=Object.fromEntries(['head','tail','torso'].map(name=>[name,{}]))
  const art={character,cheek:{},study:{},walnut:{},grasp:{},board}
  for(const [w,h] of [[1920,1080],[1170,2532],[3840,2160]]){
    let blurred=0,frames=0
    for(let at=0;at<14;at+=1/30){
      let cast,flat,name=w+'x'+h+' at '+at.toFixed(2);const before=sheets.size
      compass(pen({width:w,height:h},(image,m,c)=>{
        assert.equal(c.shadowBlur,0,name)
        if(sheets.has(image)){assert.ok(!flat,name);cast={image,m}}
        if(image===board)flat=m
      }),w,h,at,false,art)
      frames++;blurred+=sheets.size-before
      assert.ok(cast&&flat,name)
      const {m,blur,options}=sheets.get(cast.image)
      assert.equal(options?.willReadFrequently,true)
      // Its outline is the board's own, five pixels left and nine down.
      const lies=times(cast.m,m)
      for(const [i,v] of flat.entries())assert.ok(Math.abs(lies[i]-v-(i===4?-5:i===5?9:0))<.01,name+': '+lies+' for '+flat)
      // As soft as a live blur of 15 pixels, in every direction.
      for(let turn=0;turn<Math.PI;turn+=.1){
        const [a,b,c,d]=cast.m,x=Math.cos(turn),y=Math.sin(turn),soft=blur*Math.hypot(a*x+c*y,b*x+d*y)
        assert.ok(Math.abs(soft/15-1)<.08,name+': '+soft.toFixed(2))
      }
    }
    assert.ok(blurred<25,blurred+' sheets in '+frames+' pictures')
  }
})
