import {AddEquation,CustomBlending,Mesh,OneFactor,OneMinusSrcAlphaFactor,Vector4,type ShaderMaterial,type Vector3} from 'three'
import type {Pane} from '../world/pane.ts'

// A picture that lights up from one spot, as a lamp does that is turned up. Outwards
// from there it is warm and faint, and the hall behind it still shows through.
export class Opening{
  private readonly ring={value:new Vector4(0,0,0,99)}
  private readonly of:Mesh[]
  constructor(private readonly pane:Pane){
    this.of=pane.root.children.filter((o):o is Mesh=>o instanceof Mesh)
    for(const o of this.of){
      const m=o.material as ShaderMaterial,end=m.fragmentShader.lastIndexOf('}')
      // Where all of it is there, this blending is none.
      Object.assign(m,{blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor})
      m.uniforms.ring=this.ring
      m.fragmentShader='uniform vec4 ring;\n'+m.fragmentShader.slice(0,end)+`
        float ahead=(ring.w-distance(w,ring.xyz)-.12*min(1.,ring.w)*(value(w.xy*1.3+w.z)-.5))/(.2+.34*ring.w);
        if(ahead<=0.)discard;
        float there=smoothstep(0.,1.,ahead),warm=exp(-ahead*1.6)*(1.-smoothstep(1.4,3.2,ring.w));
        gl_FragColor.rgb=gl_FragColor.rgb*(1.+vec3(1.5,.72,.12)*warm)+vec3(1.,.54,.18)*.09*warm;
        gl_FragColor*=there;
      }`
    }
  }
  // `k` from 0, where nothing is there, to 1, where all of it is. `reach` is how far
  // the light has come by then, in metres, and `from` the spot in the hall.
  set(k:number,from:Vector3,reach:number){
    const v=this.ring.value;v.set(from.x,from.y,from.z,k<1?reach*k**1.4+.02:99)
    if(k<=0)this.pane.root.visible=false
    // The spark on the glass is drawn after it.
    for(const o of this.of){(o.material as ShaderMaterial).transparent=k<1;o.renderOrder=k<1?-1:0}
    // The hall is lit by as much of the picture as there is.
    this.pane.panel.power*=k*k
  }
}
