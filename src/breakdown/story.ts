import stages from '../../art/opus/story.json' with {type:'json'}

// How the film was made, a picture for each stage. Times count from the
// moment Claude was given the job.
export type Stage={time:string,title:string,text:string,image:string,alt:string}
export const story:Stage[]=stages
