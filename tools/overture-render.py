"""Record the finished browser frames with a deterministic clock and the uncompressed score.
Run from the project root after npm run opening and tools/overture-score.py.
For the combined edit, run npm run january and tools/january-score.py, then
add --january here. Use --chapter for the 40-second excerpt or --flight
for a 60 fps detail from the pencil stroke through the windmill reveal.
Use --november for the 1,540-second authoring cut or --november --chapter
for the November review at 60 fps, including the Numberphile interview.
Use --riemann for the standalone November feature, with --portrait for phones.
Use --october for the authoring cut or --october --chapter for the 60 fps
October review with chapter markers from the scene guide.
Use --september for 873 seconds, --chapter for the last 200, or --handoff for the London flight.
Use --august for the first 673 seconds or --august --chapter for the last 93.
Use --july for 580 seconds or --july --chapter for the new 82 seconds.
Use --june for the first 498 seconds or --june --chapter for 124 seconds.
Use --june --window for the factory, rain, chip and scanner at 60 fps.
Use --may for the first 374 seconds or --may --chapter for 136 seconds.
Use --may --hall for the butterfly, the racks and the newspaper at 60 fps.
Use --may --lamp for the 60 fps move from the plant to Google I/O.
Use --may --typing for a 60 fps detail of the keyboard and the change of weather.
Use --april for the first 238 seconds or --april --chapter for 69 seconds.
Use --april --flyby for the wing wipe into the workshop.
Use --april --glasswing for the 28-second pan and Mythos story at 60 fps.
Use --april --rally for the flight, printing press and table tennis at 60 fps.
Use --april --ace for the last 11 seconds with the rally and scorecard.
Use --march for the first 169 seconds, --march --chapter for 38 seconds or --march --bridge for the 60 fps handoff.
Use --february for the full 131 seconds or --february --chapter for 39 seconds.
Use --february --puzzle for the 18-second music box sequence at 60 fps.
"""
from base64 import b64decode
from pathlib import Path
from subprocess import Popen,PIPE,check_output
from time import monotonic
import argparse
import json
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser()
args.add_argument("--november",action="store_true")
args.add_argument("--october",action="store_true")
args.add_argument("--september",action="store_true")
args.add_argument("--handoff",action="store_true")
args.add_argument("--overnight",action="store_true")
args.add_argument("--detail",choices=["vault","cabin"],help="Render the archive door or airship window from the assembled film")
args.add_argument("--thames",action="store_true",help="Follow the London flight from the final seconds of August")
args.add_argument("--boundaries",action="store_true",help="Audition 12 seconds around each chapter mark")
args.add_argument("--portrait",action="store_true")
args.add_argument("--window-study",action="store_true",help="Record only the separate window-light preview")
args.add_argument("--riemann",action="store_true",help="Record November’s Riemann feature")
args.add_argument("--navier",action="store_true",help="Record September's Navier–Stokes feature")
args.add_argument("--portal",action="store_true",help="Review the library to observatory move in --navier at 60 fps")
args.add_argument("--january",action="store_true")
args.add_argument("--february",action="store_true")
args.add_argument("--august",action="store_true")
args.add_argument("--july",action="store_true")
args.add_argument("--june",action="store_true")
args.add_argument("--may",action="store_true")
args.add_argument("--window",action="store_true")
args.add_argument("--hall",action="store_true")
args.add_argument("--lamp",action="store_true")
args.add_argument("--typing",action="store_true")
args.add_argument("--april",action="store_true")
args.add_argument("--rally",action="store_true")
args.add_argument("--flyby",action="store_true")
args.add_argument("--ace",action="store_true")
args.add_argument("--glasswing",action="store_true")
args.add_argument("--march",action="store_true")
args.add_argument("--bridge",action="store_true")
args.add_argument("--chapter",action="store_true")
args.add_argument("--flight",action="store_true")
args.add_argument("--puzzle",action="store_true")
args.add_argument("--threads",type=int,default=0,help="Limit FFmpeg worker threads. Zero selects automatically.")
opts=args.parse_args()
if opts.november and any(v for k,v in vars(opts).items() if k not in ("november","chapter","portrait","threads")):
    args.error("Choose --november by itself or with --chapter and --portrait.")
if opts.portal and not opts.navier:
    args.error('Use --navier --portal for the water transition.')
if opts.threads<0:
    args.error('The thread count must be nonnegative.')
if opts.flyby and (not opts.april or opts.chapter or opts.rally or opts.ace or opts.glasswing):
    args.error("Use --april --flyby for the transition to the printing press.")
if opts.glasswing and (not opts.april or opts.chapter or opts.rally):
    args.error("Use --april --glasswing for the Mythos story.")
