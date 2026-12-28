import {type C,ease,mix,oval,pulse,sheet,spot} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'

// Tileable fBm. Two different samples advect the plume and break up the
// condensed rim. All positions are functions of the playhead, including
// the eddies, so a single-frame seek can land inside either impact.
const dim=256,mask=dim-1
function field(){
  const f=new Float32Array(dim*dim)
  for(let octave=0;octave<6;octave++){
    const n=1<<octave+2
    const noise=Float32Array.from({length:n*n},(_,i)=>rand(i*.192+n*3.21)-.5)
    for(let j=0;j<dim;j++){
      const y=j*n/dim,ip=Math.floor(y),v=ease(0,1,y-ip)
      const a=ip*n,b=((ip+1)%n)*n
      for(let i=0;i<dim;i++){
        const x=i*n/dim,k=Math.floor(x),u=ease(0,1,x-k),k1=(k+1)%n
        f[j*dim+i]+=mix(mix(noise[a+k],noise[a+k1],u),mix(noise[b+k],noise[b+k1],u),v)*.616**octave
      }
    }
  }
  return f
}
const texture=field()
const sample=(x:number,y:number)=>texture[((y&mask)<<8)+(x&mask)]

// Render the soft density of expanding vortex rings into a small light
// buffer. The optical depth is highest over the glider's last position.
export class Plume{
  private w=352
  private h=222
  private buf=sheet(this.w,this.h)
  private pixels=this.buf.createImageData(this.w,this.h)
  private fog=new Float32Array(this.w*this.h)
  private billow(x:number,y:number,r:number,density:number){
    const field=this.fog,w=this.w,h=this.h
    const x0=Math.max(0,Math.floor(x-r)),x1=Math.min(w,Math.ceil(x+r))
    const y0=Math.max(0,Math.floor(y-r)),y1=Math.min(h,Math.ceil(y+r))
    for(let j=y0;j<y1;j++){
      const v=(j-y)/r,base=1-v*v
      for(let i=x0;i<x1;i++){
        const u=(i-x)/r,a=base-u*u
        if(a>0)field[w*j+i]+=a*a*density
      }
    }
  }
  // These stand at 0 or 1 until their time comes. Safari builds its fast code for whole numbers
  // then, and has to throw it away for five pictures of 9 to 17 ms when they start to move.
  // From an array of this kind they are never taken for whole.
  private dials=new Float64Array(5)
  private light(){
    const w=this.w,h=this.h,data=this.pixels.data,fog=this.fog
    const thin=this.dials[0],shuffle=this.dials[1],drift=this.dials[2],turbulent=this.dials[3],cover=this.dials[4]
    data.fill(0)
    for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
      const tx=i*1.23+shuffle-drift*.27,ty=j*1.25+drift
      const a=sample(tx,ty),b=sample(ty+76,tx-51)
      const sx=(i+turbulent*a)|0,sy=(j+turbulent*b)|0
      if(sx<=1||sx>=w-2||sy<=1||sy>=h-2)continue
      const k=sy*w+sx,depth=fog[k]
      if(depth<.008)continue
      const noise=sample(i*2+drift*1.23,j*2+shuffle-drift)
      const weight=depth*(1+.34*noise)
      const nx=fog[k+2]-fog[k-2],ny=fog[k+w*2]-fog[k-w*2]
      const light=sat(.59+.21*noise+.29*a+.81*nx+ny+Math.min(depth,1)*.23)
      const rim=pulse(weight,.31,.13)
      const opacity=thin*cover*ease(.012,.37,weight)*ease(0,29,Math.min(i,j,w-i,h-j))
      const p=4*(j*w+i)
      data[p]=201+light*62+rim*6
      data[p+1]=161+light*88+rim*9
      data[p+2]=125+light*102+rim*7
      data[p+3]=255*opacity
    }
  }
  draw(c:C,x:number,y:number,age:number,main:boolean){
    if(age<=0||age>=1.62)return
    const fog=this.fog
    const seed=main?11:19,scale=main?.94:.64
    const pop=1-(1-sat(age/.265))**2.25
    const spread=ease(.13,1.16,age),ascend=ease(.03,1.51,age)
    const thin=1-ease(.29,1.5,age)
    c.save();c.translate(x,y);c.scale(scale,scale)
    c.save();c.globalCompositeOperation='screen';c.globalAlpha*=pulse(age,.19,.245)
    spot(c,0,-12,171,117,'#ffde88cb','#ffa84556','#ffac3800')
    c.restore()
    fog.fill(0)
    // Compression on contact, a broad burst to the sides, then lift.
    for(let i=0;i<24;i++){
      const u=rand(i*.87+seed*21),s=i%2===1?1:-1
      const a=i*2.4+seed,r=(20+22*rand(i+seed*3))*pop+9*ascend
      const roll=a+2.71*s*age
      const px=176+(28+48*u)*pop*Math.cos(a)+s*(31+42*u)*spread+14*spread*Math.cos(roll)
      const py=159-(9+25*Math.sin(a))*pop-ascend*(60+112*u)+Math.sin(roll)*14*spread
      this.billow(px,py,r,(.68+rand(i*.13+seed))*(1-.46*spread))
    }
    // The dense center conceals the exchange. Tendrils drift clear of the
    // card as its edge catches the light and tips up toward the reader.
    for(let k=-1;k<=1;k++){
      this.billow(176+k*44*pop,155-48*spread,62*pop,2.4*(1-ease(.24,.55,age)))
    }
    const drift=age*48,shuffle=seed*25
    const turbulent=(6+spread*24)*pop
    this.dials.set([thin,shuffle,drift,turbulent,ease(0,.136,age)])
    this.light()
    this.buf.putImageData(this.pixels,0,0)
    c.drawImage(this.buf.canvas,-176,-166)
    for(let i=0;i<21;i++){
      const angle=i*2.4+.3,spread=1-(1-sat(age/(.68+rand(seed+i)*.59)))**2
      const x=Math.cos(angle)*(116+32*rand(i))*spread
      const y=-17+Math.sin(angle)*59*spread-66*age+42*age*age
      const size=1.92*pulse(spread,.68,.233)
      if(size<.05)continue
      oval(c,x,y,size*.7,size*1.29,'#ffea9f',age+angle)
    }
    c.restore()
  }
}
