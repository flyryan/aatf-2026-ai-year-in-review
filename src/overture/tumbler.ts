// Glass in desk coordinates. The origin is the centre of the lip. The surface
// stays level even as the light and the scene reflected in it change.
import { startTimes } from './terminals.ts'
import { mix, smooth } from '../stage/math.ts'
import { oval, type C as Ctx, type Ink as Paint } from './paint.ts'

type Stop = [number, string]
const paths = new Map<string, Path2D>()

function shape(d:string) {
  let p=paths.get(d)
  if (!p) paths.set(d, p=new Path2D(d))
  return p
}
function fill(c:Ctx,color:Paint,d:string) {
  c.fillStyle=color
  c.fill(shape(d))
}
function stroke(c:Ctx,color:Paint,width:number,d:string) {
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke(shape(d))
}
function ramp(c:Ctx,x0:number,y0:number,x1:number,y1:number,...stops:Stop[]) {
  const g=c.createLinearGradient(x0,y0,x1,y1)
  for (const [f,k] of stops) g.addColorStop(f,k)
  return g
}
function glint(c:Ctx,x:number,y:number,w:number,h:number,k:string,angle=0) {
  c.save()
  c.translate(x,y)
  if(angle)c.rotate(angle)
  c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,k)
  g.addColorStop(1,k.slice(0,7)+'00')
  c.fillStyle=g
  c.fillRect(-1,-1,2,2)
  c.restore()
}

const wall='M-64 0 C-62 40 -55 133 -53 164 C-52 184 52 184 53 164 L64 0 C64 -16 -64 -16 -64 0Z'
export const glass=()=>shape(wall)
const water='M-55 59 C-55 46 54 45 55 59 L48 145 C47 162 -45 162 -48 145Z'
const skin='M-56 58 C-55 72 55 72 56 58 C57 44 -53 44 -56 58Z'

// The lamp sits above and to the left. Two reflected caustics cross just
// outside the plinth. Keep a dense core tight against the tabletop.
function foot(c:Ctx) {
  glint(c,35,188,98,23,'#2416308a',.24)
  glint(c,13,177,73,22,'#321817d0',.18)
  glint(c,-2,169,57,17,'#251512ed')
  fill(c,ramp(c,-23,168,77,201,[0,'#2e182654'],[1,'#25141c00']),
    'M-53 166 C-48 189 -12 211 28 214 Q80 217 108 197 Q91 181 47 161Z')
  glint(c,22,181,46,6,'#98beb283',-.12)
  glint(c,26,188,22,5,'#ffcf6f90',-.13)
  fill(c,'#94c7c2ac','M-20 179 Q13 185 54 170 Q47 179 31 181 L34 180 Q5 186 -20 179')
  fill(c,'#ffdd8f6e','M4 189 C27 191 28 181 40 190 Q29 185 24 191 L30 199 L21 192 Q10 193 4 189')
  oval(c,0,169,52,11,'#1c1513a8')
}

// The water acts as a short cylindrical lens, reversing the room across
// the axis and squeezing the image at the edges. The amber desk shows
// through. The part above the water has only the weak glass refraction.
function lens(c:Ctx,scene:HTMLCanvasElement|null) {
  c.save()
  c.clip(shape(wall))
  if(scene && scene.width && scene.height) {
    c.drawImage(scene,-88,-26,176,221)
    c.save()
    c.clip(shape(water))
    c.translate(0,12)
    c.scale(-1,1)
    const w=scene.width
    const n=10
    for(let i=-n;i<n;i++){
      const x=55*Math.sin(i*1.36/n)
      const right=55*Math.sin((i+1)*1.36/n)
      c.drawImage(scene,(i+n)*w/(2*n),0,w/(2*n),scene.height,x,-35,right-x+.18,222)
    }
    c.restore()
    // Cool secondary reflection of the far side of the room.
    c.save()
    c.scale(-1,-1)
    c.globalAlpha*=.18
    c.drawImage(scene,-94,-149,180,204)
    c.restore()
  }
  fill(c,ramp(c,-62,0,62,0,[0,'#567783d5'],[.13,'#ffebbe70'],[.37,'#c5ded467'],
    [.64,'#c6c5a680'],[.78,'#f8d39978'],[.91,'#6594ac60'],[1,'#203d55c3']),wall)
  fill(c,'#b7ded530','M-20 22 L12 17 L8 80 L-17 80Z')
  fill(c,'#ffedc64a','M14 16 L28 13 L25 60 L9 60Z')
  fill(c,'#1e3e4f59','M44 13 L57 9 L47 146 L32 136Z')
  fill(c,'#ffdf9e2b','M-3 -9 L30 -7 L27 7 L-1 8Z')
  c.restore()
}

