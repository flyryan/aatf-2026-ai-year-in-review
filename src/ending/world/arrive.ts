import {Mesh,ShaderMaterial,CustomBlending,NormalBlending,OneFactor,SrcAlphaFactor,OneMinusSrcAlphaFactor,type BufferGeometry} from 'three'

// The air between us and a thing ends at the thing, and the lens reads from the depth where
// that is. Clear glass that is only just coming would cut off all the air behind it at once: a
// dark rectangle, from one picture to the next. So while a thing comes or goes it draws its
// colour without depth, and this twin gives the depth to a growing part of the pixels. The
// lens takes the air from sixteen neighbours together: there it comes evenly.
// Lights without depth of their own would show that pattern. With `over` the thing is drawn after
// all of them for as long, and covers those behind it as far as it is there.
// `share` says in the shader how much of the thing is there, `cut` leaves out what it does
// not cover.
export function arrival(of:Mesh<BufferGeometry,ShaderMaterial>,share:string,declared:string,cut='',over?:number){
  const {uniforms,vertexShader,side}=of.material,order=of.renderOrder
  const twin=new Mesh(of.geometry,new ShaderMaterial({uniforms,vertexShader,side,colorWrite:false,transparent:true,
    fragmentShader:`${declared}
      void main(){${cut}
        if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=${share})discard;
        gl_FragColor=vec4(0.);
      }`}))
  twin.frustumCulled=of.frustumCulled;twin.renderOrder=of.renderOrder+.01;twin.visible=false
  return {twin,
    // How much is there, 0 to 1. All of it writes its own depth again.
    set(much:number){
      const all=much>=.999;of.material.depthWrite=all;twin.visible=!all&&much>.002
      of.renderOrder=all?order:over??order;twin.renderOrder=of.renderOrder+.01
    },
    dispose(){twin.material.dispose()}
  }
}
// For what lies behind the floor and all solid things. Called see-through, it would be drawn after
// them and cover them. So it keeps its place among the solid ones and is blended there.
export function behind(m:ShaderMaterial,much:number,depth=true){
  m.uniforms.there.value=much;m.depthWrite=depth&&much>=1
  m.blending=much<1?CustomBlending:NormalBlending
  m.blendSrc=SrcAlphaFactor;m.blendSrcAlpha=OneFactor;m.blendDst=m.blendDstAlpha=OneMinusSrcAlphaFactor
}
