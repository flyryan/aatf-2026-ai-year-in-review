// A laptop that can't keep up gets a softer picture instead of a slower one.
// Forty late frames in a row bring the first step. A machine still crawling
// after that, usually one without a graphics card, gets a second.
export class Pace{
  scale=1
  private now=0
  private t=0
  private slow=0
  // True on the frame where the picture should be made again, smaller.
  late(now:number,t:number){
    const gap=now-this.now,step=t-this.t,first=this.scale===1
    this.now=now;this.t=t
    // A pause, a jump or a hidden tab says nothing about the machine.
    if(this.scale<=.5||step<=0||step>1.5||Math.abs(step*1e3-gap)>250+gap/2){this.slow=0;return false}
    this.slow=gap>(first?26:60)?this.slow+(gap>100?6:1):Math.max(0,this.slow-2)
    if(this.slow<=40)return false
    this.scale=first?.72:.5;this.slow=0
    return true
  }
}
