// Which moments get a picture. A fixed interval would waste pictures on a
// still shot and smear a fast one, so the film decides. It is sketched four
// times a second, and the stretch is divided where that costs the least: every
// sketch pays for how far it is from the picture that will stand for it, and
// every picture has a price. A new scene therefore starts a new picture.
export const step=.25,longest=4,price=50,slack=.6
const distance=(a,b)=>{
  let sum=0
  for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i])
  return sum/a.length
}
const tidy=t=>Number(t.toFixed(4))

export async function choose({from,to,cues,sketch}){
  // Sample the middle of each quarter second, never the frame on a cut.
  const n=Math.round((to-from)/step),times=Array.from({length:n},(_,i)=>tidy(from+(i+.5)*step))
  const film=await sketch(times),most=Math.round(longest/step)
  const apart=film.map((f,i)=>Array.from({length:Math.min(most,n-i)},(_,k)=>k?distance(f,film[i+k]):0))
  const between=(i,j)=>i<j?apart[i][j-i]:apart[j][i-j]
  const barred=(a,b)=>cues.some(c=>times[a]<c-slack&&times[b]>c+slack)
  const best=[{cost:0}]
  for(let end=1;end<=n;end++){
    best[end]={cost:Infinity}
    for(let start=end-1;start>=0&&end-start<=most;start--){
      // A new description always starts a new picture close to it.
      if(barred(start,end-1))break
      for(let shown=start;shown<end;shown++){
        let cost=best[start].cost+price
        for(let i=start;i<end&&cost<best[end].cost;i++)cost+=between(shown,i)
        if(cost<best[end].cost)best[end]={cost,start,shown}
      }
    }
  }
  const runs=[]
  for(let end=n;end>0;end=best[end].start)runs.unshift({...best[end],end})

  // Find the exact moment between two sketches where the film stops looking
  // like one picture and starts looking like the next.
  const edges=runs.slice(1).map((run,i)=>({low:times[run.start-1],high:times[run.start],before:film[runs[i].shown],after:film[run.shown]}))
  for(let round=0;round<7;round++){
    const frames=await sketch(edges.map(e=>(e.low+e.high)/2))
    edges.forEach((e,i)=>{
      const later=distance(frames[i],e.after)<distance(frames[i],e.before)
      e[later?'high':'low']=(e.low+e.high)/2
    })
  }
  return runs.map((run,i)=>{
    const edge=edges[i-1]
    // A cut has an exact time in the cue table. Keep that one.
    const start=!edge?from:cues.find(c=>c>edge.low-.004&&c<edge.high+.004)??edge.high
    return {from:tidy(start),shown:times[run.shown]}
  })
}