if opts.rally and (not opts.april or opts.chapter):
    args.error("Use --april --rally for the flight through the publication date.")
if opts.ace and (not opts.april or opts.chapter or opts.rally or opts.glasswing):
    args.error("Use --april --ace for the table tennis scene alone.")
if opts.overnight and (not opts.september or opts.chapter or opts.handoff or opts.boundaries):
    args.error('Use --september --overnight for the music box to dawn.')
if opts.boundaries and (not opts.september or opts.chapter or opts.handoff):
    args.error('Use --september --boundaries by itself.')
if opts.detail and (not opts.september or opts.chapter or opts.handoff or opts.overnight or opts.thames or opts.boundaries):
    args.error("Use --september --detail with a single shot name.")
if opts.thames and (not opts.september or opts.chapter or opts.handoff or opts.overnight or opts.boundaries):
    args.error('Use --september --thames for the approach over the river.')
if opts.handoff and (not opts.september or opts.chapter):
    args.error('Use --september --handoff for the London flight.')
if opts.october and any((opts.september,opts.august,opts.july,opts.june,opts.may,opts.april,opts.march,opts.february,opts.january,opts.flight)):
    args.error('Choose one cut at a time.')
if opts.september and any((opts.august,opts.july,opts.june,opts.may,opts.april,opts.march,opts.february,opts.january,opts.flight)):
    args.error("Choose one cut at a time.")
if opts.august and any((opts.july,opts.june,opts.may,opts.april,opts.march,opts.february,opts.january,opts.flight)):
    args.error('Choose one cut at a time.')
if opts.july and (opts.june or opts.may or opts.april or opts.march or opts.february or opts.january or opts.flight):
    args.error("Choose one cut at a time.")
if opts.june and (opts.may or opts.april or opts.march or opts.february or opts.january or opts.flight):
    args.error("Choose one cut at a time.")
if opts.may and (opts.april or opts.march or opts.february or opts.january or opts.flight):
    args.error('Choose one cut at a time.')
if opts.window and (not opts.june or opts.chapter):
    args.error('Use --june --window for the sewing room transition.')
if opts.hall and (not opts.may or opts.chapter or opts.lamp or opts.typing):
    args.error("Use --may --hall to review the server and funding shots.")
if opts.lamp and (not opts.may or opts.chapter or opts.typing):
    args.error("Use --may --lamp for the power plant transition.")
if opts.typing and (not opts.may or opts.chapter):
    args.error("Use --may --typing for the windmill edit.")
if opts.april and (opts.march or opts.february or opts.january or opts.flight):
    args.error('Choose one cut at a time.')
if opts.bridge and (not opts.march or opts.chapter):
    args.error("Use --march --bridge for the transition from the phone into the game.")
if (opts.march and opts.february) or ((opts.march or opts.february) and (opts.january or opts.flight)):
    args.error('Choose one cut at a time.')
if opts.puzzle and (not opts.february or opts.chapter):
    args.error('Use --february --puzzle for the music box sequence.')
january=not (opts.november or opts.october or opts.september or opts.august or opts.july or opts.june or opts.may or opts.april or opts.march or opts.february) and (opts.january or opts.chapter or opts.flight)
edition="November" if opts.november else "October" if opts.october else "September" if opts.september else "August" if opts.august else "July" if opts.july else "June" if opts.june else "May" if opts.may else "April" if opts.april else "March" if opts.march else "February" if opts.february else "January" if january else "Opening"
base="AATF-2026-"+edition
chapter_dir=Path("art")/edition.lower()
sheet=json.loads((chapter_dir/"cues.json").read_text()) if opts.november or opts.october else None
offset=(sheet["start"] if sheet else 673 if opts.september else 580 if opts.august else 498 if opts.july else 374 if opts.june else 238 if opts.may else 169 if opts.april else 131 if opts.march else 92 if opts.february else 52) if opts.chapter else 0
duration=(sheet["start"]+sheet["duration"] if sheet else 873 if opts.september else 673 if opts.august else 580 if opts.july else 498 if opts.june else 374 if opts.may else 238 if opts.april else 169 if opts.march else 131 if opts.february else 92 if january else 52)-offset
w,h=(1080,1920) if opts.portrait else (1920,1080)
stem=base+("-Only" if opts.chapter else "")+("-Portrait" if opts.portrait else "")
chapter_review=sheet is not None and opts.chapter
fps=60 if chapter_review else 30
extra=[]
if opts.window:
    stem=base+"-Window"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=463,35,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-force_key_frames","1,6.06,8.8,12,13.38,14.34,15.47,17.25,23.25,24,26.60,27.59,28.58,29.75,30.72,33","-af","afade=t=in:d=0.09"]
