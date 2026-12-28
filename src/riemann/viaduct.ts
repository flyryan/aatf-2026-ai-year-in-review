import * as T from 'three'
import {inlet,quay,half,bays,bay,pylons,cable,terminal} from './harbour.ts'
import {rand} from '../stage/math.ts'
import {type Vec} from './origami.ts'
import {TAU,mix,ease} from '../overture/paint.ts'
import {type Place,type Avenue,turret,road,forks,crossingAt,station,mainHalf,parapet,sideHalf,pitch,tiles,primelights,lightsAt} from './causeway.ts'

// The numbering here is shared by the fragment shader. A small set of
// material types gives the whole bridge, districts and train of islands
// one draw call, including the mirrored image on the water.
const stone=0,metal=1,light=2,glass=3,window=4,number=5,city=6,key=7,shade=8,orbit=9,grove=10,rock=11
const ochre=0xbb7030,bronze=0x794028,honey=0xf9c45f,white=0xfff0d2,bone=0xe8d1a9,amber=0xe19836,coal=0x423139
// Stream into the actual GPU buffers. The city has about 96,000 quads.
// Growing boxed arrays for all four attributes and then copying them to
// Three took more temporary memory than the paintings put together.
class Batch{
  private capacity=96*1024
  private pos=new Float32Array(this.capacity*12)
  private rgb=new Float32Array(this.capacity*12)
  private uv=new Float32Array(this.capacity*8)
  private data=new Float32Array(this.capacity*8)
  private index=new Uint32Array(this.capacity*6)
  vertices=0
  when=0
  private grow(){
    const double=(a:Float32Array)=>{
      const b=new Float32Array(a.length*2);b.set(a)
      return b
    }
    this.capacity*=2
    this.pos=double(this.pos);this.rgb=double(this.rgb)
    this.uv=double(this.uv);this.data=double(this.data)
    const ix=new Uint32Array(this.capacity*6)
    ix.set(this.index);this.index=ix
  }
  climbFrom(first:number,at:number,sill:number,tip:number){
    for(let i=first;i<this.vertices;i++)
      this.data[2*i+1]=at+lanternDelay(this.pos[3*i+1],sill,tip)
  }
  quad(a:Vec,b:Vec,c:Vec,d:Vec,skin:number,color:number,u0=0,v0=0,u1=1,v1=1,time0=this.when,time1=time0){
    const n=this.vertices
    if(n===4*this.capacity)this.grow()
    this.vertices+=4
    const {pos,uv,rgb,index,data}=this
    const r=((color>>16)&255)/255,g=((color>>8)&255)/255,h=(color&255)/255
    for(let i=n;i<n+4;i++){
      const point=i===n?a:i===n+1?b:i===n+2?c:d
      const right=i===n+1||i===n+2,j=i*2,k=i*3
      pos[k]=point[0];pos[k+1]=point[1];pos[k+2]=point[2]
      rgb[k]=r;rgb[k+1]=g;rgb[k+2]=h
      uv[j]=right?u1:u0;uv[j+1]=i<n+2?v0:v1
      data[j]=skin;data[j+1]=right?time1:time0
    }
    const j=n*1.5
    index[j]=n;index[j+1]=n+1;index[j+2]=n+2
    index[j+3]=n;index[j+4]=n+2;index[j+5]=n+3
  }
  build(){
    const g=new T.BufferGeometry(),n=this.vertices
    g.setAttribute('position',new T.BufferAttribute(this.pos.subarray(0,n*3),3))
    g.setAttribute('uv',new T.BufferAttribute(this.uv.subarray(0,n*2),2))
    g.setAttribute('pigment',new T.BufferAttribute(this.rgb.subarray(0,n*3),3))
    g.setAttribute('cue',new T.BufferAttribute(this.data.subarray(0,n*2),2))
    g.setIndex(new T.BufferAttribute(this.index.subarray(0,n*1.5),1))
    return g
  }
}
type Visit=(s:number)=>number
const endRail=82,point=214,t0=lightsAt(endRail/pitch),t1=116.5
const speed=pitch/(lightsAt(2)-lightsAt(1))
const acceleration=(point-endRail-speed*(t1-t0))/(t1-t0)**2
const sprint=speed+2*acceleration*(t1-t0)
const arrival=(s:number,v:number,a:number)=>2*s/(v+Math.sqrt(v*v+4*a*s))
export function ignition(s:number){
  if(s<endRail)return lightsAt(s/pitch)
  return s<point?t0+arrival(s-endRail,speed,acceleration):t1+arrival(s-point,sprint,32)
}
export function energy(t:number){
  if(t<t0)return endRail+(t-t0)*speed
  if(t<t1)return endRail+(t-t0)*(speed+acceleration*(t-t0))
  return point+(t-t1)*(sprint+32*(t-t1))
}
export const rate=(a:Avenue)=>a.touch/(a.arrival-ignition(a.at))
export const answer=(a:Avenue,s:number)=>ignition(a.at)+s/rate(a)
export const slide=(s:number,u:number)=>119.51+(s-248)*.003+.008*Math.abs(u)
export const along=(s:number,t:number)=>(t-slide(s,0))/.008
export const terraceEdge=225-18.9
export const highCrossings=[248,355,447]
export const overpass=(s:number):Place=>{
  const [x,y,z]=road(s)
  return (d,u=0,h=0)=>[x+d,y+h+24+.00019*d*d,z+u-.118*d]
}
// Both railings end at the same joint. In particular, no part of the
// brass guard on the spine crosses an entrance to one of the towers.
function guard(B:Batch,P:Place,a:number,b:number,u:number,post:boolean){
  if(b<=a+.001)return
  const panel=(l:number,h:number,r:number,k:number,skin:number,color:number)=>{
    B.quad(P(a,u+l,h),P(b,u+l,h),P(b,u+r,k),P(a,u+r,k),skin,color)
  }
  panel(0,.23,0,.298,metal,bronze)
  panel(0,.59,0,.636,metal,honey)
  panel(-.073,1.02,.073,1.02,metal,honey)
  panel(-.076,.91,-.076,1.02,metal,ochre)
  panel(.073,.908,.073,1.02,metal,honey)
  panel(-.074,.89,.073,.89,shade,bronze)
  if(post){
    for(const dx of [-.052,.052])
      B.quad(P(a-.068,u+dx),P(a+.068,u+dx),P(a+.068,u+dx,.95),P(a-.068,u+dx,.95),metal,honey)
    B.quad(P(a+.069,u-.052),P(a+.069,u+.052),P(a+.069,u+.052,.95),P(a+.069,u-.052,.95),metal,bronze)
    B.quad(P(a-.066,u-.052),P(a-.066,u+.052),P(a-.066,u+.052,.95),P(a-.066,u-.052,.95),metal,amber)
  }
}
function* spans(B:Batch,P:Place,from:number,to:number,bays:number,width:number,at:Visit,hero=false,aqueduct=false,spur=false){
  const length=(to-from)/bays
  const trim=hero?.26:.17
  const thick=hero?2.18:1.62
  for(let i=0;i<bays;i++){
    const p=from+i*length,base=P(p),stop=P(p+length)
    const low=2-Math.min(base[1],stop[1])
    const detail=hero&&p<591
    // Keep the arch tessellation close enough to the uphill curve
    // that its stone stays below the illuminated track.
    const n=detail?10:aqueduct?12:spur?11:3
    for(let j=0;j<n;j++){
      const a=p+j/n*length,b=p+(j+1)/n*length,age=at(a),next=at(b)
      const strip=(u:number,y:number,v:number,h:number,skin:number,color:number,scale=1)=>{
        B.quad(P(a,u,y),P(b,u,y),P(b,v,h),P(a,v,h),skin,color,a/8,0,b/8,scale,age,next)
      }
      strip(-width,0,width,0,stone,white,2*width/8)
      strip(-width,-thick,width,-thick,shade,0x997260)
      const w=p>81?(detail?.42:.316):.179
      if(!spur)strip(-w,.021,w,.021,metal,bronze)
      if(p>=inlet&&P===road){
        for(const sign of [-1,1]){
          const u=width*sign
          strip(u*.684,.058,u,.058,stone,0x435965,.22)
          strip(u*.71,.075,u*.785,.075,metal,honey)
          strip(u*.926,.075,u*1.035,.075,metal,amber)
          strip(u*.944,.073,u*.944,1.314,stone,white)
          strip(u*.936,1.32,u*1.005,1.32,metal,honey)
        }
      }
      if(p>=81){
        for(const e of [-1,1]){
          strip(e*w,.021,e*(w+.088),.027,metal,honey)
          strip(e*(w+.102),.019,e*(w+.147),.019,metal,ochre)
        }
      }
      if(!spur)strip(-w*.61,.029,w*.61,.029,light,0xffd586)
      for(const side of [-1,1]){
        const edge=side*width,face=(width+.09)*side
        strip(edge,-thick,edge,0,stone,bone,thick/8)
        strip(face,-.68,face,-.42,metal,amber)
        strip(face,-.41,face,-.29,light,white)
        strip(face,-.28,edge,.06,metal,0xffe9a0)
        if(aqueduct){
          strip(edge,-1.12,edge,-1.016,metal,ochre)
          strip(edge,.21,edge,.29,metal,amber)
          strip(edge,.57,edge,.68,metal,bronze)
          strip(edge,1.12,edge,1.22,metal,honey)
          strip(edge-.09,1.22,edge+.094,1.22,metal,amber)
          B.quad(P(a-.066,edge),P(a+.066,edge),P(a+.066,edge,1.22),P(a-.066,edge,1.22),metal,ochre)
        }
        if(detail){
          strip(edge*.653,.01,edge*.638,.01,shade,ochre)
          strip(edge*.631,.013,edge*.607,.013,metal,honey)
          strip(edge*.935,.014,edge*.765,.014,stone,0xcdb285,.12)
          strip(edge*.966,.028,edge*.914,.028,metal,amber)
          strip(edge*.784,.018,edge*.758,.018,metal,ochre)
          const u=parapet*side
          const gap=crossingAt(side,a,b)
          if(gap){
            guard(B,P,a,gap.begin.main,u,j%2===0)
            guard(B,P,gap.end.main,b,u,true)
          }else{
            if(side===1)strip(u-1.04,.017,u,.017,shade,0xbfa67c)
            guard(B,P,a,b,u,j%2===0)
          }
        }
      }
    }
    const post=hero?1.23:.94
    const s0=p+post,s1=p+length-post
    B.when=at(p)
    for(const side of [-1,1]){
      const q=P(p,width*side),z=P(p,-width*side)
      const a=p-post,b=p+post
      const u=width*side*.91
      B.quad(P(a,u,-.4),P(b,u,-.4),P(b,u,-q[1]-.6),P(a,u,-q[1]-.6),stone,white,0,0,.32,q[1]/8)
      B.quad(P(a,u,-q[1]-.62),P(a,-u,-z[1]-.62),P(a,-u,-1.38),P(a,u,-1.38),stone,0xd6bda2,0,0,.74,q[1]/8)
      B.quad(P(b,u,-q[1]-.62),P(b,-u,-z[1]-.62),P(b,-u,-1.38),P(b,u,-1.38),stone,bone,0,0,.75,q[1]/8)
      for(const [height,col] of [[-1.81,honey],[-2.39,bronze],[-q[1]+1.39,amber]]){
        const a0=a-.33,b0=b+.33
        B.quad(P(a0,u*1.12,height),P(b0,u*1.12,height),P(b0,u*1.12,height-.31),P(a0,u*1.12,height-.31),metal,col)
        B.quad(P(a0,u*1.12,height),P(b0,u*1.12,height),P(b0,u*.79,height),P(a0,u*.79,height),metal,honey)
      }
    }
    // Real curved soffits and narrow extruded mouldings around the
    // opening. The flight passes below three of them at full speed.
    const half=(s1-s0)/2,high=-thick-1.26
    const sill=Math.max(low,high-length*.388)
    const m=detail?16:aqueduct?32:10
    if(aqueduct){
      // Moulding follows the *actual* ellipse of the arch. The two
      // pilasters spring from feet which flare out at the waterline.
      const depth=width*1.022
      const offset=(x:number,y:number,further=0)=>P(p+x,depth+further,y)
      for(const [h,hw,r] of [[sill,1.12,.29],[sill+.79,1.41,.164],[-4.42,1.63,.16]]){
        B.quad(offset(-hw,h,r),offset(hw,h,r),offset(hw,h-.35,r),offset(-hw,h-.35,r),metal,honey)
      }
      const face=(a:number,b:number,d:number,e:number,z:number,color:number,mat:number)=>{
        B.quad(offset(a,b,z),offset(-a,b,z),offset(-d,e,z),offset(d,e,z),mat,color,0,0,.49,(b-e)*.095)
        for(const sign of [-1,1]){
          B.quad(offset(sign*a,b,z),offset(sign*a,b,-.71),offset(sign*d,e,-.71),offset(sign*d,e,z),stone,bone,0,0,.23,(b-e)*.11)
        }
      }
      face(.89,-2.19,1.1,sill+.11,.04,white,stone)
      face(.45,-3.27,.65,sill+.16,.22,ochre,metal)
      face(.273,-4.52,.439,sill+.28,.23,amber,metal)
      face(.78,sill,1.26,-base[1]+1.2,.13,bone,stone)
      face(1.29,-base[1]+2.97,1.58,-base[1]+1.314,.27,white,stone)
      face(1.66,-base[1]+1.43,1.939,-base[1]-.16,.32,honey,metal)
      // Brass rondel framed in the spandrel, lit with the viaduct.
      const cy=-8.28,radius=2.73
      const round=(i:number,d:number,z:number)=>offset(radius*d*Math.cos(TAU*i/26),cy+radius*d*Math.sin(TAU*i/26),z)
      for(let j=0;j<26;j++){
        const band=(a:number,b:number,u:number,v:number,mat:number,ink:number)=>
          B.quad(round(j,a,u),round(j+1,a,u),round(j+1,b,v),round(j,b,v),mat,ink)
        band(1,.94,.244,.32,metal,bronze)
        band(.94,.821,.32,.44,metal,honey)
        band(.821,.712,.44,.35,metal,ochre)
        band(.712,.303,.35,.36,stone,0x4e8482)
        band(.303,.17,.36,.59,metal,honey)
        band(.17,0,.59,.724,light,honey)
        if(j%2===0)band(.906,.53,.464,.491,metal,honey)
      }
    }
    // At its springing the vault has the colour of the pier it rises from.
    const vault=(j:number)=>{
      const k=ease(0,.8,Math.sin((j+.5)*Math.PI/m)),pier=j<m/2?bone:0xd6bda2
      const part=(s:number)=>Math.round(mix(pier>>s&255,0xa98366>>s&255,k))<<s
      return part(16)|part(8)|part(0)
    }
    const section=(j:number)=>{
      const theta=j*Math.PI/m
      return {s:s0+half*(1-Math.cos(theta)),y:sill+Math.sin(theta)*(high-sill)}
    }
    for(let j=0;j<m;j++){
      const a=section(j),b=section(j+1)
      const u=width*.87,top=-thick+.094
      B.quad(P(a.s,-u,a.y),P(b.s,-u,b.y),P(b.s,u,b.y),P(a.s,u,a.y),stone,vault(j),a.s/8,0,b.s/8,u*.25)
      for(const side of [-1,1]){
        const e=side*u,o=side*(u+.14)
        B.quad(P(a.s,e,top),P(b.s,e,top),P(b.s,e,b.y),P(a.s,e,a.y),stone,white,a.s/8,0,b.s/8,.6)
        B.quad(P(a.s,o,a.y+trim),P(b.s,o,b.y+trim),P(b.s,o,b.y),P(a.s,o,a.y),metal,honey)
        if(aqueduct){
          const crest=(h:number,k:number,l:number,col:number)=>B.quad(
            P(a.s,o+side*k,a.y+h),P(b.s,o+side*k,b.y+h),
            P(b.s,o+side*k,b.y+l),P(a.s,o+side*k,a.y+l),metal,col)
          crest(.56,.055,.379,bronze)
          crest(.69,.064,.56,amber)
          crest(.954,.069,.872,honey)
        }
        B.quad(P(a.s,o,a.y+trim+.23),P(b.s,o,b.y+trim+.23),P(b.s,o,b.y+trim+.05),P(a.s,o,a.y+trim+.05),light,0xffb533,a.s,0,b.s,1,at(a.s),at(b.s))
      }
    }
    yield
  }
}

