import {Matrix4,Vector3,type Texture} from 'three'
import {smooth} from '../../stage/math.ts'
import {fold,scene,town,windows} from './clock.ts'
import {desk} from './place.ts'
import {townPage as plan} from './layout.ts'
import {hex,hinge,Leaves} from './leaves.ts'
import {pointer} from './scored.ts'

// Claude's page about its town, as a window: a clear pane between us and the
// town, with the poem, the tools and the counter where the page has them. The
// town behind it is the one that stands in the hall.
const opens=windows[1]
const back=new Matrix4().copy(desk).invert(),over=(a:number,b:number,k:number)=>a+(b-a)*k
// When each word of the poem makes what it says, and which card is up.
const words:[string,number][]=[['hill',town.hill],['house',town.house],['light',town.light],['road',town.road[0]],['bridge',town.bridge],['school',town.school],['shop',town.shop],['tree',town.tree[0]],['moon',town.moon[0]]]
// The hand's clicks are heard at these times: whoever moves them tells the score.
export const picks={fold:fold.lift-.42,set:scene.from-.12}

export class Built{
  readonly leaves:Leaves
  private readonly plan
  private readonly at=new Matrix4()
  constructor(map:Texture,private readonly high:boolean){
    this.plan=plan(high);this.leaves=new Leaves(this.plan.p,map,false);this.leaves.root.matrixAutoUpdate=false
  }
  // `slide` is how flat the sheet lies, 0 to 1, `house` where the house on the hill
  // stands (town units), `eye` where we are, `along` how far we have come since the
  // scene view was chosen.
  pose(t:number,beat:number,slide:number,house:Vector3,eye:Vector3,along:Matrix4,bright:number){
    const {leaves:l,high}=this,{p,scale,turn,far}=this.plan,[W,H]=p.size,root=l.root
    root.visible=t>opens&&t<scene.set
    if(!root.visible)return
    // At the end it goes with us and comes towards us, and we go through its clear part.
    const near=smooth(scene.from,scene.from+.72,t),[mx,my]=this.plan.middle
    root.matrix.copy(along).multiply(desk).multiply(turn).multiply(this.at.makeTranslation(-mx*scale*near*1.0,-my*scale*near*1.0,-far+(far+3)*near*near)).multiply(this.at.makeScale(scale,scale,scale)).multiply(this.at.makeTranslation(-this.plan.centre[0],this.plan.centre[1],0))
    const gone=1-smooth(scene.from+.42,scene.from+.66,t)
    l.bright.value=.70*bright;l.show.value=gone
    const ease=(from:number,long:number)=>smooth(from,from+long,t)
    // The poem swings in on the frame's left side, or comes up from its foot. The
    // name and the tools slide in from the edges.
    if(high)l.leaf[1].makeTranslation(0,-(1-ease(opens+.05,.6))*420,0);else hinge(l.leaf[1],'y',0,(1-ease(opens+.05,.65))*1.75)
    l.leaf[0].identity();l.leaf[2].makeTranslation(0,(1-ease(opens+.12,.42))*90,0);l.leaf[3].makeTranslation(0,-(1-ease(opens+.35,.5))*(high?300:110),0)
    l.begin()
    const frame=ease(opens-.1,.35)
    l.edge(0,[W/2*(1-frame),-p.bar+(H+p.bar)/2*(1-frame),W*frame,(H+p.bar)*frame],'trbl',high?3:5)
    const sheet=ease(opens+.05,.12),name=ease(opens+.12,.25),tool=t>=picks.set?'set':t>=picks.fold?'fold':'build'
    l.part(1,'sheet',{a:sheet})
    // The word that is being built has the red line under it that the page gives it.
    const now=words.findLast(([,at])=>t>=at-.05),at=p.words.find(w=>w[0]===now?.[0])
    if(at&&t<picks.fold+.2&&at[2]+at[4]<H)l.shape(1,'plain',[at[1]+2,at[2]+(high?37:38),at[3]-4,3],hex(0xc93a22),sheet)
    // The counter, and how far the poem has come.
    const n=Math.max(0,Math.min(99,Math.floor(beat))),two=n>9,digits=two?p.two:p.one,b=p.parts.beat as typeof p.parts.beat&{moved:number}
    const ground=hex(high?0xfff3d9:0xfdeccd),left=b.moved-1,right=p.one[0][0]+p.one[0][2]
    l.shape(1,'plain',[left,b.at[1],right-left,b.at[3]],ground,sheet)
    l.part(1,'beat',{at:[two?b.moved-(b.at[0]-Math.floor(b.at[0])):b.at[0],b.at[1]],a:sheet})
    ;(two?[Math.floor(n/10),n%10]:[n]).forEach((d,i)=>{const [x,y,w,h]=digits[i];l.digit(1,d,[x,y+(high?1:0),w,h])})
    const [bx,by,bw,bh]=p.beat;this.track(1,bx,by+bh/2,bw,Math.min(1,beat/140),sheet)
    // The slip of the card called Fold, with its slider: the house from folded to flat.
    // It is pushed up from below, over the poem, and goes down the same way.
    const slip=smooth(picks.fold+.02,picks.fold+.46,t)*(1-smooth(picks.set-.02,picks.set+.26,t))
    if(slip>0){
      const s=p.parts.slip,y=(1-slip)*s.at[3],[ax,ay,aw,ah]=p.amount
      l.part(1,'slip',{at:[s.at[0],s.at[1]+y],only:s.at});if(ay+ah+y<s.at[1]+s.at[3])this.track(1,ax,ay+ah/2+y,aw,slide,1,3.5*smooth(fold.back-.1,fold.back,t)*(1-smooth(fold.stands,fold.stands+.1,t)))
    }
    l.part(2,'bar',{a:name});l.part(2,'buttons',{a:name})
    // On a phone the tools lie on the upper edge of the sheet and come up with it.
    l.part(high?1:3,'tools-'+tool,{a:high?sheet:ease(opens+.35,.3)});l.part(high?1:3,'help-'+tool,{a:ease(opens+.55,.3)})
    // What is pressed gives way for a moment, and lights up.
    const press=(x:number)=>smooth(x-.08,x,t)*(1-smooth(x+.05,x+.22,t)),[cx,cy,cw,ch]=p.parts['tools-build'].at,pressed=(i:number,k:number)=>{if(k>0)l.shape(high?1:3,'plain',[cx+cw*i/4+3,cy+3,cw/4-6,ch-6],hex(0xffd27b),.42*k)}
    pressed(3,press(picks.fold));pressed(2,press(picks.set))
    // The hand: the card Fold, the house on its hill, the slider, the card Set.
    const [tx,ty,tw,th]=p.parts['tools-build'].at,card=(i:number)=>[tx+tw*(i+.52)/4,ty+th*.62] as const,[ax,ay,aw,ah]=p.amount
    const pane=root.matrix.clone().premultiply(back).invert(),e=eye.clone().applyMatrix4(pane),h=house.clone().applyMatrix4(pane),k=e.z/(e.z-h.z),home=[e.x+(h.x-e.x)*k,-(e.y+(h.y-e.y)*k)] as const
    const knob=(s:number)=>[ax+9+(aw-18)*s,ay+ah/2+(high?6:5)] as const
    const steps:[number,readonly [number,number]][]=[[picks.fold-.75,high?[W*.9,H*.62]:[W*.80,H*.99]],[picks.fold-.06,card(3)],[picks.fold+.06,card(3)],[fold.lift-.04,home],[fold.lift+.10,home],[fold.flat+.28,knob(1)],[fold.back,knob(1)],[fold.stands,knob(0)],[fold.stands+.1,knob(0)],[picks.set-.04,card(2)],[picks.set+.3,card(2)]]
    if(t>steps[0][0]){
      let i=1;while(i<steps.length-1&&t>=steps[i][0])i++
      const [t0,a]=steps[i-1],[t1,b1]=steps[i],u=Math.max(0,Math.min(1,(t-t0)/(t1-t0))),pulls=t>=fold.back&&t<=fold.stands,s=u*u*(3-2*u)
      const spot=pulls?knob(slide):[over(a[0],b1[0],s),over(a[1],b1[1],s)-Math.sin(Math.PI*s)*10] as const
      const down=Math.max(press(picks.fold),press(fold.lift),press(picks.set),smooth(fold.back-.1,fold.back,t)*(1-smooth(fold.stands,fold.stands+.1,t)))
      const last=[picks.fold,fold.lift,fold.back,picks.set].findLast(x=>t>=x-.04),ring=last===undefined?0:Math.min(1,(t-last+.04)/.5)
      pointer(l,0,spot,smooth(steps[0][0],steps[0][0]+.3,t)*(1-smooth(scene.from+.1,scene.from+.35,t)),down,high,ring)
    }
    l.end()
  }
  // A slider of the page: teal up to the knob, which grows while a hand holds it.
  private track(leaf:number,x:number,y:number,w:number,k:number,a:number,held=0){
    const at=x+9+(w-18)*k,r=9+held,l=this.leaves,teal=hex(0x0d4656)
    l.shape(leaf,'plain',[x,y-2,at-x,4],teal,a);l.shape(leaf,'round',[at-r,y-r,r*2,r*2],teal,a)
  }
  dispose(){this.leaves.dispose()}
}