function pool(c:Ctx) {
  c.save()
  c.clip(shape(water))
  fill(c,ramp(c,0,57,0,156,[0,'#1b4153b8'],[.28,'#25556ca6'],[.59,'#7cacb670'],
    [.88,'#abd8d44d'],[1,'#39536095']),water)
  fill(c,'#2e576977','M-55 87 Q10 119 44 81 L50 61 Q0 74 -54 61Z')
  fill(c,'#85c4ce45','M-5 66 L13 67 L10 136 L-9 145Z')
  fill(c,'#81cee55c','M-51 64 L-47 66 L-42 140 L-45 143Z')
  fill(c,'#cde3d957','M-42 128 Q-12 122 28 116 L43 130 L41 139 L-37 145Z')
  fill(c,'#ffc17848','M-44 103 Q-14 100 -3 108 L37 104 L42 145 L-36 145Z')
  glint(c,0,131,53,45,'#ffc6738d')
  glint(c,2,94,47,31,'#8ed7e259')
  fill(c,'#86e0dd95','M-24 75 L-18 76 Q-15 121 -19 121 L-21 112 L-22 125Z')
  oval(c,-20,78,2.9,2.6,'#a9eddd94')
  oval(c,-20,124,1.2,2.1,'#abf6e594')
  fill(c,'#9ddad48e','M24 84 Q29 76 34 77 Q35 88 32 110 C31 132 21 142 22 116Z')
  fill(c,'#c0f7df8e','M31 75 Q35 77 34 84 L27 80 L25 80 Q24 76 31 75')
  oval(c,33,73,1.2,2.2,'#9fd5d6aa',.8)
  oval(c,35,88,1,2.7,'#c6f8dbab')
  oval(c,22,90,.9,2,'#9ed4ceab',.6)
  oval(c,2,148,47,15,'#2c4f6063')
  c.restore()

  // Lower bevel. The base inverts a compressed image of the lamp.
  fill(c,ramp(c,-54,160,54,160,[0,'#162c41'],[.19,'#436675'],[.4,'#9bcfd1'],
    [.69,'#476a7a'],[.93,'#2c4554'],[1,'#182d40']),
    'M-53 145 Q0 165 53 144 L51 165 C46 180 -44 181 -51 165Z')
  fill(c,'#a7ddde7c','M-49 149 Q-18 163 45 151 L34 162 L12 165 Q-27 165 -49 149')
  fill(c,'#182b38a8','M-48 151 Q-24 166 -4 159 Q0 162 -38 167 L-42 165 L-30 163 L-48 164Z')
  fill(c,'#284653ce','M45 147 L47 163 L33 168 L39 163 Q34 157 16 161 L32 157Z')
  glint(c,0,165,37,11,'#fffcc9')
  fill(c,'#ffeeaf','M-31 164 Q-14 162 1 162 L-2 161 Q30 158 34 163 Q17 164 32 166 Q8 174 -17 171 Q-30 170 -18 168 Q-26 168 -31 164')
  oval(c,-3,165,19,1.9,'#fffee5')
  oval(c,34,164,6,2,'#afecda94',-.6)
  oval(c,-41,159,4,2,'#8bb9ce97',.6)
  fill(c,'#d3cfaa','M-50 142 C-44 156 37 159 50 142 C46 164 -46 163 -50 142')
  oval(c,0,147,44,7.8,'#33495ad9')
  fill(c,'#8ac1c4','M-41 146 C-31 140 31 138 41 146 C33 154 -30 158 -41 146')
  fill(c,'#bbefdc','M-34 146 Q-9 140 33 146 L12 150 L-22 151Z')
  oval(c,-2,148,22,1.7,'#fff4ca')
  stroke(c,'#fff9d2',1.05,'M-45 146 Q-30 157 10 154 M24 153 Q39 151 43 148')
}

function meniscus(c:Ctx) {
  fill(c,ramp(c,0,47,0,70,[0,'#688582'],[.28,'#c0bf9f'],[.57,'#98d2d6'],[1,'#5c868f']),skin)
  stroke(c,'#2c454eaf',1.35,skin)
  fill(c,'#fbe0ac9a','M-47 56 C-31 48 37 47 48 56 Q31 59 21 58 Q23 51 -47 56')
  fill(c,'#fce4b67d','M-43 58 Q-12 50 25 57 L18 61 L-32 63Z')
  fill(c,'#9dd7ce','M-4 66 Q9 63 12 60 Q26 57 41 59 Q34 65 -4 66Z')
  glint(c,1,61,37,7,'#c4eae6b2')
  fill(c,'#ffe3ac','M-40 54 C-31 48 40 48 45 56 L36 55 Q16 50 -40 54')
  fill(c,'#fffee8','M-52 58 Q-44 62 -34 61 L-37 63 Q-23 66 -8 66 Q-46 67 -52 58Z')
  fill(c,'#e3fbef','M-7 68 Q23 64 32 63 L29 65 Q24 67 -7 68')
  fill(c,'#e9f5e4','M27 53 Q42 54 47 58 L40 58 L36 56 L33 56Z')
  glint(c,-22,58,24,9,'#fff6cd8f')
}