function harbour(B:Batch){
  for(const [i,{s,r,foot,arrival,h}] of pylons.entries()){
    B.when=ignition(s)
    for(const side of [-1,1]){
      const [x,y,z]=foot(side)
      // Masonry to below water, splayed foot, windows and a copper cupola.
      const pillar:Course[]=[
        [r*1.84,-1,stone,bone],[r*1.81,1.71,stone,white],
        [r*1.293,3.2,metal,honey],[r*.98,y-3.7,stone,white],
        [r*1.287,y-2.44,metal,ochre],[r*1.37,y-1.66,metal,honey],
        [r*1.22,y+.52,stone,white],[r*.703,y+h*.418,stone,bone],
        [r*.904,y+h*.45,metal,ochre],[r*.872,y+h*.677,window,0x47848a],
        [r*.996,y+h*.702,metal,honey],[r*.867,y+h*.755,glass,0x238593],
        [r*.604,y+h*.808,glass,0x1c7677],[r*.222,y+h*.832,metal,honey],
        [r*.138,y+h*.989,metal,amber],[0,y+h,light,white]
      ]
      turning(B,x,z,pillar,arrival?14:8)
      if(arrival){
        const corner=(j:number,d:number,k=0)=>terminal(side,j/18,d,k)
        for(let j=0;j<18;j++){
          for(const [d0,d1,mat,col] of [[-1.21,0,metal,amber],[0,2.21,stone,white],[2.21,3.1,metal,honey]]){
            B.quad(corner(j,d0,-2.8),corner(j+1,d0,-2.8),corner(j+1,d1,-2.8),corner(j,d1,-2.8),mat,col)
          }
          B.quad(corner(j,-1.21,-2.8),corner(j+1,-1.21,-2.8),corner(j+1,-1.21,2.8),corner(j,-1.21,2.8),shade,bronze)
          B.quad(corner(j,3.1,-2.8),corner(j+1,3.1,-2.8),corner(j+1,3.1,2.8),corner(j,3.1,2.8),metal,honey)
        }
      }else{
        for(let j=0;j<16;j++){
          const a=j/16,b=(j+1)/16
          const p=cable(i,side,a)
          const bottom=road(s+a*bay*2,half*side)
          B.quad(p,cable(i,side,b),cable(i,side,b,.68),cable(i,side,a,.68),metal,honey)
          if(j%2===0){
            B.quad(p,[p[0],p[1],p[2]+.31],[bottom[0],bottom[1],bottom[2]+.31],bottom,metal,ochre)
            B.quad(p,[p[0]+.27,p[1],p[2]],[bottom[0]+.27,bottom[1],bottom[2]],bottom,metal,bronze)
          }
        }
      }
    }
  }
}

