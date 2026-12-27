// The Thames below the painted city (src/september/riverside.ts). Never calls a model.
//   node art/september/tide.mjs [--proof file.png]
// September's river is one painting of the far city, with its water painted from high up. What stands
// in that water has waterlines of its own: the quays, the bridge, the pier, the ship, the boats.
// Here each is mirrored at its own line, back to front, so that every reflection touches its thing.
// The file holds two strips of the painting's own columns: where the painting shows water (white),
// and what that water mirrors.
import sharp from 'sharp'
import {layout,far} from '../../src/september/tide.ts'
const {width:W,height:H,top,shore,rows,guard,mirror}=layout
const {data:S}=await sharp('working/masters/september-river.png').resize(W,H).removeAlpha().raw().toBuffer({resolveWithObject:true})

const sat=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k
// A line through points, and level beyond its ends.
const line=points=>x=>{
  let i=points.findIndex(p=>p[0]>=x)
  if(i<0)return points.at(-1)[1]
  if(!i)return points[0][1]
  const [a,b]=points[i-1],[c,d]=points[i]
  return mix(b,d,(x-a)/(c-a))
}
const inside=(p,x,y)=>{
  let is=false
  for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])is=!is
  return is
}
// Where the water starts at the foot of both quays and of the far bank under the bridge.
const foot=[[0,842],[63,838],[195,826],[316,814],[474,801],[590,795.5],[660,788.6],[741,783],[817,775.8],[878,769],[898,768],
  [904,765],[915,762],[925,757],[960,752],[1020,749],[1096,748],[1129,745.7],[1151,743.6],[1166,743],[1218,744],[1263,746],[1279,748],[1303,750],
  [1344,753.6],[1357,757.7],[1401,763.5],[1511,764],[1551,770],[1594,777.4],[1656,788],[1777,818],[1961,852],[2060,849.5]]
const box=(a,b,y,z)=>[[a,y],[b,y],[b,z],[a,z]]
// From the back to the front: shapes in the painting, and the line each meets the water on.
const things=[
  {name:'bridge',line:[[0,753.7]],shapes:[[[1083,725],[1249,722.5],[1358,725],[1358,733],[1337,732.4],[1309,734.3],[1291,738],[1279,741],[1278.5,753.7],[1263,753.7],[1262,741],
    [1251,738],[1234,733.3],[1217,731.4],[1200,732.4],[1180,736.5],[1166,740.5],[1165.5,753.7],[1152,753.7],[1151,740.7],[1137,736.4],[1113,733.6],[1083,734]]]},
  {name:'launch',line:[[0,765.6]],shapes:[[[1315,757],[1322,756],[1329,752.5],[1341,752.5],[1350,757],[1353,760],[1352,766],[1322,765.4],[1314.5,761.5]]]},
  {name:'pier',line:[[0,776.5]],shapes:[[[896,738],[912,734],[930,736],[932,743.5],[960,746.5],[1012,753],[1006,763.5],[1000,763],[945,758],[896,754]],
    box(896,901,740,776.5),box(903,906,750,775.5),box(907,909,750,769),box(911,915,750,769),box(919,922.3,750,776),box(923.3,926.3,750,776),box(931.4,936,750,777),box(939.8,943,750,777.5),box(1001.6,1004,755,777.5)]},
  {name:'ferry',line:[[0,780.3]],shapes:[[[1450,757],[1452,756],[1463,745.4],[1471,750],[1483,755.4],[1491.5,768.5],[1494.3,774.6],[1490,781],[1457,780]]]},
  {name:'cruiser',line:[[1406,781],[1427,784],[1459,784.5]],shapes:[[[1405.6,769],[1409,757.7],[1421.5,755],[1422,738.5],[1429,738.5],[1431,747.7],[1441.5,749],[1442,756],[1448,756],[1458.6,773],[1452,784.4],[1428,784],[1409,779],[1405.6,774]]]},
  {name:'ship',line:[[1003,781],[1012,783],[1051,783.4],[1075,779],[1092,773.4],[1098,771]],shapes:[[[1004.5,762.5],[1012,783.2],[1051,783.6],[1075,779.2],[1093,773.4],[1098.4,763],[1094.5,745],
    [1086,741],[1082,735],[1083,706],[1080,690.5],[1070,690],[1069,685.5],[1061,680],[1055,682],[1055,688],[1048,688],[1048,695.6],[1055,696],[1054,707.5],[1042.5,735],[1033,737.5],[1033,725],[1029,725],[1029,740],[1015.6,744],[1013,752.5]]]},
  {name:'yacht',line:[[798,807.4],[826,805.2],[838,803.6],[865,797]],shapes:[[[797.4,802],[804,801],[803.6,796],[816,786],[829,780.6],[844,779.6],[848,785.4],[857,787.6],[865.4,789],[863,796.4],[838.5,803.6],[826,805.2],[808,807.4],[797.4,807.4]]]},
  {name:'tour boat',line:[[603,817],[650,816.4],[684,813.4],[730,800]],shapes:[[[603,804.6],[617,804.6],[622,794.4],[638.5,785.2],[658,782.2],[682,783],[685,787.6],[717,786.6],[722,793.6],[728,792],[730.6,796],[723,803.4],[684,813.4],[650.6,816.6],[609.7,817],[603,808]]]},
  {name:'landing stage',line:[[1494,807],[1537,829],[1610,832],[1629,832]],shapes:[[[1493.6,797],[1500,786],[1511.5,786],[1511.5,747.7],[1520,747.7],[1521,786],[1537.7,786],[1537.7,753],[1547,753],[1547.7,796],[1563,797.7],[1564,786],
    [1595.5,777.7],[1595.5,741.5],[1609,741.5],[1610,774.6],[1629,769],[1629,832],[1601.5,832.4],[1538.5,829],[1493.6,807.4]]]}]

