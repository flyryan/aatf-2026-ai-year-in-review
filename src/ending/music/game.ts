import sprites from './sprites.json' with {type:'json'}
import {rand} from '../../stage/math.ts'
import {type Layout,S,bar,beat,bell,cues,height,noseAt,pitch,rail,staff} from './place.ts'
import {isDrum,isLead,isLow,notes} from './notes.ts'

// July as a game from the eighties: 10,000 pixels, thirteen colours. Everything sits on whole pixels, and there is one
// picture for every sixteenth note.
const ink:Record<string,readonly [number,number,number]>={
  k:[5,6,15],n:[13,20,62],b:[30,48,140],t:[12,74,82],T:[24,128,120],m:[92,208,176],w:[252,240,192],y:[248,184,48],
  o:[224,112,24],r:[208,44,30],B:[74,36,16],g:[128,136,160],p:[80,38,120],q:[208,80,138],d:[8,12,38]}
export const rate=4/beat
// Pixels that the ground goes by with every picture. What repeats on it repeats
// after eight, so that each picture shows which way it goes.
const step1=3
export class Game{
  readonly data:Uint8Array
  // The tune, in steps of the game: when, how high, how long.
  private readonly tune:{s:number,y:number,wide:number}[]
  constructor(readonly l:Layout){
    this.data=new Uint8Array(l.cols*l.rows*4)
    this.tune=notes.filter(o=>o.version===1&&o.part==='lead').map(o=>({s:Math.round((o.t-cues.first)*rate),y:this.row(height(o.midi)),wide:Math.max(4,Math.round(o.hold*step1*rate)-2)}))
  }
  // The engine jumps for every note of the tune and knocks on its block. The
  // coaches do the same a little later and not as high.
  private hop(step:number,reach:number){
    let up=0
    this.tune.forEach((o,i)=>{
      const next=this.tune[i+1]?.s??o.s+8,last=this.tune[i-1]?.s??o.s-8
      const x=step-o.s,long=x<0?Math.min(3,(o.s-last)/2+.5):Math.min(3.4,(next-o.s)/2+.5),k=1-(x/long)**2
      if(k>0)up=Math.max(up,Math.round((reach-o.y-3)*k))
    })
    return Math.max(0,up)
  }
  private put(x:number,y:number,k:string){
    const {cols,rows}=this.l
    x=Math.floor(x);y=Math.floor(y)
    if(x<0||y<0||x>=cols||y>=rows||k==='.')return
    const i=(y*cols+x)*4,c=ink[k]
    this.data[i]=c[0];this.data[i+1]=c[1];this.data[i+2]=c[2];this.data[i+3]=255
  }
  private box(x:number,y:number,w:number,h:number,k:string){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.put(x+i,y+j,k)}
  private stamp(s:readonly string[],x:number,y:number){s.forEach((row,j)=>{for(let i=0;i<row.length;i++)this.put(x+i,y+j,row[i])})}
  col(x:number){return Math.floor(x/pitch+this.l.cols/2)}
  // The column of its nose and of its bell, at a picture
  private nose(step:number){return this.col(noseAt(this.l,cues.first+step/rate))}
  private stack(step:number){return this.nose(step)+Math.round(bell/pitch)}
  row(y:number){return Math.floor((this.l.middle-y)/pitch+this.l.rows/2)}
  // Picture number `step`, counted from the first beat of the music.
  draw(step:number){
    const n=step+960
    const {cols,rows}=this.l,t=cues.first+step/rate,ground=this.row(rail),bank=ground-9
    this.box(0,0,cols,rows,'d')
    // Sky in flat bands
    for(let y=0;y<rows;y++){
      const k=y>bank-7?'p':y>bank-22?'n':'d'
      for(let x=0;x<cols;x++)this.put(x,y,(y===bank-8||y===bank-23)&&(x+y)%2?(k==='d'?'n':'p'):k)
    }
    for(let i=0;i<cols*.5;i++){
      const x=Math.floor(rand(i+11)*cols),y=Math.floor(rand(i+211)*(bank-14))
      if((n+i*3)%17>1)this.put(x,y,i%5?'g':'w')
    }
    const mx=this.l.up?14:10,my=this.l.up?34:9
    for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)if(x*x+y*y<28)this.put(mx+x,my+y,(x+2)**2+(y+1)**2<20?'w':'y')
    // The town goes by, one pixel every third picture
    const slow=Math.floor(n/3),river=n
    for(let i=0;i<34;i++){
      const w=5+Math.floor(rand(i+31)*7),h=5+Math.floor(rand(i+57)**1.6*19),x=((i*9-slow)%306+306)%306-20
      const dark=i%3?'k':'n'
      this.box(x,bank-h,w,h+2,dark)
      if(i%7===3){this.box(x+Math.floor(w/2),bank-h-6,1,6,dark);this.put(x+Math.floor(w/2),bank-h-7,n%8<4?'r':'k')}
      for(let a=1;a<w-1;a+=2)for(let b=2;b<h;b+=3)if(rand(i*97+a*13+b)>.38)this.put(x+a,bank-h+b,rand(i+a*b)>.2?'y':'o')
    }
    // River: dashes of light
    this.box(0,bank+2,cols,rows-bank,'n')
    for(let i=0;i<cols;i++){const y=bank+3+Math.floor(rand(i*5+3)*6),x=((i*3-river)%cols+cols)%cols;if((Math.floor(n/2)+i)%4)this.box(x,y,2,1,i%3?'b':'o')}
    // Five lines, a bar line at every bar
    // What stands on the ground was under the bell when its note sounded.
    const scroll=(at:number)=>{const s=(at-cues.first)*rate;return this.stack(s)+Math.round((s-step)*step1)}
    for(let i=0;i<5;i++){const y=this.row(staff.low+i*staff.gap);for(let x=0;x<cols;x++)if((x+n*step1)%8<6)this.put(x,y,'b')}
    for(let k=0;k<12;k++){const x=scroll(cues.first+k*bar);this.box(x,this.row(staff.low+4*staff.gap),1,this.row(staff.low)-this.row(staff.low+4*staff.gap)+1,'b')}
    // The band: small stones that light up as they pass
    for(const o of notes){
      if(o.version!==1||isDrum(o)||isLead(o)||o.midi<59||/horn|bass/.test(o.part))continue
      const x=scroll(o.t),y=this.row(height(o.midi)),since=t-o.t
      if(x<cols+2&&x>-3)this.box(x,y-1,2,2,since>=-.01&&since<Math.max(.2,o.hold)?'m':'T')
    }
    // The bridge
    this.box(0,ground+4,cols,rows-ground,'n')
    const move=n*step1
    for(let x=0;x<cols;x++){
      const a=((x+move)%40+40)%40,b=a-20
      for(let y=ground+3;y<rows;y++){
        const d=y-ground-3,arch=b*b/(17*17)+((d-19)*(d-19))/(14*14)<1&&d<19||Math.abs(b)<17&&d>=19
        if(d<4||!arch)this.put(x,y,d===0?'B':d===3?'k':(x+move+(y%8<4?0:4))%8===0||y%4===0?'k':d<4?'B':'p')
      }
    }
    // Drums are lamps in the arches.
    for(const o of notes){
      if(o.version!==1||!isDrum(o))continue
      const since=t-o.t
      if(since<-.01||since>.19)continue
      const k=isLow(o)?'r':'w'
      for(let i=0;i<5;i++){const x=20+i*40-((move%40)+40)%40;if(k==='r')this.box(x-3,ground+12,7,5,k);else this.box(x-7,ground+10,2,2,k),this.box(x+6,ground+10,2,2,k)}
    }
    // Rails and sleepers
    this.box(0,ground+1,cols,1,'g');this.box(0,ground+2,cols,1,'k')
    for(let x=0;x<cols;x++)if(((x+move)%8+8)%8<4)this.put(x,ground+2,'B')
    const nose=this.nose(step),apart=519*S/pitch,stack=this.stack(step),beatOn=((step%4)+4)%4===0
    // Its shadow stays on the track.
    const top=ground-22,jump=this.hop(step,top+5),squash=jump===0&&beatOn?1:0
    for(let j=1;j<4;j++){
      const up=Math.round(this.hop(step-j*2,top+5)*(.62-.14*j))
      this.stamp(sprites.coach,Math.round(nose-apart*j+(12-527)*S/pitch),ground-20-up+(up===0&&((step-j)%4+4)%4===0?1:0))
    }
    // The tune: blocks to knock on. A block that was hit is only stone.
    for(const o of this.tune){
      const since=step-o.s,x=this.stack(o.s)-1-since*step1,y=o.y-(since===0?2:since===1?1:0)
      if(x>cols||x+o.wide<-12)continue
      const hit=since>=0
      this.box(x-1,y-3,o.wide+2,6,'k');this.box(x,y-2,o.wide,4,hit?since<2?'w':'B':'y')
      if(hit)this.box(x,y-2,o.wide,1,since<2?'w':'o')
      else{
        this.box(x,y+1,o.wide,1,'o')
        // A light runs over it.
        const g=((step*1+o.s*3)%8+8)%8;if(g<o.wide)this.box(x+g,y-2,1,3,'w')
        for(const q of [x,x+o.wide-1]){this.put(q,y-2,'o');this.put(q,y+1,'B')}
      }
      // A coin jumps out, turns round and is gone in a spark.
      if(since>=0&&since<6){
        const up=[4,8,11,12,11,9][since],r=[2,1,0,1,2,1][since],cx=stack+1,cy=y-3-up
        this.box(cx-r,cy-2,r*2+1,5,'y');if(r)this.box(cx-r+1,cy-3,r*2-1,7,'y');this.box(cx,cy-1,1,3,r?'o':'w');this.put(cx-r,cy-1,'w')
      }
      if(since>=5&&since<9){
        const r=since-4,cx=stack+1,cy=y-12
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){this.put(cx+a*r*2,cy+b*r*2,since%2?'w':'y');if(r<3)this.put(cx+a*r,cy+b*r,'w')}
      }
    }
    const ex=Math.round(nose-527.5*S/pitch),ey=top-jump+squash
    this.stamp(sprites.engine,ex,ey-1)
    // Gold trim, clear enough for few pixels
    this.box(ex+10,ey+14,34,1,'y');this.box(ex+34,ey+10,16,1,'y');this.box(ex+36,ey+12,16,1,'y');this.box(ex+45,ey+17,13,1,'o')
    const turn=(n+(jump?n:0))%4
    for(const hub of [189.9,250.9,312.1]){
      const x=ex+Math.round(hub*S/pitch),y=ey+18+(jump>2?1:0)
      for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const r=a*a+b*b;if(r<13)this.put(x+a,y+b,r>6?'y':'B')}
      this.put(x,y,'w')
      const s=[[1,-1],[1,1],[-1,1],[-1,-1]][turn];this.put(x+s[0],y+s[1],'w')
    }
    const s=[[1,-1],[1,1],[-1,1],[-1,-1]][turn]
    this.box(ex+Math.round(189.9*S/pitch)+s[0],ey+18+s[1],15,1,'g')
    // It lands hard: dust to both sides.
    for(let i=1;i<4;i++)if(jump===0&&this.hop(step-i,top+5)>0&&this.hop(step-i+1,top+5)===0)for(const d of [-1,1])for(let q=0;q<3;q++)
      this.box(ex+30+d*(24+i*3+q*3),ground-1-q%2-i,2,2,i<3?'w':'g')
    // Steam, one puff on every beat
    for(let i=0;i<8;i++){
      const age=((step%4)+4)%4+i*4,r=age<3?1:age<9?2:3,x=this.stack(step-age)-2-age*step1,y=this.hop(step-age,top+5)
      const cy=top-1-y-Math.floor(age/3),k=age>20?'b':age>9?'g':'w'
      if(age<28)for(let v=-r;v<=r;v++)for(let w=-r;w<=r;w++)if(Math.abs(v)+Math.abs(w)<r*2&&(age<14||(v+w+x+cy)%2===0)&&(age<21||(v+x)%2===0))this.put(x+w,cy+v,k)
    }
    this.box(nose-3,ey+8,2,3,'w')
    for(let i=0;i<cols-nose;i+=1){if((i+n)%2)this.put(nose+i,ey+8+Math.floor(i/3),'y');this.put(nose+i+1,ey+9,(i+n)%3?'.':'y')}
    return this.data
  }
}
