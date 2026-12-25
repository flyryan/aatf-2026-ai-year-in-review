// Nine places where the film was not right at once, in the order of the film.
// Pictures and captions come from the project's own history: pictures.sh in
// art/ending/films. Those that show the film as it is are drawn from it: film.mjs.
export interface Story{id:string,name:string,at:string,says:readonly string[]}
export const stories:readonly Story[]=[
  {id:'swirl',name:'The swirl of lights',at:'0:58',says:[
    'Left, the whirl as it was. Right, a gold model built in Blender from the paper’s own flow. It is not in the film.',
    'The next try: nothing but window lights and their short trails. Switch the lights off and the whirl is gone.',
    'In the film: the windows leave the city and gather.']},
  {id:'firstcut',name:'The first cut',at:'1:50',says:[
    'Four frames of the first prototype: short lines that tell you nothing yet, and a Skunky who stands still.',
    'The same story in the film: what happened, when, and a picture that moves.']},
  {id:'windmill',name:'One puzzle, from March to November',at:'3:10 and 21:36',says:[
    'The whole mechanism as a Blender model: nine wheels, two bells, one marble.',
    'The bell before and after. It now hangs from a bracket, and a small hammer strikes it.',
    'In the film: in November the marble reaches the windmill.']},
  {id:'butterfly',name:'The glass butterfly',at:'3:25',says:[
    'Frames of a study clip made with Seedance 2.5. It shows how the feet reach for the key. It is not in the film.',
    'First landing. The body still looks at the camera, and both wings are behind it.',
    'Second landing. Side view, head down, one wing in front.',
    'In the film: its face to us, two lights for two successes.',
    'In the film: it lands, and the key flashes at that moment.']},
  {id:'typing',name:'“Make it snow.”',at:'5:30',says:[
    'Paws tested alone, from above. Seen with the whole body, the arms pointed past Skunky.',
    'A five-second study clip made with Seedance 2.5. It is not in the film.',
    'New arms with fixed lengths. The fingers bend, the elbows stay put.',
    'In the film: he blinks after Enter, then looks up.']},
  {id:'pool',name:'Up through the pool',at:'12:52',says:[
    'A study clip made with Seedance 2.5 comes up on the wrong side, behind Skunky. It is not in the film.',
    'The room as a simple Blender model. The red arrow is the camera.',
    'First version in the browser. The path is right, the face bends as it turns.',
    'In the film: Skunky looks down at us as we come up.',
    'A few seconds later: the lights gather into the vortex.']},
  {id:'dial',name:'The countdown we threw away',at:'23:10',says:[
    'The dial winds back 24 years, click by click. It is not in the film.',
    'It locks at 36 days, and sparks fly out behind it. It is not in the film.',
    'In the film: two lights, gold and red, draw one pattern together. They become the two paper birds.']},
  {id:'proved',name:'PROVED',at:'23:58',says:[
    'The first reveal, made overnight.',
    'Second try: the lights turn into solid gold letters.',
    'In the film: points of light drift in from the right.',
    'In the film: the word stays made of lights. The camera flies on through the O.']},
  {id:'pencil',name:'The hand with the pencil',at:'27:18',says:[
    'Before: the paw is a stiff knot around the pencil.',
    'Redrawn: the thumb lies across the pencil, two fingers tuck under it.',
    'In the film. The city, the whale and the music did not change.']}
]
