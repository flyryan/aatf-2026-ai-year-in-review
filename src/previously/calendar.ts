import {type C,ease,mix,sheet,spot,tint} from '../overture/paint.ts'
import {painted} from '../overture/kept.ts'

// The year lives in the sky of a 1376 × 768 illustration. Keep the original
// intact. Only the last numeral turns, on the surface of a small drum.
const six=new Path2D(`M988 89 L952 91
 C945 61 901 56 894 128 C929 92 992 116 992 174
 C992 213 966 242 929 242 C880 242 858 207 858 140
 C858 72 885 39 926 39 Q977 39 988 89 Z
 M897 177 C897 128 954 128 954 177 C954 222 897 226 897 177 Z`)
const seven=new Path2D(`M863 42 Q925 40 989 42 L988 72
 C949 125 933 178 930 237 L892 237
 C895 176 916 120 950 75 L863 75 Z`)

function numeral(path:Path2D){
  const g=sheet(540,620)
  g.scale(2,2);g.translate(-790,15)
  g.lineJoin='round'
  for(const [blur,width,light] of [[58,14,'#ffbe5890'],[36,12,'#ffba69bf'],[14,10,'#ffcd72ca'],
    [5,8.6,'#ffdb85'],[0,6.4,'#ffedac'],[0,4.4,'#ffffed']] as const){
    g.shadowColor=light;g.shadowBlur=blur;g.lineWidth=width;g.strokeStyle=light
    g.stroke(path)
  }
  return g.canvas
}

function sky(){
  const g=sheet(540,620)
  g.scale(2,2);g.translate(-790,15)
  // Follow the edge of the numeral, leaving the confetti on the old page.
  const patch=new Path2D('M859 62 Q895 1 961 28 Q1007 47 1002 111 Q1024 202 979 239 Q936 265 897 243 Q851 221 847 167 Q843 97 859 62')
  const color=tint(g,0,18,0,264,'#091837','#101e40','#172f51','#1c4269','#234c74')
  g.fillStyle=color;g.fill(patch)
  g.strokeStyle=color
  for(let d=28;d>0;d-=2){
    g.lineWidth=d;g.globalAlpha=.17;g.stroke(patch)
  }
  g.globalAlpha=1
  spot(g,999,276,90,72,'#fc765a80','#de675000')
  for(const [x,y] of [[929,230],[939,218],[951,210],[962,205],[976,201],[983,204],[996,200],[1003,206]]){
    g.strokeStyle=tint(g,x,y,997,268,'#ffce997d','#ffe5b3af','#ff8e7900')
    g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(997+(x-997)*.23,267-(267-y)*.23);g.stroke()
  }
  return g.canvas
}

const night=painted(sky),digit=painted(name=>numeral(name==='7'?seven:six))
export class Calendar {
  draw(c:C,t:number,low:boolean){
    const progress=low?+(t>=1):ease(.45,1.62,t)
    if(progress<1){
      c.save()
      c.beginPath();c.rect(775,0,310,301);c.clip()
      c.globalAlpha*=1-ease(.92,1,progress)
      c.drawImage(night(),790,-15,270,310)
      for(const [sprite,angle] of [[digit('7'),progress*1.72],[digit('6'),(progress-1)*1.72]] as const){
        if(Math.abs(angle)>1.64)continue
        if(Math.abs(angle)>.001){
          // Each strip foreshortens toward the rim. The two numerals never
          // dissolve through each other, even halfway through the rewind.
          const radius=165
          for(let j=0;j<155;j++){
            const a=Math.asin((j*2-155)/radius)+angle
            const b=Math.asin((j*2-153)/radius)+angle
            const y=140+radius*Math.sin(a),end=140+radius*Math.sin(b)
            if(end<=y||Math.abs(a)>1.25)continue
            c.save()
            c.globalAlpha*=(1-ease(100,136,Math.abs(y-140)))*(1-ease(1.44,1.64,Math.abs(angle)))
            c.beginPath();c.rect(790,y,270,end-y+.25);c.clip()
            const k=(end-y)/2
            c.drawImage(sprite,790,y-2*j*k,270,310*k)
            c.restore()
          }
        }else c.drawImage(sprite,790,-15,270,310)
      }
      c.restore()
    }
    if(!low&&t<1.95){
      c.save();c.globalCompositeOperation='screen'
      for(const [u,v,j] of [[218,176,1],[1161,164,2],[1047,298,3],[579,274,4]]){
        const level=(.12+.08*Math.sin(t*2.5+j*3.55))*(1-ease(1.52,1.95,t))
        c.save();c.globalAlpha*=level;spot(c,u,v,101,101,'#ffefab','#ffc86900');c.restore()
      }
      const glint=ease(1.21,1.57,t)*(1-ease(1.57,1.95,t))
      spot(c,mix(950,976,glint),210,54,54,'rgba(255,247,180,'+glint*.34+')','#ffdc7900')
      c.restore()
    }
  }
}
