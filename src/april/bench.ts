import {type C,paint,sheet,tint} from '../overture/paint.ts'
import {type Frame} from '../march/camera.ts'

// The rear of the bench and the rail on the wall have different
// vanishing points. Continue each along its own painted line.
export const backEdge=(x:number)=>465-.155*x
const shadow='#0b1924'
function leftWall(room:HTMLImageElement){
  const c=sheet(1080,960)
  c.scale(1.5,1.5);c.translate(720,0)
  for(const desk of [false,true]){
    c.save()
    // Join the projections on the bare panelling just below the rail.
    // Starting at the tabletop would leave the rail's copy of it visible.
    if(desk)c.clip(new Path2D('M-720 476L0 336V650H-720Z'))
    c.transform(-1,desk?.31:.195,0,1,0,0)
    c.drawImage(room,0,0,1000,562.5)
    c.restore()
  }
  c.fillStyle=tint(c,-446,0,0,0,shadow,'#0a1624dc','#10151e44','#0c1c2600')
  c.fillRect(-720,0,720,640)
  return c.canvas
}

// Follow the painted lip from (1000,492) to (712,562.5). A tall camera
// sees the front of the workbench and the shadow below it. All three
// surfaces stay in the room's coordinate system during the push.
export function prepareBench(wood:HTMLImageElement,room:HTMLImageElement){
  const c=sheet(2400,720)
  c.scale(1.5,1.5);c.translate(400,-470)
  c.save()
  c.transform(1,-.245,0,1,0,737)
  c.drawImage(wood,-400,-440,1600,443)
  c.fillStyle=tint(c,0,-220,0,0,'#bf7b3700','#eea95438','#4b1d0f44')
  c.fillRect(-400,-220,1600,221)
  c.restore()
  // Feather the last part of the painted top into the same walnut
  // grain that is on the desk in the preceding proof scene.
  c.globalCompositeOperation='destination-in'
  c.fillStyle=tint(c,0,476,0,559,'#fff0','#ffffff38','#ffffffae','#fff')
  c.fillRect(-400,470,1600,480)
  c.globalCompositeOperation='source-over'
  c.transform(1,-.245,0,1,0,737)
  c.fillStyle='#130e14'
  c.fillRect(-400,0,1600,570)
  // Recess the apron behind the projecting slab.
  c.drawImage(wood,-400,20,1600,317)
  c.fillStyle=tint(c,0,24,0,281,'#120c11','#1a0b0f54','#160b1044','#110d1299','#130e14')
  c.fillRect(-400,20,1600,320)
  paint(c,'M-400 138L1200 106V111L-400 143Z','#1a0d0d98')
  paint(c,'M-400 143L1200 111',null,1.6,'#bc71383a')
  c.save()
  c.clip(new Path2D('M-400 0H1200V24L-400 47Z'))
  c.drawImage(wood,-400,-40,1600,141)
  c.fillStyle=tint(c,0,0,0,42,'#3a170ec0','#ad5d224c','#2c130a44','#1e0c11b0')
  c.fillRect(-400,0,1600,50)
  c.restore()
  paint(c,'M-400 -4H1200V1H-400Z',tint(c,0,0,1100,0,'#351b12','#a96032','#d99a57','#744025'))
  paint(c,'M-400 1H1200 M-400 47L1200 24',null,1.7,'#2a130c')
  paint(c,'M-400 42L1200 20',null,1.1,'#df994c61')
  return {front:c.canvas,left:leftWall(room),wood}
}

export type Bench=ReturnType<typeof prepareBench>