function facets(c:Ctx) {
  const edge=ramp(c,-57,0,62,0,[0,'#fae8c8'],[.44,'#9fd8dd'],[.74,'#ddd6a5'],[1,'#a8e1ec'])
  stroke(c,'#172834',2.2,wall)
  fill(c,edge,'M-64 0 Q-61 6 -60 8 L-50 162 Q-50 166 -47 167 Q-53 166 -53 163Z')
  fill(c,'#83bac09f','M-58 11 L-57 13 L-46 146 L-49 147Z')
  fill(c,'#1a394891','M-54 24 L-53 24 L-44 141 L-47 139Z')
  fill(c,'#203b4ac2','M54 10 L58 8 L49 145 L43 150Z')
  fill(c,edge,'M57 7 L64 2 L53 164 L48 169 L49 163 L52 145 L48 146 L54 73Z')
  fill(c,'#e1f7e76b','M52 18 L56 14 L52 66 L47 124 L43 139 L49 74Z')
  fill(c,'#ffe9ae6d','M62 17 L60 67 L52 150 L52 139Z')
  fill(c,ramp(c,0,12,0,143,[0,'#fbd39885'],[.17,'#fff3d4ca'],[.56,'#ffeeda8d'],[1,'#fbfcdb17']),
    'M-46 16 Q-47 10 -41 13 L-29 15 Q-26 16 -26 20 L-22 145 L-33 146 L-40 125Z')
  fill(c,'#ffe6b94b','M-41 24 L-31 27 L-26 80 L-38 86Z')
  glint(c,-33,61,10,53,'#fff8de7c',-.055)
  glint(c,31,119,10,32,'#b8e6e13f',.093)
  fill(c,ramp(c,0,12,0,56,[0,'#fff1c797'],[1,'#ffdf9608']),'M28 15 L37 13 L34 52 L23 51Z')
  stroke(c,'#fff4c4ab',.8,'M-62 12 L-54 119 M62 22 L57 118')
  stroke(c,'#f6e4b9be',1.8,'M-51 163 C-49 178 46 184 51 163')
  stroke(c,'#b2d5de',.9,'M-49 167 Q-46 171 -30 173 M26 175 Q39 173 45 170')
}

function rim(c:Ctx) {
  const lip=ramp(c,-64,0,64,0,[0,'#dce4d2'],[.24,'#ffe8b1'],[.55,'#dad1b6'],[.75,'#eadcae'],[1,'#a5c0cc'])
  fill(c,lip,'M-64 0 C-64 -15 64 -15 64 0 C64 16 -64 16 -64 0Z M-59 0 C-59 11 59 11 59 0 C59 -11 -59 -11 -59 0Z')
  stroke(c,'#172c37e0',1.15,'M-59 0 C-59 11 59 11 59 0 Q59 -2 55 -3 M-59 0 Q-59 -3 -48 -5')
  stroke(c,'#20343e9c',.7,'M-64 0 C-63 16 63 16 64 0')
  fill(c,'#fff7cc','M-62 -1 Q-53 -10 -12 -10 Q-56 -8 -62 -1 M-53 6 Q-33 9 -11 10 Q-31 12 -53 6')
  fill(c,'#ffc7809f','M14 -10 Q39 -11 46 -7 L19 -9 M-35 8 Q-17 10 -6 10 L-22 11Z')
  glint(c,-23,10,20,5,'#ffc675a7')
  glint(c,25,-9,22,5,'#ffc66b94')
}

function sparkle(c:Ctx,x:number,y:number,m:number) {
  if (m<=.002)return
  c.save()
  c.translate(x,y)
  c.scale(m,m)
  glint(c,0,0,13,6,'#ffa53fbc')
  glint(c,0,0,5,3,'#ffe894')
  fill(c,'#fffad9c8','M-9 0 Q-.7 -.2 0 -4 Q.4 -.4 8 0 Q.4 .2 0 4 Q-.5 .4 -9 0')
  c.restore()
}

function pane(c:Ctx,open:number) {
  c.save()
  c.globalAlpha*=1-.775*open
  glint(c,0,0,17,12,'#ff8a4260')
  glint(c,0,0,12,9,'#ff7544cd')
  c.restore()
  const g=c.createRadialGradient(0,0,0,0,0,7.9)
  g.addColorStop(0,'#ffdd88')
  g.addColorStop(1,'#fcc36b')
  c.fillStyle=g
  c.fillRect(-6.6,-4.275,13.2,8.55)
}

