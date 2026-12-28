// What a WebGL context is set to. three.js remembers what it last set and leaves out what it thinks
// is already so. So whoever uses its context in between begins where the tape began, and puts
// everything back afterwards.
type GL=WebGL2RenderingContext
type Values=Record<number,unknown>
const switches=[3042,2884,2929,3024,32823,32926,32928,3089,2960,35977]
const values=[32773,32777,34877,32969,32968,32971,32970,3106,3107,2885,2931,2932,2928,2930,2886,2849,32824,10752,3088,2978,
  2961,2962,2967,2963,2964,2965,2966,2968,35725,34229,34964,36006,36010,36007,34016,35055]
const pixels=[3317,3314,3315,3316,32877,32878,37440,37441,37443]
const kinds:[number,number][]=[[3553,32873],[34067,34068],[32879,32874],[35866,35869]]
export interface Settings{on:boolean[],is:Values,units:unknown[][]}

export function settingsOf(gl:GL):Settings{
  const is:Values={}
  for(const k of [...values,...pixels])is[k]=gl.getParameter(k)
  const units:unknown[][]=[]
  for(let i=0;i<16;i++){gl.activeTexture(33984+i);units.push(kinds.map(([,k])=>gl.getParameter(k)))}
  gl.activeTexture(is[34016] as number)
  return {on:switches.map(k=>gl.isEnabled(k)),is,units}
}
export function set(gl:GL,{on,is,units}:Settings){
  const n=(k:number)=>is[k] as number,list=(k:number)=>is[k] as [number,number,number,number]
  switches.forEach((k,i)=>on[i]?gl.enable(k):gl.disable(k))
  gl.blendColor(...list(32773));gl.blendEquationSeparate(n(32777),n(34877));gl.blendFuncSeparate(n(32969),n(32968),n(32971),n(32970))
  gl.clearColor(...list(3106));gl.colorMask(...is[3107] as [boolean,boolean,boolean,boolean])
  gl.cullFace(n(2885));gl.clearDepth(n(2931));gl.depthFunc(n(2932));gl.depthMask(is[2930] as boolean)
  const [near,far]=list(2928);gl.depthRange(near,far)
  gl.frontFace(n(2886));gl.lineWidth(n(2849));gl.polygonOffset(n(32824),n(10752));gl.scissor(...list(3088));gl.viewport(...list(2978))
  gl.clearStencil(n(2961));gl.stencilFunc(n(2962),n(2967),n(2963));gl.stencilOp(n(2964),n(2965),n(2966));gl.stencilMask(n(2968))
  gl.useProgram(is[35725] as WebGLProgram|null);gl.bindVertexArray(is[34229] as WebGLVertexArrayObject|null)
  gl.bindBuffer(34962,is[34964] as WebGLBuffer|null);gl.bindBuffer(35052,is[35055] as WebGLBuffer|null)
  gl.bindFramebuffer(36009,is[36006] as WebGLFramebuffer|null);gl.bindFramebuffer(36008,is[36010] as WebGLFramebuffer|null)
  gl.bindRenderbuffer(36161,is[36007] as WebGLRenderbuffer|null)
  for(const k of pixels)gl.pixelStorei(k,is[k] as number)
  units.forEach((unit,i)=>{gl.activeTexture(33984+i);unit.forEach((t,j)=>{gl.bindTexture(kinds[j][0],t&&!gl.isTexture(t)?null:t as WebGLTexture|null)})})
  gl.activeTexture(n(34016))
}
