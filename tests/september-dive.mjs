import test from 'node:test'
import assert from 'node:assert/strict'

const gradient={addColorStop(){}}
// A canvas that draws nothing but knows where everything goes.
function pen(canvas,seen){
  const kept=[],o={globalAlpha:1,canvas,matrix:[1,0,0,1,0,0]}
  const by=(a,b,c,d,e,f)=>{const [A,B,C,D,E,F]=o.matrix;o.matrix=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]}
  const known={
    save:()=>kept.push({...o}),restore:()=>Object.assign(o,kept.pop()),
    translate:(x,y)=>by(1,0,0,1,x,y),scale:(x,y)=>by(x,0,0,y,0,0),transform:by,
    rotate:a=>by(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0),
    setTransform:(...m)=>{o.matrix=m},
    getTransform:()=>{const [a,b,c,d,e,f]=o.matrix;return {a,b,c,d,e,f,transformPoint:p=>({x:a*p.x+c*p.y+e,y:b*p.x+d*p.y+f})}}
  }
  return new Proxy(o,{get:(_,k)=>k in o?o[k]:(...a)=>{seen?.(k,a,o.matrix);return known[k]?known[k](...a):k.startsWith('create')?gradient:undefined}})
}
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
globalThis.DOMPoint=class{constructor(x,y){this.x=x;this.y=y}}
const {Studio}=await import('../src/overture/studio.ts')
const {center,current,desk}=await import('../src/september/entrance.ts')
globalThis.document={createElement:()=>{const el={width:0,height:0};el.getContext=()=>pen(el);return el}}

// Everything the viewer sees through the cup during the dive has to be water.
const shapes=[[2129,1198],[1920,1080],[1180,820],[960,360],[600,512],[512,554],[1198,2129],[390,844],[320,794]]
for(const water of [{},undefined])test(`the ${water?'water':'plain blue'} covers the opening of the cup in every frame of the dive, upright and on a narrow phone too`,()=>{
  const paints=new Proxy({},{get:()=>({complete:true,naturalWidth:9,naturalHeight:9,width:9,height:9})})
  const room=new Studio(paints,{deskSheet(){}})
  for(const [w,h] of shapes)for(let t=2.87;t<5.12;t+=1/60){
    let opening,inside=false
    const drawn=[]
    const c=pen({width:w,height:h},(k,a,[A,,,D,E,F])=>{
      if(k==='ellipse'&&a[1]===58&&a[2]===55.4)opening=[E,F+58*D,55.4*A,9.29*D]
      if(!inside||(water?a[0]!==water:k!=='fillRect'||drawn.length))return
      const [x,y,wide,high]=water?a.slice(1):a
      drawn.push([Math.min(A*x+E,A*(x+wide)+E),Math.min(D*y+F,D*(y+high)+F),Math.max(A*x+E,A*(x+wide)+E),Math.max(D*y+F,D*(y+high)+F),A>0&&D>0])
    })
    desk(c,w,h,room,t,false,(...past)=>{inside=true;current(c,w,h,t,water,...past);inside=false})
    const [x,y,rx,ry]=opening
    for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){
      const px=Math.max(0,x-rx)+(Math.min(w,x+rx)-Math.max(0,x-rx))*i/40,py=Math.max(0,y-ry)+(Math.min(h,y+ry)-Math.max(0,y-ry))*j/40
      if(((px-x)/rx)**2+((py-y)/ry)**2>1)continue
      assert.ok(drawn.some(([l,u,r,b])=>px>=l-.01&&px<=r+.01&&py>=u-.01&&py<=b+.01),`${w}x${h} at ${t.toFixed(2)}: bare at ${px.toFixed()}, ${py.toFixed()}`)
    }
    // The picture itself lies on top, so nothing but the bare part changes.
    assert.ok(drawn.at(-1)[4]&&drawn.slice(0,-1).every(q=>!q[4]))
    // Only the end of the dive needs the mirror image.
    if(t<3.9)assert.equal(drawn.length,1)
  }
})

test('the lit near side of the glass is dark before it leaves at the bottom of the picture',()=>{
  const paints=new Proxy({},{get:()=>({complete:true,naturalWidth:9,naturalHeight:9,width:9,height:9})})
  const room=new Studio(paints,{deskSheet(){}})
  for(const [w,h] of shapes)for(let t=4.1;t<5.12;t+=1/60){
    let near,shade=0
    const c=pen({width:w,height:h},(k,a,[A,,,D,,F])=>{
      if(k==='ellipse'&&a[1]===58&&a[2]===55.4)near=(F+67.29*D)/h
      if(k==='fillRect'&&a[0]===-70&&a[1]===58)shade=c.globalAlpha
    })
    desk(c,w,h,room,t,false,()=>{})
    if(near>.9&&near<1)assert.equal(shade,1,`${w}x${h} at ${t.toFixed(2)}: ${shade}`)
  }
})
