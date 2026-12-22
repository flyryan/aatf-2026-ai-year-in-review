# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The long bows and the smaller, moving figures between them."""
from lead import chords
from pit import Pit

# The two interior parts cross when the strings divide. Keep open fifths
# in the low register and reserve the added ninths for the upper desks.
#             bass cello II, I, viola, violin II, I
harmony = {
    "Dadd9":  (38, 45, 54, 62, 64, 69),
    "Gmaj7/D":(38, 43, 50, 59, 62, 66),
    "D/F#":   (30, 42, 50, 57, 62, 66),
    "Bm7":    (35, 47, 54, 59, 62, 69),
    "Gmaj9":  (31, 43, 50, 59, 66, 69),
    "Gmaj7":  (31, 43, 50, 59, 62, 67),
    "A9sus":  (33, 45, 52, 59, 62, 69),
    "A7sus":  (33, 45, 52, 55, 62, 69),
    "Aadd9":  (33, 45, 52, 61, 64, 71),
    "Em9":    (40, 47, 52, 59, 62, 66),
    "D5":     (38, 45, 50, 57, 69, 74),
    "G/A":    (33, 45, 55, 59, 62, 67),
    "D/A":    (33, 45, 50, 57, 62, 66),
}
# Bow pressure at downbeats. The canal softens on the plunge, then
# the double bass carries the breath into the low D of the first call.
pressure = [
    -31,-39,-38,-39,-36,-33, -32,-31,-29,-30,
    -29,-30,-30,-29,-28, -29,-28,-27,-27,-31,
    -38,-34,-26,-27,-28,-26, -28,-27,-24,-25,-26,-32,
    -36,-39,-36,-31, -29,-30,
]
seats = [
    ("bass",     .118, .003, .0),
    ("cello",    .336, .016, -2.26),
    ("cello-p",  .192, -.013, -3.02),
    ("viola",   -.113, -.024, -2.81),
    ("violin-p",-.25,  .027, -4.50),
    ("violin",  -.438, -.005, -5.29),
]


def chord(bar):
    return harmony[chords[bar]]


def long_bows(pit):
    assert len(pressure)==len(chords)
    for desk, (name, x, lag, trim) in enumerate(seats):
        bar = 0
        while bar < len(chords):
            # Let some notes sound across the barline. Change bows one at
            # a time in the inner desks so the pedal can be heard to turn.
            note = chord(bar)[desk]
            soft = bar in (0,1,2,3,4,5,6,7,19,20,21,31,32,33,34)
            part = name+"-p" if soft and not name.endswith("-p") else name
            stop = bar+1
            if stop<len(chords) and stop not in (1,4,6,8,10,15,18,19,20,22,24,26,28,31,32,34,35,36):
                if chord(stop)[desk]==note and (desk+bar)%3!=1 and abs(pressure[stop]-pressure[bar])<=3:
                    stop += 1
            d = (stop-bar)*4
            m = bar*4
            strength = pressure[bar]+trim
            # No bass on the question. Upper strings hang on as
            # harmonics when the glissando drops out into empty air.
            if (bar in (1,2,3,33) and desk in (0,2,5)) or (bar==19 and desk in (0,1,3)):
                bar = stop
                continue
            if bar in (1,2,3,4,32,33) and desk==4:
                part, note, strength = "tremolo", note+12, strength-3.21
            if bar==0:
                d = [1.55,1.96,2.12,3.62,3.96,1.76][desk]
            if bar==19:
                d = 2.89
            if bar in (20,21):
                # Below the water the same three notes widen in octaves.
                if desk==3:
                    note = 57
                if desk==4:
                    note = 76
                    part = "tremolo"
                    strength -= 2.1
            if bar==23 and desk in (0,1,2):
                # The singer has just passed F sharp. Delay the rising bass.
                m += 1.34
                d -= 1.34
                note = [30,42,50][desk]
                strength -= 1.73
            if bar in (22,23) and desk in (2,3):
                strength -= 4.62
            if bar==24 and desk==4:
                note = 62
            if bar==28 and desk==4:
                # The E in the answer is a passing note.
                note = 66
            if bar==31:
                d = [2,2.38,3.41,4,4,3.14][desk]
            if bar in (10,12,14,15,16,17,18,24,25,28,29,30) and desk==5:
                strength -= 2.91
            # Carry the previous resonance behind the two quiet bookends.
            slope = {0:-8,3:3,4:5,5:4,7:3,9:3,13:4,17:2.5,18:-2,19:-7,20:3,21:8.4,
                     22:1.9,23:2,24:3,26:4,27:4,28:1,30:-5,31:-9,32:-5,33:0,34:6,35:3}.get(bar,1.)
            tied = desk>0 and bar not in (0,4,6,10,15,18,20,22,24,26,28,32,34,35)
            # Keep the main turn quicker than the swell in the violins.
            pit.note(part,m,note,strength,d-.178, seat=x, lean=lag,
                     slope=slope, slur=tied, release=.326, space=.70)
            bar = stop