function* turnout(B:Batch,{a,route,begin,end}:typeof forks[number]){
  // Tuck the short overlap below the main paving. Continue the brass
  // inlay from the centreline, on top of the joined surface.
  const paving:Place=(s,u,h=0)=>{
    const p=route(s,u,h)
    if(s<=end.along+5)p[1]-=.089*(1-ease(mainHalf-.2,mainHalf+.23,Math.abs(station(p[0],p[2]).u)))
    return p
  }
  yield* spans(B,paving,6,a.len,Math.ceil(a.len/22),sideHalf,s=>answer(a,s),false,false,true)
  for(const {u,along} of [begin,end]){
    const n=Math.ceil((a.touch-along)/2)
    for(let i=0;i<n;i++)guard(B,route,mix(along,a.touch+1,i/n),mix(along,a.touch+1,(i+1)/n),u,i%2===0)
  }
  const n=Math.ceil(a.touch/1.16)
  for(let i=0;i<n;i++){
    const from=(a.touch+1)*i/n,to=(a.touch+1)*(i+1)/n
    const strip=(w:number,h:number,skin:number,color:number)=>{
      B.quad(route(from,-w,h),route(to,-w,h),route(to,w,h),route(from,w,h),skin,color,0,0,1,1,answer(a,from),answer(a,to))
    }
    strip(.42,.076,metal,bronze)
    strip(.31,.084,metal,honey)
    strip(.211,.092,light,0xffd586)
  }
}