// The five reflected panes flatten into the first five windows above the
// city. At 21 s the aperture is 150 world units wide, centred on (0,65).
function panes(c:Ctx,t:number,reduced:boolean) {
  const entry=smooth(16.45,17.9,t)
  const open=reduced?0:smooth(19.05,21,t)
  const dark=smooth(19.12,20.92,t)
  const flare=smooth(18.42,18.65,t)*(1-smooth(18.65,19.5,t))
  const breathe=reduced?0:Math.sin(t*1.72)
  c.save()
  if (dark>0) {
    c.save()
    c.globalAlpha*=dark
    glint(c,0,65,140,42,'#0a1b23')
    c.clip(shape(wall))
    c.fillStyle='#0a1b23'
    c.fillRect(-66,-12,132,192)
    c.restore()
    if(!reduced) {
      c.save()
      c.globalAlpha*=smooth(20.22,21,t)
      c.fillStyle='#0a1b23'
      c.fillRect(-500,-450,1000,1000)
      c.restore()
    }
  }
  if (!reduced)sparkle(c,48+flare*2,58+flare,flare*1.52)
  const power=t<0 ? .25+.04*breathe : mix(.28,1,entry)
  for(let j=-2;j<=2;j++) {
    const pulse=(t-startTimes[j+2]-.09)/.24
    const beat=reduced?0:Math.exp(-pulse*pulse)
    const x=j*mix(14.6,18,open)
    const y=mix(61.5-j*j*.58+.18*breathe,65,open)
    const warm=t>6&&t<12?smooth(startTimes[j+2]-.1,startTimes[j+2]+.12,t):1
    const glow=power*(.11+.89*warm+beat)
    c.save()
    c.globalAlpha*=Math.min(1,glow+.08*Math.sin((j+2)*.89+(reduced?0:t))*(1-open))
    if (open<.99) {
      c.save()
      c.globalAlpha*=1-open
      glint(c,x,8.9-j*j*.3,7,3,'#ffc450ce')
      oval(c,x,9.5-j*j*.3,4.3,.68,'#fff1b0')
      glint(c,x,y+6,7,12,'#ffd068ab')
      c.restore()
    }
    c.translate(x,y)
    c.rotate((1-open)*j*-.08)
    c.scale(mix(.57,1,open),mix(.39,1,open))
    pane(c,open)
    c.restore()
  }
  // Without a camera move, crossfade between two fixed scales instead.
  if(reduced && t>20.1) {
    const {width:w,height:h}=c.canvas
    c.globalAlpha*=smooth(20.1,21,t)
    c.resetTransform()
    c.fillStyle='#0a1b23'
    c.fillRect(0,0,w,h)
    c.translate(w*.26,h*.51)
    c.scale(w/150,w/150)
    for(let j=0;j<5;j++) {
      pane(c,1)
      c.translate(18,0)
    }
  }
  c.restore()
}

// The same light is caught on the glass and in the eye. The surface of
// the water stays still as the last lamps die away with the sound.
function reflectedCity(c:Ctx,t:number,city:HTMLCanvasElement) {
  const light=1-smooth(37.79,39.47,t)
  c.save()
  c.clip(shape(wall))
  c.globalAlpha*=light
  glint(c,0,71,68,68,'#081c27fa')
  c.globalCompositeOperation='screen'
  glint(c,0,61,63,35,'#ffcd745c')
  glint(c,-6,60,57,10,'#ffb85d84')
  const k=116/Math.min(city.width,city.height)
  c.translate(-2,61)
  c.scale(-k,.79*k)
  c.drawImage(city,-city.width/2,-city.height/2)
  c.restore()
}

export function drawTumbler(c:Ctx,t:number,reflected:HTMLCanvasElement|null,reduced:boolean,city?:HTMLCanvasElement,windows=true):void {
  c.save()
  c.lineCap='round'
  c.lineJoin='round'
  foot(c)
  lens(c,reflected)
  pool(c)
  // Close objects, such as the resting paw, also reach us directly.
  if(reflected?.width && reflected.height){
    c.save()
    c.clip(shape(water))
    c.globalAlpha*=.265
    c.drawImage(reflected,-112,-30,224,240)
    c.restore()
  }
  meniscus(c)
  if(city)reflectedCity(c,t,city)
  facets(c)
  rim(c)
  const sparkleTime=reduced?0:Math.min(39.5,t)
  sparkle(c,-26+Math.sin(sparkleTime*.7),-10,.57+.12*Math.cos(sparkleTime*1.8))
  sparkle(c,-20,10,.42+.1*Math.sin(sparkleTime*1.8))
  if(windows&&t<36) panes(c,t,reduced)
  c.restore()
}
