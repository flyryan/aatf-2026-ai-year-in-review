// Keep the largest connected foreground and its exact antialiased boundary.
// The cutouts all have one subject. Sporadic stray alpha outside the silhouette
// would otherwise move with the character or the machinery.
export function matte(data,w,h){
  const n=w*h, ids=new Int32Array(n),q=new Int32Array(n)
  let id=0,biggest=0,selected=0
  for(let i=0;i<n;i++){
    if(ids[i]||data[i*4+3]<48)continue
    id++;let len=1
    ids[i]=id;q[0]=i
    const add=k=>{
      if(k>=0&&k<n&&ids[k]===0&&data[k*4+3]>=48){
        q[len++]=k;ids[k]=id
      }
    }
    for(let j=0;j<len;j++){
      const k=q[j]
      if(k%w!==0){add(k-1);add(k-1-w);add(k-1+w)}
      if(k%w!==w-1){add(k+1);add(k+1-w);add(k+1+w)}
      add(k-w);add(k+w)
    }
    if(len>biggest){biggest=len;selected=id}
  }
  if(biggest<n*.07)throw Error('Unrecognized silhouette')
  const edge=new Uint8Array(n)
  for(let i=0;i<n;i++)if(ids[i]===selected){
    for(let y=-1;y<=1;y++){
      const p=i+y*w;edge[p-1]=edge[p]=edge[p+1]=1
    }
  }
  for(let i=0;i<n;i++)if(!edge[i])data[i*4+3]=0
}
