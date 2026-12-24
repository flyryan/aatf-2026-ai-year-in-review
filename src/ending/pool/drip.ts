import * as T from 'three'

// Water that runs down a pane after it has come up: beads with a trail, and
// a wet film that dries from the top.
export function drip(w:number,h:number,seed:number){
  const m=new T.ShaderMaterial({uniforms:{t:{value:0},seed:{value:seed*17.3+1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 at;void main(){at=uv*vec2(${w.toFixed(3)},${h.toFixed(3)});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 at;uniform float t,seed;
      float h(float x){return fract(sin(x*127.1+seed)*43758.5);}
      void main(){
        float sum=0.;
        for(int i=0;i<2;i++){
          float n=i==0?13.:23.,col=floor(at.x*n),c=h(col+float(i)*41.);
          float x=fract(at.x*n)-.5+.24*sin(at.y*(6.+5.*c)+c*20.);
          float fall=t*(.30+.75*c)*(.85+.15*sin(t*3.+c*9.));
          float head=${h.toFixed(3)}+.1-fall;
          float body=at.y-head;
          sum+=step(.38,c)*(exp(-x*x*50.)*smoothstep(0.,.03,body)*exp(-body*2.2)*.12+exp(-(x*x*34.+body*body*n*n*2.2))*.75);
        }
        float film=.05*smoothstep(.0,.5,at.y/${h.toFixed(3)}-t*.4+.4);
        float dry=exp(-t*.42);
        gl_FragColor=vec4(vec3(.42,.60,.62)*(sum*dry+film*dry),1.);
      }`})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m)
  mesh.renderOrder=5
  return mesh
}