elif opts.hall:
    stem=base+"-Hall"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=343,18,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-force_key_frames","1,3.79,6.57,11,12.48,16","-af","afade=t=in:d=0.02,afade=t=out:st=17.67:d=0.33"]
elif opts.lamp:
    stem=base+"-Lamp"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=276,22,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-force_key_frames","6.10,7.44,10.12,11.39,18.40","-af","afade=t=in:d=0.02,afade=t=out:st=21.58:d=0.42"]
elif opts.typing:
    stem=base+"-Typing"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=297,13,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-force_key_frames","1,2.58,5.15,12","-af","afade=t=in:d=0.02,afade=t=out:st=12.55:d=0.45"]
elif opts.glasswing:
    stem=base+"-Glasswing"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=169,28,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-force_key_frames","4,10,15,20","-af","afade=t=in:d=0.012,afade=t=out:st=27.5:d=0.5"]
elif opts.flyby:
    stem=base+"-Flyby"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=207,13,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t","13","-force_key_frames","5,8.46,9,10.42","-af","afade=t=in:d=0.04,afade=t=out:st=12.68:d=0.32"]
elif opts.rally or opts.ace:
    stem=base+("-Ace" if opts.ace else "-Rally")+("-Portrait" if opts.portrait else "")
    offset,duration,fps=(227,11,60) if opts.ace else (207,31,60)
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-force_key_frames","3.58,5.08" if opts.ace else "9,20,23.58,25.08","-af","afade=t=in:d=0.012"]
elif opts.bridge:
    stem=base+"-Bridge"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=149,20,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-force_key_frames","9","-af","afade=t=in:d=0.012"]
elif opts.puzzle:
    stem=base+"-Puzzle"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=113,18,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-force_key_frames","8","-af","afade=t=in:d=0.012"]
elif opts.flight:
    stem=base+"-Flight"+("-Portrait" if opts.portrait else "")
    offset,duration,fps=60,17,60
    w,h=(720,1280) if opts.portrait else (1280,720)
    extra=["-t",str(duration),"-af","afade=t=in:d=0.02,afade=t=out:st=16.74:d=0.26"]
elif opts.overnight:
    stem=base+"-Overnight"+("-Portrait" if opts.portrait else "")
    offset,duration=124,16
    extra=["-t","16","-af","afade=t=in:d=0.08,afade=t=out:st=15.62:d=0.38"]
elif opts.boundaries:
    stem=base+"-Transitions"+("-Portrait" if opts.portrait else "")
    w,h=(720,1280) if opts.portrait else (1280,720)
    cuts=[52,92,131,169,238,374,498,580,673]
    offset,duration=0,len(cuts)*12
    # Each extract has an uninterrupted six seconds either side. Fade the
    # outside edges only, and never change the levels at the actual cuts.
    slices=[f"[1:a]atrim={at-6}:{at+6},asetpts=PTS-STARTPTS,afade=in:d=0.13,afade=out:st=11.68:d=0.32[m{i}]"
            for i,at in enumerate(cuts)]
    combine="".join(f"[m{i}]" for i in range(len(cuts)))+f"concat=n={len(cuts)}:v=0:a=1[a]"
    extra=["-filter_complex",";".join(slices+[combine]),"-map","0:v:0","-map","[a]","-t",str(duration)]
elif opts.detail:
    stem=base+"-"+opts.detail.title()+("-Portrait" if opts.portrait else "")
    offset,duration={"vault":(525,11),"cabin":(607,12)}[opts.detail]
    extra=["-t",str(duration),"-af",f"afade=in:d=0.06,afade=out:st={duration-.31}:d=0.31"]
elif opts.thames:
    stem=base+"-Thames"+("-Portrait" if opts.portrait else "")
    offset,duration=671,15
    extra=["-t","15","-af","afade=in:d=0.08,afade=out:st=14.52:d=0.48"]
elif opts.handoff:
    stem=base+"-Handoff"+("-Portrait" if opts.portrait else "")
    offset,duration=664,47
    extra=["-t","47","-af","afade=t=in:d=0.08,afade=t=out:st=46.45:d=0.55"]
