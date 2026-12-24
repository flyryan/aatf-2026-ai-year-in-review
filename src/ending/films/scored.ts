import {Matrix4,type Texture} from 'three'
import {smooth} from '../../stage/math.ts'
import {contacts,melody,movement} from '../../astra/score/program.ts'
import solos from '../../../art/astra/solos.json' with {type:'json'}
import {cuts,heard,windows} from './clock.ts'
import {pane} from './place.ts'
import {raised,scorePage as plan,type Box} from './layout.ts'
import {hex,hinge,Leaves} from './leaves.ts'

// Astra's own page about its score. It unfolds from the film's pane, so the film
// goes on playing in the place where the page has it, and the page works: its
// playhead runs, its notes light up, a hand pulls the playhead to the bridge and
// then chooses the whale's song from the list.
const [opens]=windows,harp=cuts[3].from,song=cuts[4].from
// Where the film is on the page: while the hand has hold of the playhead it is
// already ahead of the picture. The score has this time too.
const held=harp-.62,ease=(x:number)=>{const k=Math.max(0,Math.min(1,x));return k*k*(3-2*k)}
export const head=(t:number)=>t>held&&t<harp?heard(held)+(heard(harp)-heard(held))*ease((t-held-.08)/(harp-held-.1)):heard(t)
const over=(a:number,b:number,k:number)=>a+(b-a)*k
const tune=[...melody(solos as [number,number,number][]).map(n=>({n,city:false})),...contacts.map(n=>({n,city:true}))]

