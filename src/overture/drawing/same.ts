// Whether the drawing has come out as the film's own picture.
//
// A card may round the rim of a shape a little differently the second time. Such a dot still lies
// between the colours right beside it, in both pictures. Where a stroke is missing, or lies
// somewhere else, one of the two pictures has a colour there that the other has nowhere near.
type Dots=Uint8ClampedArray
export type Read=(top:number,rows:number)=>Dots

// `far` is a difference that counts at all, `most` the greatest one a rim may have.
const far=24,most=128,give=8
function near(p:Dots,width:number,rows:number,x:number,y:number,k:number,v:number){
  let low=255,high=0
  for(let j=Math.max(0,y-1);j<=Math.min(rows-1,y+1);j++)for(let i=Math.max(0,x-1);i<=Math.min(width-1,x+1);i++){
    const n=p[(j*width+i)*4+k];if(n<low)low=n;if(n>high)high=n
  }
  return v>=low-give&&v<=high+give
}
export function compare(a:Read,b:Read,width:number,height:number,strip=256){
  let values=0,rims=0,strays=0
  // In strips, for a tablet has little room for two whole pictures more. Each has the rows next to it.
  for(let y=0;y<height;y+=strip){
    const top=Math.max(0,y-1),end=Math.min(height,y+strip),rows=Math.min(height,end+1)-top,p=a(top,rows),q=b(top,rows)
    for(let j=y-top;j<end-top;j++)for(let x=0;x<width;x++){
      const i=(j*width+x)*4;let worst=0
      for(let k=0;k<3;k++){const d=Math.abs(p[i+k]-q[i+k]);if(d>far)values++;if(d>worst)worst=d}
      if(worst<=far)continue
      let rim=worst<=most
      for(let k=0;rim&&k<3;k++)rim=near(p,width,rows,x,j,k,q[i+k])&&near(q,width,rows,x,j,k,p[i+k])
      if(rim)rims++
      else strays++
    }
  }
  return {values,rims,strays}
}
// A few dots may differ in any way. More may only if they are rims, and next to nothing else. Rims
// grow with the side of a picture, not with all of it.
export function same(a:Read,b:Read,width:number,height:number,strip?:number){
  const {values,rims,strays}=compare(a,b,width,height,strip),dots=width*height
  return values<dots/20000||rims<Math.sqrt(dots)*.75&&strays<dots/200000
}