// How much of a pixel lies in a shape: sixteen points of it.
const cover=(shapes,x,y)=>{
  let n=0
  for(let i=0;i<16;i++)if(shapes.some(p=>inside(p,x+(i%4+.5)/4,y+((i>>2)+.5)/4)))n++
  return n/16
}
const read=(x,y,to)=>{
  x=Math.min(W-1,Math.max(0,x));y=Math.min(H-1.001,Math.max(0,y))
  const j=Math.floor(y),f=y-j,a=(j*W+x)*3,b=a+W*3
  for(let i=0;i<3;i++)to[i]=mix(S[a+i],S[b+i],f)
}
// The quays' line, without its corners: a street must not tear in the water.
const raw=Array.from({length:W},(_,x)=>line(foot)(x)),shoreline=raw.map((_,x)=>{
  let sum=0,all=0
  for(let i=-42;i<=42;i++){const k=Math.exp(-i*i/392);sum+=k*raw[Math.min(W-1,Math.max(0,x+i))];all+=k}
  return sum/all
})

const R=new Float32Array(W*mirror*3),deep=new Float32Array(W*mirror),px=[0,0,0]
for(let j=0;j<mirror;j++)for(let x=0,y=top+j;x<W;x++){
  const w=far(shoreline[x],y),o=(j*W+x)*3
  read(x,Math.min(w-1,2*w-y),px)
  R.set(px,o);deep[j*W+x]=Math.max(0,y-w)
}
for(const {line:l,shapes} of things){
  const at=line(l),all=shapes.flat(),[x0,x1]=[Math.floor(Math.min(...all.map(p=>p[0]))),Math.ceil(Math.max(...all.map(p=>p[0])))],y0=Math.min(...all.map(p=>p[1]))
  for(let x=x0;x<=x1;x++){
    const w=at(x+.5)
    // Under the thing itself its foot goes on, so that a ripple never finds a gap there.
    for(let y=Math.max(top,Math.floor(w-12));y<=2*w-y0+1;y++){
      const from=y+.5<w?w-1.2:2*w-y-1,a=cover(shapes,x,Math.min(from,w-1.2)),o=((y-top)*W+x)
      if(!a)continue
      read(x,Math.min(from,w-1.2),px)
      for(let i=0;i<3;i++)R[o*3+i]=mix(R[o*3+i],px[i],a)
      deep[o]=mix(deep[o],Math.max(0,y-w),a)
    }
  }
}
// The further below its line, the softer, and most of all up and down.
const soft=new Float32Array(R.length)
for(const [dx,dy,first,grows] of [[0,1,.55,.03],[1,0,.35,.008]]){
  soft.set(R)
  for(let j=0;j<mirror;j++)for(let x=0;x<W;x++){
    const s=Math.min(6.5,first+grows*deep[j*W+x]),n=Math.ceil(2.5*s);let all=0,r=0,g=0,b=0
    for(let i=-n;i<=n;i++){
      const k=Math.exp(-i*i/(2*s*s)),o=(Math.min(mirror-1,Math.max(0,j+i*dy))*W+Math.min(W-1,Math.max(0,x+i*dx)))*3
      r+=k*soft[o];g+=k*soft[o+1];b+=k*soft[o+2];all+=k
    }
    const o=(j*W+x)*3;R[o]=r/all;R[o+1]=g/all;R[o+2]=b/all
  }
}

const out=Buffer.alloc(W*rows*3),shapes=things.flatMap(t=>t.shapes),water=line(foot)
for(let j=0;j<rows;j++)for(let x=0;x<W;x++){
  const o=(j*W+x)*3
  if(j<shore+guard/2){
    const y=top+Math.min(j,shore-1),w=sat(y+.5-water(x+.5)+.5)*(1-(y<835?cover(shapes,x,y):0))
    out.fill(Math.round(255*w),o,o+3)
  }else for(let i=0;i<3;i++)out[o+i]=Math.round(sat(R[(Math.max(0,j-shore-guard)*W+x)*3+i]/255)*255)
}
const picture=()=>sharp(out,{raw:{width:W,height:rows,channels:3}})
const webp=await picture().webp({quality:86,effort:6}).toFile('public/september/tide.webp')
const avif=await picture().avif({quality:70,effort:6,chromaSubsampling:'4:4:4'}).toFile('public/september/tide.avif')
console.log(W,rows,webp.size,avif.size)
// The painting with this water in it, still, to look at.
const proof=process.argv.indexOf('--proof')
if(proof>0){
  const all=Buffer.from(S.subarray(0,W*(top+mirror)*3>S.length?S.length:W*(top+mirror)*3)),n=Math.min(mirror,H-top)
  for(let j=0;j<n;j++)for(let x=0;x<W;x++){
    const o=((top+j)*W+x)*3,m=j<shore?out[(j*W+x)*3]/255:1
    for(let i=0;i<3;i++)all[o+i]=mix(all[o+i],R[(j*W+x)*3+i],m)
  }
  await sharp(all.subarray(0,W*H*3),{raw:{width:W,height:Math.min(H,top+n),channels:3}}).png().toFile(process.argv[proof+1])
}