def glints(pit):
    # The fingers of a quiet string player trace the pencil pattern in
    # the air. The second player starts halfway through the question.
    for q, key, level in [
        (0,50,-27),(.5,57,-34), (1,54,-32), (1.5,57,-38),
        (4,43,-32),(4.5,50,-35),(5.5,59,-39),
        (8,42,-32),(9.5,57,-38),(11,62,-38),
        (12,47,-30),(12.5,54,-32),(13,59,-33),
        (16,43,-30),(17.5,50,-32),(18,55,-36),(18.5,59,-36),
        (20,45,-31),(20.5,52,-34),(21,57,-32),(21.5,59,-31),
        (128,43,-31),(129.5,50,-36),(131,59,-36),(132,42,-33),(133,50,-35),
        (136,40,-29),(136.5,47,-32),(137,52,-34),(138.5,59,-36),(139,62,-34),
    ]:
        pit.note("cello-pizz",q,key,level,.68,release=.212,seat=.264,space=.51)
        if key>=54 and q%2:
            pit.note("violin-pizz",q+.018,key+12,level-2.82,.71,release=.196,seat=-.393,space=.77)


def motion(pit):
    # 3 + 3 + 2 across the viaduct. Each fourth bar turns the figure
    # around so the accents feed the next downbeat. Drop the upper notes
    # as the bridge plays sixteenths. Their rhythm passes to the cables.
    activity = {
        5: -35, 6:-33, 7:-33, 8:-31, 9:-30, 10:-29, 11:-29,12:-30,13:-29,14:-28,15:-30,
        16:-30,17:-29,18:-31, 21:-38,22:-31,23:-31,24:-29,25:-28,26:-30,27:-28,28:-28,29:-27,30:-29,
        34:-35,35:-31,36:-29,37:-29,
    }
    cello = [(0,1,1.0),(.5,2,-5.9),(1.5,1,-.74),(2,2,-3.6),(3,1,-1.76),(3.5,2,-5.1)]
    viola = [(0,3,-2),(.5,4,-3.9),(1,5,-3.8),(1.5,4,-1.5),
             (2,3,-2.7),(2.5,2,-4.24),(3,3,-2.04),(3.5,4,-3.9)]
    for bar, db in activity.items():
        notes = chord(bar)
        for off, v, accent in cello:
            if (bar in (5,21,34) and off<2) or (bar in (7,8,15,18,22,23) and off%1 and off!=1.5):
                continue
            if bar==23 and off<1.5:
                continue
            key = notes[v]
            if off==3.5 and bar in (9,13,17,25,27,35):
                key=notes[1]+7
            pit.note("cello-sp",bar*4+off,key,db+accent,.339 if off%1 else .402,
                     lean=-.014 if not off%1 else .008,seat=.227,space=.533)
        if bar in (5,6,7,18,21,23,34):
            continue
        for i,(off,v,accent) in enumerate(viola):
            if bar in (9,13,16,25,27,35):
                v = [3,2,3,4,5,3,4,5][i]
            key = notes[v]
            pit.note("viola-sp",bar*4+off,key,db+accent-1.91,.344,
                     lean=.006 if off%1 else -.008,seat=-.123,space=.685)
            if bar in (10,11,12,13,16,24,25,27,28,29,30,36,37) and i in (0,2,3,5,6):
                pit.note("violin-sp",bar*4+off,key+12,db+accent-5.71,.36,
                         lean=.012 if i%2 else 0,seat=-.41,space=.78)


def performance(**options):
    pit=Pit(110121, **options)
    long_bows(pit)
    glints(pit)
    motion(pit)
    return pit


if __name__=="__main__":
    performance().record("Strings")