function* causeway(B:Batch){
  yield* spans(B,road,-70,inlet,32,mainHalf,ignition,true)
  yield* spans(B,road,inlet,quay,bays,half,ignition)
  yield* spans(B,road,quay,1756,1,half,ignition)
  harbour(B)
  yield
  for(const fork of forks){
    yield* turnout(B,fork)
    const [x,y,z]=fork.route(fork.a.len)
    observatory(B,x,z,y+13,turret,fork.a.arrival)
    yield
  }
  for(const s of highCrossings){
    const crossing=overpass(s)
    yield* spans(B,crossing,-225,225,9,3.11,u=>slide(s,u),false,true)
    for(const sign of [-1,1]){
      const [x,y,z]=crossing(225*sign)
      observatory(B,x,z,y+46,19.1,slide(s,terraceEdge),false)
    }
  }
  // Twenty brass plates. One atlas in the roadway itself, so the
  // engraved numerals foreshorten and bank with the surface.
  for(let n=1;n<=tiles;n++){
    const s=n*pitch,u=((n-1)%5)/5,v=Math.floor((n-1)/5)/4
    const half=1.765
    B.when=primelights.includes(n)?lightsAt(n):300
    const pt=(side:number,dx:number,h:number)=>road(s+dx*half,side*half,h)
    for(const sign of [-1,1]){
      B.quad(pt(sign,-1,.019),pt(sign,1,.019),pt(sign,1,.218),pt(sign,-1,.218),metal,bronze)
      B.quad(pt(-1,sign,.019),pt(1,sign,.019),pt(1,sign,.218),pt(-1,sign,.218),metal,ochre)
    }
    B.quad(pt(-1,-1,.219),pt(-1,1,.219),pt(1,1,.219),pt(1,-1,.219),number,white,u+.001,v+.001,u+.199,v+.249)
    B.quad(road(s-1.89,-1.94,.048),road(s+1.89,-1.94,.048),road(s+1.89,1.86,.048),road(s-1.89,1.86,.048),shade,coal)
  }
}