elif sheet or opts.september or opts.august or opts.july or opts.june or opts.may or opts.april or opts.march or opts.february:
    points=[t-offset for t in (52,63,72,82,92,105,113,121,131,140,149,158,169,173,179,184,189,197,207,216,227,230.58,232.08,238,247,257,265,271,276,287,294.4,298,309,314,320.5,323,334,344,354,361,366.28,374,383,393,398.96,404,414,425,434,443,453,458.56,464,478,487,489.60,490.59,491.58,492.75,493.72,496,498,505,512,518,526,534,541,548,554,562,569,576.90,580,586,592,600,606,612,618,626,632,638,645,651,657,665,669.9,672) if offset<t<offset+duration]
    if opts.september or (sheet and not opts.chapter):
        september=json.loads(Path("art/september/cues.json").read_text())
        # Preserve repeating thirds. Rounding 6 2/3 to 6.66667 makes
        # FFmpeg wait until frame 201 instead of cutting at frame 200.
        points.extend(september['start']-offset+s['bar']*september['beats']*60/september['bpm']
                      for s in september['shots'] if s['bar'] or not offset)
    if opts.november and not opts.chapter:
        october=json.loads(Path("art/october/cues.json").read_text())
        points.extend(october['start']+s['start'] for s in october['shots'])
    if sheet:
        points.extend(sheet['start']+s['start']-offset for s in sheet['shots'] if s['start'] or not offset)
    if opts.november:
        # The feature is one chapter in the guide. Keep its internal cuts
        # independently seekable on the authoring clock, too.
        edit=json.loads(Path("art/riemann/edit.json").read_text())
        starts={s['id']:s['start'] for s in sheet['shots']}
        # November keeps flying after the standalone feature. Its extra
        # bars belong entirely to the city, after the last internal cut.
        desk,city,*_=sheet['inserts']
        elapsed=city['at']+desk['seconds']-starts['riemann']
        if not max(edit['cuts'].values())<=elapsed<=edit['duration']:
            raise ValueError("The city extension must follow the last Riemann cut")
        if starts['unforced']-starts['riemann']!=edit['duration']+city['seconds']:
            raise ValueError("Check the extended Riemann edit against the November cue sheet")
        feature=sheet['start']+starts['riemann']-offset
        points.extend(feature+t for t in edit['cuts'].values() if t>0)
    extra=["-force_key_frames",",".join(map(str,sorted(points)))]
    if opts.chapter:
        extra+=["-af","afade=t=in:d=0.012"]
elif january and not opts.chapter:
    extra=["-force_key_frames","52,63,72,82"]
directory=Path("working")/(edition.lower() if edition!="Opening" else "overture")
if opts.riemann:
    if any(value for key,value in vars(opts).items() if key not in ("riemann","portrait","threads")):
        args.error("Use --riemann on its own or with --portrait.")
    base="AATF-2026-Riemann"
    edition="Riemann"
    directory=Path("working/riemann")
    stem=base+("-Portrait" if opts.portrait else "")
    edit=json.loads(Path("art/riemann/edit.json").read_text())
    duration=edit["duration"]
    fps=60
    extra=["-t",str(duration),"-force_key_frames",",".join(str(n) for n in edit["cuts"].values() if n>0)]
elif opts.window_study or opts.navier:
    if edition != "Opening" or (opts.window_study and opts.navier):
        args.error("Choose one standalone study.")
    if opts.window_study:
        base="AATF-2026-Opening-Lights"
        offset,duration=21,17
        extra=["-t","17","-af","afade=t=in:d=0.07,afade=t=out:st=16.68:d=0.32"]
    else:
        directory=Path("working/september")
        base="AATF-2026-Navier-Stokes"
        edition="Navier–Stokes"
        duration=60
        extra=["-t","60","-force_key_frames","4,7,10,13,16,20,23,26,29,32,35,38,42,46,48,53,57"]
    stem=base+("-Portrait" if opts.portrait else "")
    if opts.portal:
        stem+="-Portal"
        offset,duration,fps=24,12,60
        w,h=(900,1600) if opts.portrait else (1600,900)
        extra=["-t","12","-af","afade=t=in:d=0.07,afade=t=out:st=11.75:d=0.25"]
has_interview=opts.riemann or opts.november
if has_interview:
    credit=Path("art/riemann/credit.txt").read_text().strip()
    extra+=["-metadata","comment="+credit]
temporary=directory/(stem+".mp4")
audio=directory/("review.wav" if sheet or opts.september else "score.wav")
if opts.november:
    # Catch a pre-insert master before starting a long export.
    info=json.loads(check_output(["ffprobe","-v","error","-select_streams","a:0","-of","json",
                                  "-show_entries","stream=sample_rate,channels,duration_ts",str(audio)]))
    sound=info["streams"][0]
    if int(sound["sample_rate"])!=48000 or sound["channels"]!=2 or int(sound["duration_ts"])!=(offset+duration)*48000:
        raise ValueError("Check the November stereo master against the cue sheet")
