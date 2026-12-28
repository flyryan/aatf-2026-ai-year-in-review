import {NoColorSpace,Vector2,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {readAlong} from '../../overture/hands.ts'
import {ease,mix,pulse,sheet,spot,type C} from '../../overture/paint.ts'
import {command,tap} from './times.ts'
import {Flat,plain,type Box} from './flat.ts'
import {Page} from './live.ts'

// The first paws, as they typed on the evening of December 17 when the note
// came. The drawing of the paws, their keys and their path are the old ones.
type Key=readonly [index:number,x:number,y:number]
export const left:readonly Key[]=[[1,295,1103],[3,390,1077],[4,444,1156],[6,487,1077],[7,431,1156],[8,346,1103],[11,342,1077]]
export const right:readonly Key[]=[[0,625,1128],[2,646,1103],[5,633,1077],[9,574,1128],[10,681,1077],[12,725,1128],[13,858,1103]]
// He types it five times, as long as the two notes stand.
export const begin=1.2,again=3.2
const strike=(index:number,round:number)=>begin+round*again+(index===13?14:index)*tap
export const strikes=[0,1,2,3,4].flatMap(r=>[...left,...right].map(([i])=>strike(i,r))).sort((a,b)=>a-b)
const rounds=(keys:readonly Key[])=>[0,1,2,3,4].flatMap(r=>keys.map(([i,x,y])=>({i,x,y,at:strike(i,r)})))
const hands=[rounds(left),rounds(right)]
const k=1.03*.000743*1080,wide=1300,high=731

const all:Box=[0,0,wide,high]
export const moving:Box=[170,478,860,253]
// From the old drawing to this picture.
export const X=(x:number)=>1.25*(455.2+k*(x-650)),Y=(y:number)=>1.25*(436.32-495+k*(y-490))

// The room and Skunky stand still and lie on the graphics card. Only the paws
// and the keys under them are drawn, and only while they move.
export class First{
  private readonly page=new Page(moving,.92)
  private readonly flat:Flat
  private readonly u
  private last=''
  static *make(kit:Kit):Generator<Step,First>{
    const own:Texture[]=[];let whole=false
    const get=function*(name:string){const t=yield* kit.texture('ending/snow/first-'+name+'.webp',{color:NoColorSpace});own.push(t);return t}
    try{
      const room=yield* get('room'),skunky=yield* get('skunky')
      let keys:HTMLImageElement|undefined,wrong:unknown,ready=false
      kit.picture('ending/snow/first-keys.webp').then(i=>{keys=i},e=>{wrong=e??Error('keys')});document.fonts.load('600 40px Jet').finally(()=>{ready=true})
      while(!keys||!ready){if(wrong)throw wrong;yield 'wait'}
      const w=sheet(880,120);w.scale(2,2);w.font='600 40px Jet, monospace';w.fillStyle='#fff8e4';w.fillText(command,0,44)
      const words=yield* kit.send(w.canvas,{color:NoColorSpace})
      whole=true
      const first=new First(kit,{room,skunky,words},keys,w.measureText(command).width)
      yield* first.flat.ready(first)
      return first
    }finally{if(!whole)for(const t of own)t.dispose()}
  }
  private readonly maps:{room:Texture,skunky:Texture,words:Texture}
  private readonly keys:HTMLImageElement
  private readonly long:number
  private constructor(kit:Kit,maps:{room:Texture,skunky:Texture,words:Texture},keys:HTMLImageElement,long:number){
    this.maps=maps;this.keys=keys;this.long=long
    const v=<T>(value:T)=>({value}),f=this.flat=new Flat(kit.renderer,all,1)
    this.u={typed:v(0),cursor:v(new Vector2())}
    f.add(all,'uniform sampler2D map;void main(){gl_FragColor=vec4(texture2D(map,st).rgb,1.);}',{map:v(maps.room)},plain)
    const s=1.25*k,strip:Box=[X(400),Y(700),540*s,50*s],from=650-.5*long
    f.add(strip,`uniform sampler2D map;uniform float typed;uniform vec2 cursor;
      void main(){vec2 p=vec2(st.x*540.+400.,(1.-st.y)*50.+700.),w=(p-vec2(${from.toFixed(3)},695.))/vec2(440.,60.);vec3 c=vec3(.043,.059,.102);
        if(w.x>0.&&p.x<typed){vec4 o=texture2D(map,vec2(w.x,1.-w.y));c=mix(c,o.rgb,o.a);}
        vec2 e=min(p-vec2(cursor.x,707.),vec2(cursor.x+4.2,746.)-p);c=mix(c,vec3(1.,.820,.463),smoothstep(-.4,.4,e.x)*smoothstep(-.4,.4,e.y)*cursor.y);
        gl_FragColor=vec4(c,1.);}`,{map:v(maps.words),...this.u},plain)
    f.add(moving,'uniform sampler2D map;void main(){gl_FragColor=texture2D(map,st);}',{map:v(this.page.texture)})
    f.add(all,'uniform sampler2D map;void main(){vec4 c=texture2D(map,st);gl_FragColor=vec4(c.rgb*c.a,c.a);}',{map:v(maps.skunky)})
  }
  get texture(){return this.flat.map.texture}
  frame(t:number){
    // As stiff as it was: the sticks are drawn at the film's own pace.
    const key=t.toFixed(3);if(key===this.last)return
    this.last=key
    const round=Math.max(0,Math.min(4,Math.floor((t-begin)/again)))
    const typed=t<begin||t>strike(13,round)+.12?0:[...command].filter((_,i)=>t>=strike(i,round)).length
    const end=650-.5*this.long+typed*this.long/command.length
    this.u.typed.value=end;this.u.cursor.value.set(end+4,.7+.27*Math.cos(t*7))
    this.page.draw(c=>{c.scale(1.25,1.25);c.translate(1315.2-860,436.32-495);c.scale(k,k);c.translate(-650,-490);this.paw(c,t,0);this.paw(c,t,1)})
    this.flat.draw()
  }
  private paw(c:C,t:number,side:0|1){
    const far=side===0,keys=hands[side],drop=399
    const move=1-ease(begin-.9,begin-.1,t)
    let i=0
    while(i<keys.length-1&&keys[i+1].at<t)i++
    const a=keys[i],b=keys[Math.min(i+1,keys.length-1)]
    const u=a===b?0:ease(a.at+.014,b.at-.012,t)
    const press=Math.max(pulse(t,a.at,.044),pulse(t,b.at,.044)),lift=1-press
    const x=mix(a.x,b.x,u)+move*(far?283:166),y=mix(a.y,b.y,u)+move*drop
    c.save()
    if(press>.01){
      const n=t<(a.at+b.at)*.5?a:b,space=command[n.i]===' '
      const from=n.i===13?824:space?366:n.x-21,width=n.i===13?71:space?327:44
      c.save();c.globalAlpha*=press
      c.fillStyle='#21191a';c.fillRect(from,n.y-9,width,4)
      c.drawImage(this.keys,from,n.y-9-1055,width,20,from,n.y-9+3.7*press,width,20)
      spot(c,x,y,35,18,'#ffed9896','#ffc35300')
      c.restore()
    }
    spot(c,x+46,y+39,125,52,'#170a09b7','#180b0600')
    c.translate(x,y+4*press-18*lift-11*Math.sin(Math.PI*u))
    if(far){c.rotate(-1.35);c.scale(-1,1)}
    readAlong(c,0,0,far?.624:.661,far?-.02:-.32,press*.71,.25*lift)
    c.restore()
  }
  // Where a wrist is on the picture, from its middle, in parts of its width.
  static readonly wrists=[[-.205,-.218],[.030,-.214]] as const
  dispose(){this.flat.dispose();this.page.dispose();for(const t of Object.values(this.maps))t.dispose()}
}