type Course=[radius:number,level:number,skin:number,ink:number]
function turning(B:Batch,x:number,z:number,profile:Course[],n:number,from=0,to=TAU){
  const ring=(r:number,h:number,s:number):Vec=>[x+Math.sin(s)*r,h,z+Math.cos(s)*r]
  for(let i=1;i<profile.length;i++){
    const [r1,y1]=profile[i-1],[r2,y2,mat,col]=profile[i]
    // One arched pane per recess. Keep the mullions between the columns
    // on the 10, 16, 20 and 24-sided sections alike.
    const nScale=mat===window||mat===glass?1:1/n
    for(let j=0;j<n;j++){
      const a=mix(from,to,j/n),b=mix(from,to,(j+1)/n)
      B.quad(ring(r1,y1,a),ring(r1,y1,b),ring(r2,y2,b),ring(r2,y2,a),
        mat,col,j*nScale,0,(j+1)*nScale,1)
    }
  }
}
// Small islands beneath the districts. A walled quay, a ring of
// orange trees and a lower limestone shelf all meet the same water.
function garden(B:Batch,x:number,z:number,r:number,l:number,seed:number){
  const high=Math.min(l*.42,Math.max(3.4,r*.482))
  const d=r*(1.41+rand(seed)*.51)
  const beach:Course[]=[
    [d*1.07,-1,stone,white],[d,.97,stone,bone],[d*.968,high*.74,stone,0xc0a784],
    [d*.991,high*.763,metal,ochre],[d*.997,high*.836,metal,honey],
    [d*.953,high*.84,stone,bone],[d*.94,high,stone,white],[d*.159,high,stone,0x809448]
  ]
  turning(B,x,z,beach,24)
  // The crown of each garden occupies several receding planes. Where
  // islands flank the road we see their sides during the bank.
  const sprig=(rot:number,dist:number,w:number,h:number,base:number,style:number,across=1)=>{
    const dx=Math.sin(rot),dz=Math.cos(rot)
    const point=(u:number,y:number):Vec=>[x+dx*dist+u*dz,y,z+dz*dist-u*dx]
    const top=base+h*.42857*w,bottom=top-w*.42857
    B.quad(point(-w/2,top),point(w/2,top),point(w/2,bottom),point(-w/2,bottom),style,white,1-across,0,across,1)
  }
  const theta=(seed-.5)*.211
  const parts=11
  for(let j=0;j<parts;j++){
    const rot=theta+TAU*j/parts
    const crown=rand(j*31+seed),tier=rand(seed+j+1)
    const side=j%2
    sprig(rot,d*.846,d*(.813+.4*crown),.851,high-.5,grove,side)
    sprig(rot+.23,d*.689,d*(.697+.785*tier),.86,high-.53,grove,side)
    sprig(rot+.17,d*(1.092+.112*crown),d*(.94+.623*tier),.708,-.38,rock,side)
  }
}
export function silhouette(x:number,z:number,h:number,r:number,crowned=true){
  const seed=rand(x+z)
  const high=h+Math.max(3,r*.36)
  const scale=Math.min(r*.8,high*.218)
  const floor=high-scale*.91
  const top=floor+1.34
  const head=top+scale*.84
  const lift=r*(1.369+seed*.92)
  const spire=crowned&&seed>=.22
  const tip=spire?head+.925*lift+.885*r*.748:head+r*.747*.885
  return {seed,high,scale,floor,top,head,lift,tip,spire}
}
// A pulse runs up from the floor where the spur enters. Stamp every
// vertex with its own arrival, including the mirrored view and gardens.
export const climb=.898
export function lanternDelay(y:number,floor:number,top:number){
  return y>=floor ? climb*(y-floor)/(top-floor) : .32*(floor-y)/floor
}
function observatory(B:Batch,x:number,z:number,h:number,r:number,at:number,crowned=true){
  const first=B.vertices
  buildTower(B,x,z,h,r,at,crowned)
  const {tip}=silhouette(x,z,h,r,crowned)
  const sill=Math.max(1,h-(crowned?13:46))
  B.climbFrom(first,at,sill,tip)
}
function buildTower(B:Batch,x:number,z:number,h:number,r:number,at:number,crowned=true){
  B.when=at
  const {seed,high,scale,floor,top,head,lift,spire}=silhouette(x,z,h,r,crowned)
  const plinth=Math.min(r*.812,high*.44)
  const terrace=plinth+(floor-plinth)*.594
  const tint=seed<.34?0x579398:seed<.676?0x457c92:0x5b978f
  garden(B,x,z,r,high,seed)
  const stack:Course[]=[
    [r*1.13,-.5,stone,white],[r*1.106,plinth,stone,bone],[r*1.083,plinth+.5,metal,honey],
    [r,plinth+.67,metal,ochre],[r*.95,terrace,window,0x82c7cb],
    [r*1.06,terrace+.12,stone,white],[r*1.061,terrace+.5,light,0xffdf9c],
    [r*1.058,terrace+.932,metal,amber],[r*.837,terrace+1.064,stone,white],
    [r*.823,floor,window,0xa4e4df],[r*.883,floor+.11,metal,bronze],
    [r*.991,floor+.237,metal,honey],[r*.994,floor+.56,light,white],
    [r*.98,floor+.78,metal,amber],[r*.916,floor+.89,metal,bronze],
    [r*.858,floor+1.25,stone,white],[r*.83,floor+1.38,metal,honey]
  ]
  const N=crowned?20:24
  const hood=(a:number,b:number):Course=>[r*a,top+scale*b,glass,tint]
  stack.push(hood(.812,.116),hood(.74,.346),hood(.61,.584),hood(.446,.761),hood(.24,.856),
    [r*.217,top+.878*scale,metal,honey],[r*.206,top+.946*scale,metal,amber],[0,top+.969*scale,metal,honey])
  turning(B,x,z,stack,N)
  for(let j=0;j<N;j++){
    const a=TAU*j/N
    const face=(u:number,t:number,y:number):Vec=>[x+t*Math.sin(a)+u*Math.cos(a),y,z+t*Math.cos(a)-u*Math.sin(a)]
    const col=(y0:number,y1:number,r0:number,r1:number)=>{
      const dx=(j%4===0?.073:.041)*r
      const p=face(-dx,r*r0,y0),q=face(dx,r*r0,y0)
      const k=face(dx*.88,r*r1,y1),m=face(-dx*.88,r*r1,y1)
      B.quad(p,q,k,m,stone,white,0,0,.094,h/12)
      B.quad(p,face(-dx,r*(r0-.098),y0),face(-dx*.88,r*(r1-.089),y1),m,stone,0xd5ab74)
      B.quad(q,face(dx,r*(r0-.098),y0),face(dx*.88,r*(r1-.089),y1),k,stone,bone)
    }
    col(plinth,terrace+.12,1.045,.988)
    col(terrace+1,floor+.21,.91,.878)
    for(let i=stack.length-8;i<stack.length-2;i++){
      const [d,y]=stack[i],[e,l]=stack[i+1]
      const r0=.016*r
      B.quad(face(-r0,d+.062,y),face(r0,d+.062,y),face(r0,e+.062,l),face(-r0,e+.062,l),metal,j%3===0?honey:amber)
    }
  }
  const peak=(dist:number,base:number,j:number,scale:number)=>{
    const theta=j*TAU/4
    const dx=x+Math.sin(theta)*dist,dz=z+Math.cos(theta)*dist
    const spire:Course[]=[
      [.209*scale,base,metal,bronze],[.174*scale,base+scale*.28,window,0x73b6cc],
      [.19*scale,base+scale*.317,metal,honey],[.176*scale,base+scale*.36,metal,ochre],
      [.122*scale,base+scale*.486,glass,tint],[.066*scale,base+.551*scale,metal,honey],
      [.042*scale,base+.59*scale,light,honey],[.023*scale,base+.676*scale,metal,honey],
      [.012*scale,base+.879*scale,metal,honey],[0,base+scale*.885,light,white]
    ]
    turning(B,dx,dz,spire,10)
  }
  if(!spire){
    peak(0,head,0,r*.747)
    if(seed<.55)for(let i=0;i<4;i++)peak(r*.792,top-.4,i,r*.514)
    return
  }
  const tower:Course[]=[
    [.481*r,head-.43*scale,stone,white],[.362*r,head+.242*lift,window,0x62c8d2],
    [.482*r,head+.265*lift,metal,ochre],[.49*r,head+.298*lift,light,white],
    [.433*r,head+.327*lift,metal,honey],[.372*r,head+.346*lift,stone,bone],
    [.346*r,head+.72*lift,window,0x88bdbe],[.401*r,head+.732*lift,metal,amber],
    [.386*r,head+.755*lift,metal,honey],[.333*r,head+.798*lift,stone,white],
    [.281*r,head+.901*lift,glass,tint],[.167*r,head+.968*lift,glass,tint],
    [.124*r,head+lift,metal,honey],[0,head+lift,metal,ochre]
  ]
  turning(B,x,z,tower,16)
  for(let j=0;j<6;j++){
    const a=TAU*j/6
    const p=(l:number,u:number,y:number):Vec=>[x+r*l*Math.sin(a)+u*r*Math.cos(a),head+y*lift,z+r*l*Math.cos(a)-r*u*Math.sin(a)]
    for(const side of [-1,1]){
      const u=.043*side
      B.quad(p(.76,u,-.22),p(.46,u,.31),p(.384,u,.697),p(.32,u,-.31),stone,bone)
    }
    B.quad(p(.76,-.043,-.22),p(.76,.043,-.22),p(.46,.043,.31),p(.46,-.043,.31),stone,white)
    B.quad(p(.46,-.043,.31),p(.46,.043,.31),p(.395,.036,.73),p(.395,-.036,.73),metal,honey)
    B.quad(p(.4,-.028,.73),p(.4,.028,.73),p(.178,.013,1.22),p(.178,-.013,1.22),stone,white)
    // Above the lantern the strut stands free against the sky. Seen from the side
    // it needs a thickness, or it is a line that breaks into dots.
    for(const u of [-1,1])B.quad(p(.4,.028*u,.73),p(.364,.028*u,.73),p(.156,.013*u,1.22),p(.178,.013*u,1.22),stone,bone)
    B.quad(p(.364,.028,.73),p(.364,-.028,.73),p(.156,-.013,1.22),p(.156,.013,1.22),stone,0xd5ab74)
  }
  peak(0,head+.925*lift,0,r*.748)
  if(seed>.467)saturn(B,x,head+.59*lift,z,r*1.024,r*.027,.245*(x<0?1:-1),at+.37)
}
export const rings=[
  {y:408,r:135,tilt:.139,wire:3.74,on:141.91},
  {y:446,r:186,tilt:-.11,wire:3.98,on:142.12},
  {y:505,r:69,tilt:-.176,wire:2.04,on:142.36}
]
export function orbitPoint(y:number,r:number,tilt:number,a:number):Vec{
  const s=Math.sin(a)*r
  return [s*Math.cos(tilt),y+s*Math.sin(tilt),-1740+r*Math.cos(a)]
}
function saturn(B:Batch,x:number,y:number,z:number,r:number,thickness:number,tilt:number,t:number){
  const n=128,sections=6
  const a=(i:number,j:number):Vec=>{
    const u=TAU*i/n,v=TAU*j/sections
    const h=thickness*Math.sin(v)
    const d=r+thickness*Math.cos(v)
    const s=Math.sin(u)*d
    return [x+s*Math.cos(tilt)-h*Math.sin(tilt),y+s*Math.sin(tilt)+h*Math.cos(tilt),z+d*Math.cos(u)]
  }
  B.when=t
  for(let i=0;i<n;i++)for(let j=0;j<sections;j++){
    B.quad(a(i,j),a(i+1,j),a(i+1,j+1),a(i,j+1),j===1?orbit:metal,j<3?honey:ochre,i/n,0,(i+1)/n,1)
  }
}