export class Scored{
  readonly leaves:Leaves
  private readonly plan
  private readonly place=new Matrix4()
  constructor(map:Texture,private readonly high:boolean){
    this.plan=plan(high);this.leaves=new Leaves(this.plan.p,map,true)
    this.leaves.root.matrixAutoUpdate=false
  }
  pose(t:number,bright:number){
    const {leaves:l,high}=this,{p,scale,middle}=this.plan,[W,H]=p.size,root=l.root
    root.visible=t>opens-.05&&t<18.6&&bright>.01
    if(!root.visible)return
    root.matrix.makeTranslation(...pane.at).multiply(this.place.makeRotationY(pane.turn))
      .multiply(this.place.makeTranslation(-middle[0]*scale,raised(t,high)+middle[1]*scale,0)).multiply(this.place.makeScale(scale,scale,scale))
    l.bright.value=.92*bright;l.show.value=1
    const ph=head(t),row=movement(ph)
    // The leaves. The middle one lies behind the pane and grows out from under it.
    // The others were folded back behind it and come round one after the other.
    const [px,py,pw,h0]=p.picture,grow=smooth(opens,opens+.35,t),turn=(at:number,long=.62)=>{const k=Math.max(0,Math.min(1,(t-at)/long));return Math.PI*(1-k*k*(3-2*k))*(1-.0*k)+.05*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-at-long)/.35)))}
    const top=py-(high?7:9),foot=py+h0+(high?4:0),side=high?W:p.list[0]-16,last=high?p.strip[1]+p.strip[3]+4:H
    const x0=over(px,0,grow),x1=over(px+pw,side,grow),y0=over(py,top,grow),y1=over(py+h0,foot,grow)
    const a=turn(opens+.08),b=turn(opens+.28),c=turn(opens+.48),d=turn(opens+.75)
    l.leaf[0].makeTranslation(0,0,.4);hinge(l.leaf[1],'x',top,-a);hinge(l.leaf[2],high?'x':'y',high?last:side,high?d:b);hinge(l.leaf[3],'x',foot,high?b:c)
    if(high)l.leaf[2].premultiply(l.leaf[3])
    const seen=(k:number)=>k<Math.PI*.97
    const on:[number,Box,boolean,string][]=[[0,[x0,y0,x1-x0,y1-y0],true,high?'lr':'l'],[1,[0,0,side,top],seen(a),high?'tlr':'tl'],
      [3,[0,foot,side,last-foot],seen(high?b:c),high?'lr':'lb'],[2,high?[0,last,W,H-last]:[side,0,W-side,H],seen(high?d:b),high?'lrb':'trb']]
    l.begin()
    for(const [i,box,shown,free] of on)if(shown){l.part(i,'page',{only:box});l.edge(i,box,free)}
    const low=on[2][2],list=on[3][2],whole=t>opens+.9
    if(low){
      // The clock counts, the playhead runs, and what sounds is lit.
      const n=Math.floor(ph*10+1e-4);[Math.floor(n/100)%10,Math.floor(n/10)%10,n%10].forEach((k,i)=>l.digit(3,k,p.clock[i]))
      const [sx,sy,sw,sh]=p.staves,x=sx+ph/p.duration*sw
      l.shape(3,'plain',[sx,sy,x-sx,sh],hex(0xd7fffa),.045)
      const r=Math.max(high?1.24:1.24,Math.min(sh*.032,sw*.00335))
      for(const {n:[at,pitch,length],city} of tune){
        const age=ph-at,long=Math.max(length,.35)
        if(age<0||age>long)continue
        const y=sy+sh*((city?.75:.25)-(pitch===null?0:(pitch-(city?67:62))*.0075)),s=(city?.8:1)*r*(high?5.4:7)
        l.shape(3,'star',[sx+at/p.duration*sw-s,y-s,s*2,s*2],hex(city?0x91f3ff:0xffe098),1-age/long)
      }
      const d1=Math.min(9,sh*.09)
      // It grows in the hand that holds it.
      const has=smooth(held-.05,held+.05,t)*(1-smooth(harp,harp+.15,t)),thin=(high?.7:.9)*(1+has),tip=d1*(1+.5*has),light=hex(has>.5?0xffd27b:0xfff9d9)
      l.shape(3,'plain',[x-thin,sy,thin*2,sh],light)
      l.shape(3,'down',[x-tip,sy,tip*2,tip],light);l.shape(3,'up',[x-tip,sy+sh-tip,tip*2,tip],light)
      if(!high&&p.parts['note-'+row])l.part(3,'note-'+row,{only:[0,0,side,H]})
    }
    if(list&&p.parts['row-'+row])l.part(2,'row-'+row)
    if(list&&p.parts['note-'+row])l.part(2,'note-'+row,high?{}:{only:[side,0,W-side,H]})
    // The hand: it takes the playhead, pulls it to the bridge and goes to the list.
    if(whole){
      const [sx,sy,sw,sh]=p.staves,x=sx+ph/p.duration*sw,y=sy+sh*.56,[rx,ry,rw,rh]=p.parts['row-5'].at,goal=[rx+rw*(high?.75:.62),ry+rh*.55] as const
      const come=smooth(held-.95,held-.12,t),go=smooth(harp+.16,song-.28,t),a1=smooth(held-1,held-.6,t)*(1-smooth(song+.35,song+.75,t))
      const home=high?[W*.8,H*.93] as const:[side*.86,H*.80] as const,hx=over(over(home[0],x,come),goal[0],go),hy=over(over(home[1],y,come),goal[1],go)-Math.sin(Math.PI*go)*(high?14:30)
      const down=smooth(held-.05,held+.05,t)*(1-smooth(harp,harp+.12,t)),tap=smooth(song-.12,song-.04,t)*(1-smooth(song+.06,song+.2,t)),ring=Math.max(0,Math.min(1,(t-(t<song-.1?held:song)+.05)/.5))
      if(tap>0)l.shape(2,'plain',[rx,ry,rw,rh],hex(0xffd27b),.34*tap)
      pointer(l,2,[hx,hy],a1,Math.max(down,tap),high,ring)
    }
    l.end()
  }
  dispose(){this.leaves.dispose()}
}
// A pointer, as on a computer. On a phone the spot a finger touches.
export function pointer(l:Leaves,leaf:number,[x,y]:readonly [number,number],a:number,down:number,high:boolean,ring:number){
  if(a<=.01)return
  if(ring>0&&ring<1){const r=(high?16:14)+30*ring;l.shape(leaf,'ring',[x-r,y-r,r*2,r*2],hex(0xffd27b),a*(1-ring))}
  if(high){
    const r=21-3*down
    // Its rim is dark, so that it is also seen on cream paper.
    l.shape(leaf,'round',[x-r-2,y-r-2,r*2+4,r*2+4],hex(0x0a1220),a*(.30+.12*down));l.shape(leaf,'round',[x-r+1,y-r+1,r*2-2,r*2-2],hex(0xfffaf0),a*(.50+.34*down));l.shape(leaf,'ring',[x-r-2,y-r-2,r*2+4,r*2+4],hex(0x0a1220),a*.85)
  }else{
    if(down>0){const r=17;l.shape(leaf,'round',[x-r,y-r,r*2,r*2],hex(0xffd27b),a*down*.42)}
    l.part(leaf,'hand',{at:[x-5,y-3],a})
  }
}
