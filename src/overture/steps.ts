// For work that leaves something behind, all of it at once.
export function finish<T>(steps:Iterator<unknown,T>){
  let step=steps.next()
  while(!step.done)step=steps.next()
  return step.value
}