type Island=[x:number,z:number,width:number,style:number,angle:number,at:number]
// Separate districts. A gently concave quay grounds the long paintings
// at a physical waterline, including the flanks of the central citadel.
export const islands:Island[]=[
  [-109,-14,124,0,.93,114.72],[-246,-155,191,1,.54,115.61],
  [-161,-268,202,0,.31,117.38],[196,-269,175,0,-.56,117.61],
  [301,-391,280,1,-.57,118.4],[-382,-438,391,1,.19,118.76],
  [-224,-466,222,0,.73,120.5],[159,-505,148,1,-.24,121.32],
  [-103,-556,171,1,.88,122.46],[205,-682,236,0,-.42,122.64],
  [-154,-724,223,0,.39,123.33],[376,-878,346,1,-.18,123.22],
  [-408,-993,436,1,.13,123.64],[-217,-1127,244,1,.23,124.1],
  [244,-1178,269,1,-.14,124.47],
  [-477,-1429,554,0,.41,124.77],[475,-1435,502,0,-.05,124.84],
  [-822,-1559,541,1,.32,125.02],[764,-1588,429,1,-.08,125.08],
  [0,-1740,1160,2,0,125.63]
]
export function shore(p:Island,u:number,v:number):Vec{
  const [x,z,w,style,a]=p
  const d=u-.5,central=style===2
  const bottom=central?.824+.071*(1-4*d*d):style===1?.943:.412
  const y=(bottom-v)*w*.5625
  const breadth=central?.158:.092
  return [x+w*d*Math.cos(a),y,z-w*d*Math.sin(a)-breadth*w*d*d*4]
}
function* districts(B:Batch){
  for(const p of islands){
    const [, , ,kind,,at]=p
    B.when=at
    const top=kind===1?.477:0,bottom=kind===0?.447:1
    const cols=kind===2?46:18
    for(let i=0;i<cols;i++){
      const u=i/cols,v=(i+1)/cols
      B.quad(shore(p,u,top),shore(p,v,top),shore(p,v,bottom),shore(p,u,bottom),
        kind===2?city:key,white,u,top,v,bottom)
    }
  }
  for(const [x,z,h,r,t] of [
    [-81,-49,27,11,114.18],[125,-224,18,12,118.827],
    [-89,-304,22,14,117.81],[112,-327,42,16,119.77],
    [-84,-400,27,9,118.43],[129,-399,47,22,118.92],
    [98,-526,29,12,120.4],[-81,-494,43,19,121.24],[70,-617,49,16,122.1],[-88,-722,31,18,123.11],
    [-272,-674,54,25,122.89],[275,-818,37,21,123.44],
    [-144,-920,39,22,123.6],[187,-1007,72,28,124.7]
  ]){
    observatory(B,x,z,h,r,t)
    yield
  }
  for(const {y,r,tilt,wire,on} of rings)saturn(B,0,y,-1740,r,wire,tilt,on)
}
// Pause only between complete arches and towers. A seek can finish the
// same batch immediately without rebuilding or changing the draw order.
export function* bridgeSections(){
  const batch=new Batch()
  yield* causeway(batch)
  yield* districts(batch)
  return batch.build()
}
export function bridgeGeometry(sections=bridgeSections()){
  let part=sections.next()
  while(!part.done)part=sections.next()
  return part.value
}
