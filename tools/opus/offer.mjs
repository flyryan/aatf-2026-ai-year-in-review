// Skunky holds the pencil out in his left paw, the one he writes with. Only the
// arms come from the newer painting; face, scarf and tail stay the drawing his
// closed eyes were painted for (blink.mjs). reach.py then gives him the arm that
// reaches. node tools/opus/offer.mjs
import sharp from 'sharp'
const N=1500,read=name=>sharp(`working/masters/${name}.png`).resize(N,N).ensureAlpha().raw().toBuffer()
const [body,arms]=await Promise.all(['opus-offer-b','opus-offer-c'].map(read)),map=Buffer.alloc(N*N)
// Where the two differ below his chin. The newer sheet is a redrawing, so it
// is a hair off everywhere: small differences do not count.
for(let i=Math.round(N*.47)*N;i<N*N;i++){
  const p=body[i*4+3]/255,q=arms[i*4+3]/255
  let far=Math.abs(body[i*4+3]-arms[i*4+3]);for(let j=0;j<3;j++)far+=Math.abs(body[i*4+j]*p-arms[i*4+j]*q)
  if(far>60)map[i]=255
}
// sharp takes each kind of step once per call, in an order of its own.
const step=(b,f)=>f(sharp(b,{raw:{width:N,height:N,channels:1}})).extractChannel(0).raw().toBuffer()
let mask=await step(await step(map,s=>s.median(5)),s=>s.blur(12));mask=mask.map(v=>v>14?255:0)
// What the arms enclose belongs to them.
const outside=new Uint8Array(N*N),next=[0];outside[0]=1
while(next.length){
  const i=next.pop(),x=i%N
  for(const j of [x?i-1:-1,x<N-1?i+1:-1,i-N,i+N])if(j>=0&&j<N*N&&!outside[j]&&!mask[j]){outside[j]=1;next.push(j)}
}
mask=await step(mask.map((v,i)=>outside[i]?0:255),s=>s.blur(4))
const out=Buffer.alloc(N*N*4)
for(let i=0;i<N*N;i++){
  const k=mask[i]/255,p=body[i*4+3]/255*(1-k),q=arms[i*4+3]/255*k,a=p+q
  if(a)for(let j=0;j<3;j++)out[i*4+j]=Math.round((body[i*4+j]*p+arms[i*4+j]*q)/a)
  out[i*4+3]=Math.round(a*255)
}
await sharp(out,{raw:{width:N,height:N,channels:4}}).png().toFile('working/masters/opus-offer.png')
console.log((100*mask.filter(v=>v).length/N/N).toFixed(1)+'% of the drawing is new')