// The night camera looks along the tabletop and then down at the
// paper. Extend the painted room at both sides and feather only the
// bare wood into the grain that continues under the page.
export function prepareNight(wood:HTMLImageElement,room:HTMLImageElement){
  const c=sheet(3000,1575)
  c.scale(1.5,1.5);c.translate(720,410)
  c.drawImage(leftWall(room),-720,0,721,640)
  c.save()
  c.transform(-1,-.385,0,1,2000,385)
  c.drawImage(room,0,0,1000,562.5)
  c.restore()
  c.drawImage(room,0,0,1000,562.5)
  c.fillStyle=tint(c,999,0,1176,0,'#0b192400','#101725df',shadow)
  c.fillRect(999,0,281,650)
  c.save()
  c.transform(1,.047,0,1,0,-25)
  c.drawImage(wood,-720,-479,2000,479)
  c.fillStyle=tint(c,0,-287,0,0,shadow,'#0b1b2afa','#0c1929d9','#251a16ae')
  c.fillRect(-720,-479,2000,479)
  paint(c,'M-720 -24H1280V4H-720Z',tint(c,0,-24,0,4,'#17191a','#392823','#151219'),1.5)
  paint(c,'M-720 -18H1280 M-720 -1H1280',null,1.4,'#86604457')
  c.restore()
  c.globalCompositeOperation='destination-in'
  for(const [x,width,slope,from,to] of [[-720,720,-.155,470,536],[0,1280,-.047,478,536]]){
    c.save()
    c.beginPath();c.rect(x,-410,width,1050);c.clip()
    c.transform(1,slope,0,1,0,0)
    c.fillStyle=tint(c,0,from,0,to,'#fff','#fffc','#fff5','#fff0')
    c.fillRect(x,-490,width,1240)
    c.restore()
  }
  return {wall:c.canvas,wood,ground:sheet(1,1)}
}
export type Night=ReturnType<typeof prepareNight>

export function moonlight(c:C,f:Frame,set:Night){
  c.fillStyle=shadow
  c.fillRect(f.left-1,f.top-1,f.width+2,f.width*f.h/f.w+2)
  c.save()
  c.transform(1,-.155,0,1,0,465)
  c.drawImage(set.wood,-864,-25,2230,1476)
  c.fillStyle=tint(c,0,0,0,567,'#f7c7933c','#7a34100e','#3016071c')
  c.fillRect(-864,-25,2230,1476)
  c.restore()
  c.drawImage(set.wall,-720,-410,2000,1050)
  if(f.left< -380){
    c.fillStyle=tint(c,-716,0,-380,0,shadow,'#0b1924b9','#0b192400')
    c.fillRect(f.left-1,f.top-1,-379-f.left,f.width*f.h/f.w+2)
  }
}

export function workshop(c:C,f:Frame,room:HTMLImageElement,bench:Bench){
  const bottom=f.top+f.width*f.h/f.w,x=f.left-1
  c.fillStyle=shadow
  c.fillRect(x,f.top-1,f.width+2,bottom-f.top+2)
  if(x<0)c.drawImage(bench.left,-720,0,721,640)
  c.drawImage(room,0,0,1000,562.5)
  if(f.top<30){
    // A window header and a beam above the casements. The light falls
    // off toward the ceiling instead of stretching the tops of the panes.
    c.save()
    c.transform(1,.047,0,1,0,-25)
    c.drawImage(bench.wood,-120,-330,1200,330)
    c.fillStyle=tint(c,0,-313,0,0,shadow,'#091d2aff','#10202dce','#37231565')
    c.fillRect(-120,-330,1200,330)
    paint(c,'M-120 -22H1080V3H-120Z',tint(c,0,-22,0,3,'#372318','#593b26','#251917'),1.5)
    paint(c,'M-120 -16H1050 M-120 -2H1050',null,1.5,'#b6854d65')
    c.restore()
  }
  if(bottom<=470)return
  c.save()
  c.clip(new Path2D('M-400 '+backEdge(-400)+'L0 465H1010V1450H-400Z'))
  c.fillStyle='#130e14'
  c.fillRect(-400,561,1400,Math.max(0,bottom-560))
  c.drawImage(bench.front,-400,470,1600,480)
  c.restore()
  if(x<0){
    c.fillStyle=tint(c,-398,0,0,0,shadow,'#0b1924f8','#0b192442','#0b192400')
    c.fillRect(x,0,-x,Math.max(0,bottom+1))
  }
}
