// Whoever got wet. A dozen strokes, each one a written line that runs the
// length of a limb. Joints are in body heights with the ground at zero.
type P=[number,number]
export type Bone=[a:P,b:P,ra:number,rb:number]
export const most=22
const from=(p:P,a:number,l:number):P=>[p[0]+Math.sin(a)*l,p[1]+Math.cos(a)*l]
const near=(p:P,x:number,y:number):P=>[p[0]+x,p[1]+y]
export function running(phase:number):Bone[]{
  const lean=.30,rise=.026*Math.cos(phase*2+.9),hip:P=[0,.405+rise]
  const chest=from(hip,lean,.215),face=near(chest,.085,.150-.4*rise)
  const leg=(q:number):Bone[]=>{
    const swing=.22+.92*Math.sin(q),bend=.12+1.55*Math.max(0,Math.cos(q-.12))**1.3
    const knee=from(hip,Math.PI-swing,.20),foot=from(knee,Math.PI-swing+bend,.20),toe=from(foot,Math.PI-swing+bend-1.42,.075)
    return [[hip,knee,.060,.046],[knee,foot,.044,.036],[foot,toe,.040,.028]]
  }
  const flap=Math.sin(phase*2+.8),bob=.014*Math.sin(phase*2+.4)
  // An open book held over their head like a roof. It doesn't help much.
  const ridge=near(face,.004,.190+bob),back=near(ridge,-.225,-.088-.010*flap),front=near(ridge,.225,-.088+.010*flap)
  const hand=near(front,-.050,.004),elbow=near(chest,.215,.040+bob*.4)
  const swing=-.15-.95*Math.sin(phase),arm=from(chest,Math.PI-swing,.125),fist=from(arm,Math.PI-swing-1.45,.115)
  const hem=from(hip,Math.PI+.62+.16*flap,.165),tip=from(hem,Math.PI+1.05+.42*flap,.115),skirt=from(hip,Math.PI-.10+.10*flap,.10)
  return [...leg(phase+Math.PI),...leg(phase),
    [tip,hem,.014,.052],[hem,hip,.062,.084],[skirt,hip,.074,.084],[hip,chest,.084,.078],
    [arm,fist,.030,.028],[chest,arm,.042,.034],
    [near(chest,.02,.03),face,.036,.040],[near(face,-.020,.012),near(face,-.040,-.022),.078,.058],[face,near(face,.018,-.018),.074,.060],[near(face,.066,-.008),near(face,.080,-.020),.013,.011],
    [near(back,.028,-.030),near(ridge,-.012,-.036),.010,.012],[near(ridge,.012,-.036),near(front,-.028,-.030),.012,.010],
    [back,ridge,.013,.017],[ridge,front,.017,.013],
    [chest,elbow,.042,.034],[elbow,hand,.032,.027]]
}
// Sitting at a table by the window, getting it down on paper with a quill.
export function writing(b:number):Bone[]{
  const s=b*5.2,line=(b*.5)%1,nod=.010*Math.sin(b*.9)
  const chest:P=[-.13,.31],face:P=[.0,.545+nod],pen:P=[.27+.13*line,.100+.045*line+.012*Math.sin(s)]
  const hand:P=[pen[0]-.030,pen[1]+.040],elbow:P=[.06,.105],plume:P=[pen[0]+.040,pen[1]+.225]
  return [[[-.22,.02],chest,.17,.105],[chest,[-.045,.45],.058,.040],
    // Back of the head, brow, cheek and chin, a nose, lips, and hair in a knot.
    [near(face,-.046,.024),near(face,-.014,.034),.074,.066],[near(face,-.006,.010),near(face,.020,-.058),.060,.026],[near(face,-.060,-.030),near(face,.026,-.066),.036,.020],
    [near(face,.036,.016),near(face,.064,-.018),.022,.011],[near(face,.044,-.046),near(face,.047,-.047),.009,.008],
    [near(face,-.122,-.022),near(face,-.130,-.032),.034,.032],
    [[-.08,.33],elbow,.058,.046],[elbow,hand,.043,.030],[near(hand,.004,.004),near(pen,.004,.004),.018,.009],
    [pen,near(plume,-.008,-.090),.004,.008],[near(plume,-.008,-.110),near(plume,.006,-.010),.012,.040],[near(plume,.006,-.010),near(plume,.062,.115),.040,.004],
    [[.19,.062],[.55,.182],.012,.012],[[.47,.050],[.51,.16],.014,.014],[[-.4,.030],[.8,.030],.034,.034]]
}