markers=[]
if chapter_review:
    # Keep the movie's navigation in step with the private guide. Include
    # public scene titles only, never local reviewer notes or the key.
    titles=json.loads((chapter_dir/"guide.json").read_text())
    metadata=temporary.with_suffix(".ffmeta")
    rows=[";FFMETADATA1","artist=AI Acceleration Task Force","album=AATF’s 2026 AI Year in Review"]
    for index,shot in enumerate(sheet["shots"]):
        begin=shot["start"]
        end=sheet["shots"][index+1]["start"] if index+1<len(sheet["shots"]) else duration
        title=titles[shot["id"]]["title"].strip()
        if not 0<=begin<end<=duration or not title or len(title.splitlines())!=1:
            raise ValueError(f"Check the guide entry for {shot['id']}")
        escaped="".join(("\\" if ch in "\\=;#" else "")+ch for ch in title)
        rows.extend(["[CHAPTER]","TIMEBASE=1/1000",f"START={round(1000*begin)}",
                     f"END={round(1000*end)}",f"title={index+1:02} · {escaped}"])
    metadata.write_text("\n".join(rows)+"\n",encoding="utf-8")
    markers=["-f","ffmetadata","-i",str(metadata),"-map","0:v","-map","1:a",
             "-map_metadata","2","-map_chapters","2","-t",str(duration)]
start=monotonic()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",args=["--mute-audio"]+(["--enable-unsafe-swiftshader"] if has_interview else []))
    page=browser.new_page(viewport=dict(width=w,height=h),offline=True)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    if has_interview:
        page.on("console",lambda m:errors.append(m.text[:160]) if m.type=="error" else None)
    page.goto(Path(base+".html").resolve().as_uri()+"?capture",timeout=90000)
    page.wait_for_function('typeof window.capture==="function"',timeout=90000)
    page.evaluate("document.fonts.ready")
    if opts.november and page.evaluate('Number(document.querySelector("#position").max)')!=offset+duration:
        raise ValueError("Run npm run november to rebuild the authoring cut")
    if has_interview:
        # A blocked graphics context is useful for the interactive fallback
        # test, but should never silently change a master render.
        assert page.evaluate('!!document.createElement("canvas").getContext("webgl2")')
    if opts.august and opts.chapter:
        # This reel is also spliced to July. Pick up its continuous train shot.
        page.evaluate("([w,h]) => window.capture(580 - 1/30, w, h)",[w,h])
    if chapter_review:
        page.evaluate("([w,h,t]) => window.capture(t, w, h)",[w,h,offset-1/fps])
    # Read the same composited pixels seen in the player. Exclude transport controls.
    workers=["-threads",str(opts.threads)] if opts.threads else []
    filters=["-filter_threads",str(opts.threads)] if opts.threads else []
    # The browser JPEGs carry no transfer or primaries tags. Set those on
    # the converted frames too, since FFmpeg 9 forwards them to the encoder.
    picture=("scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,"
             "format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709")
    cmd=["ffmpeg","-loglevel","error","-y",*filters,*workers,"-framerate",str(fps),"-f","image2pipe","-vcodec","mjpeg","-i","pipe:0",
        "-ss",str(offset),"-i",str(audio),*markers,*extra,"-vf",picture,
        "-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709",
        "-vcodec","libx264",*workers,"-preset","fast","-crf","16","-g","60","-pix_fmt","yuv420p",
        "-acodec","aac","-b:a","256k" if chapter_review else "224k" if opts.riemann else "192k","-movflags","+faststart","-metadata","title=AATF’s 2026 AI Year in Review · "+edition,str(temporary)]
    with Popen(cmd,stdin=PIPE) as proc:
        for i in range(fps*duration):
            time=offset+i/fps
            if opts.boundaries:
                part,frame=divmod(i,12*fps)
                time=cuts[part]-6+frame/fps
            # Chrome retains full chroma at quality 1. Leave the only 4:2:0
            # conversion to the final encode for fine lines and lettering.
            data=page.evaluate("""async ([t,w,h,quality])=>{
                await window.capture(t,w,h)
                return document.getElementById("screen").toDataURL("image/jpeg",quality).split(",")[1]
            }""",[time,w,h,1 if has_interview or chapter_review else .965])
            proc.stdin.write(b64decode(data))
            if i%(fps*5)==0:print(i//fps,'s',round(monotonic()-start,1),'s elapsed',flush=True)
            assert not errors,errors[:1]
        proc.stdin.close()
        assert proc.wait()==0
    browser.close()
temporary.replace(stem+".mp4")
print(stem,duration*fps,"frames in",round(monotonic()-start,1),"s")
