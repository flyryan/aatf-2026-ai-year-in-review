// A scene that stays a little longer in one place, for something more to read. Its
// own seconds go on at their usual pace up to `from`, nearly stand, and have
// caught up by `to`. After that they are `more` behind the station's clock. The
// change of pace takes `soft` seconds, so that no camera stops with a jolt.
export function linger(from:number,to:number,more:number,soft=.4){
  const all=to-from+more,slow=(to-from-soft)/(all-soft)
  if(!(slow>0&&slow<1))throw Error('Too little room to slow down in')
  // How far a pace gets that falls from 1 to `slow` within `soft` seconds
  const fall=(x:number)=>{const u=x/soft;return x-(1-slow)*soft*(u**3-u**4/2)}
  const edge=fall(soft)
  return (t:number)=>{
    const x=t-from
    if(x<=0)return t
    if(x>=all)return t-more
    if(x<soft)return from+fall(x)
    if(x>all-soft)return to-fall(all-x)
    return from+edge+slow*(x-soft)
  }
}
