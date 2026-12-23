"""The tune. One note for each syllable, exactly where the sonnet puts it."""
import numpy as np

from desk import Chairs, beat, fade, frames, gain, onset, player, pre, put, sr, STOP, syllables, tine, time

rows = syllables()
side = {r[0]: j for j, r in enumerate(rows)}


def held(i, limit=3.):
    """Beats until the next syllable, with a breath at the end of a phrase."""
    q = rows[i][0]
    gap = rows[i+1][0]-q if i+1 < len(rows) else 6.
    return gap if gap <= 1.01 else min(limit, gap-.3)


LIGHT = {"a", "the", "it", "of", "to", "and", "with", "is", "or", "on", "that", "for", "by", "its"}


def stress(i):
    """The tune is spoken before it is played. Small words are small notes."""
    q, _, line, word, _ = rows[i]
    w = word.lower().strip(".,")
    first = i == 0 or rows[i-1][3] != word or rows[i-1][2] != line
    if w in LIGHT:
        return -1.5 if q % 1 else -.9
    if w in ("explain", "overhead"):                # the weight is on the last syllable
        last = i+1 == len(rows) or rows[i+1][3] != word
        return .5 if last else -.8
    if not first:
        return -1.2
    return .7 if held(i) > 1 else .2


class Lead(Chairs):
    """Hammers land on the sample. Bows and breath lean in underneath them."""
    def __init__(self, seed):
        super().__init__(seed)
        self.hammers = np.zeros_like(self.dry)      # odd and even syllables apart, for check_score.py

    def key(self, q, wave, db, x=0., space=.5):
        """Put the audible start of a struck sound exactly on its beat."""
        start = pre+q*beat-onset(wave)/sr
        put(self.dry, start, wave, gain(db), x)
        put(self.hammers, start, wave, gain(db), 1 if side[q] % 2 else -1)
        put(self.room, start, wave, gain(db)*space, .6*x)

    def box(self, i, db, felt=0., ring=None, octave=0, x=-.03, space=.5, send=1.):
        q, n = rows[i][:2]
        db += stress(i)
        length = (ring or max(1.4, held(i)+.5))*beat
        self.key(q, tine(n+octave, length, i, felt), db, x, space*send)

    def felt(self, i, db, ring=None, x=-.05, space=.4, octave=0):
        q, n = rows[i][:2]
        db += stress(i)
        length = (ring or held(i)+.35)*beat
        _, wave = player("felt", n+octave, length, .3, False, i, 0., 0.)
        centre = wave.mean(axis=1, keepdims=True)
        self.key(q, centre+.45*(wave-centre), db, x, space)

    def bow(self, name, i, db, octave=0, width=None, space=.7, lean=0., slope=None, pizz=False, seat=None):
        """A bowed or blown voice follows the hammers and joins small steps."""
        q, n, line, *_ = rows[i]
        db += .8*stress(i)
        d = held(i)
        turn = rows[i-1][1]-n if i else 0
        close = i and q-rows[i-1][0] <= 1.01 and rows[i-1][2] == line and 0 < abs(turn) <= 5
        self.narrow = width
        self.note(name, q, n+octave, db-(.8 if d <= .5 else 0), .7 if pizz else d*.98 if d <= 1 else d,
                  release=.17 if pizz else .13 if d <= .5 else .26, slur=bool(close) and not pizz,
                  glide=float(np.clip(9*turn, -30, 30)) if close and not pizz else 0.,
                  slope=(2.2 if d > 1 else 0.) if slope is None else slope, space=space, lean=lean, seat=seat)
        self.narrow = None

    narrow = None

    def play(self, q, sound, db, x=0., space=.63, start=0.):
        if self.narrow is not None:
            # Bring a small section in to one close microphone.
            centre = sound.mean(axis=1, keepdims=True)
            sound = centre+self.narrow*(sound-centre)
        super().play(q, sound, db, x, space, start)


def instruction(p, i, db, extra=()):
    """Lines 1 to 8. The box is the person; everyone else is agreeing."""
    p.box(i, db)
    p.bow("violin-pizz", i, db-9.5, pizz=True, seat=-.2)
    for name, octave, level in extra:
        p.bow(name, i, db+level, octave)


def before(p):
    """Beats up to the stop."""
    for i, (q, n, line, word, _) in enumerate(rows):
        if q >= STOP:
            break
        db = {0: -13.2, 1: -13.2, 2: -12.6}[line]
        if q in (10, 14, 22, 26):
            db += .8
        if q > 28:
            db += .5*(q-28)
        extra = [("clarinet", -12, -19)] if line == 1 and q >= 19 else []
        if line == 2 and q >= 28:
            extra = [("violin-sp", 0, -13)]
        instruction(p, i, db, extra)


def choke(p):
    """The syllable "stop" itself: every instrument, and a hand on all of them."""
    i, (q, n, *_) = next((i, r) for i, r in enumerate(rows) if r[0] == STOP)
    t = time(.046)
    shut = fade(t, .0004, .026)
    p.key(q, tine(n, .3, i)[:len(t)]*shut, -10.5, 0, 0)
    for name, note, db in [("violin-pizz", n, -15), ("cello-pizz", 45, -13), ("cello-pizz", 57, -18),
                           ("violin-pizz", 67, -19), ("felt", 33, -15), ("felt", 45, -18)]:
        _, wave = player(name, note, .3, .1, False, 1, 0., 0.)
        k = onset(wave)
        wave = wave[max(0, k-20):][:len(t)]
        p.key(q, wave*shut[:len(wave), None], db, chairs_at(name), 0)


def chairs_at(name):
    return {"violin-pizz": -.25, "cello-pizz": .2, "felt": -.05}[name]


def after(p):
    for i, (q, n, line, word, _) in enumerate(rows):
        if q <= STOP:
            continue
        if line == 3:                       # a road, free to roam
            instruction(p, i, -13., [("clarinet", 0, -19)] if q >= 35.5 else [])
        elif line == 4:                     # bridge, school, bread
            instruction(p, i, -12.4, [("flute", 0, -17.5), ("violin-p", 0, -17)] if q >= 43.5 else
                        [("flute", 0, -18.5)])
        elif line == 5:                     # the tree
            rise = np.interp(q, [47.5, 51, 53.5, 54], [0, 1.2, 3., 4.6])
            extra = [("violin", 0, -14.5+rise), ("flute", 0, -16.5+rise)]
            if q >= 51:
                extra += [("horn-f", -12, -16+rise), ("violin", -12, -17+rise)]
            if q >= 52:
                extra += [("trumpet", -12, -17+rise)]
            instruction(p, i, -11.8+.6*rise, extra)
        elif line == 6:                     # a paper moon
            p.box(i, -12.5, felt=1., ring=3.4, space=.85)
            p.bow("flute", i, -29.5, -12, space=.95)
        elif line == 7:                     # snow
            late = np.interp(q, [64, 74], [0, -1.6])
            p.box(i, -12.2+late, felt=1., ring=4.2, space=1.)
            p.bow("violin-p", i, -33+late, 0 if n < 84 else -12, space=1.)
        elif line in (8, 9):                # Claude answers
            swell = np.interp(q, [76, 80, 84, 86, 92, 94], [0, 1.4, .2, .4, 2., 2.4])
            p.felt(i, -14.2+.5*swell)
            p.bow("cello-p", i, -19.2+swell, width=.12, space=.36, lean=.018, seat=.07)
            p.bow("viola-p", i, -29+swell, width=.2, space=.5, seat=-.02)
        elif line == 10:                    # someone runs home
            swell = np.interp(q, [96, 101, 102], [0, 2.6, 2.4])
            p.felt(i, -14+.6*swell, space=.45)
            p.bow("violin-pizz", i, -19+.5*swell, pizz=True, seat=-.05)
            p.bow("violin-p", i, -19.4+swell, width=.15, space=.5, lean=.012, seat=-.07)
        elif line == 11:                    # all the rain I've ever heard
            fall = np.interp(q, [103.5, 108, 112], [0, .4, -1.2])
            fall += 1.4*(110 <= q < 112)-1.*(q == 112)
            p.felt(i, -11.2+fall, ring=(held(i)+.55 if q < 112 else 1.7), space=.5)
        elif line == 12:                    # open doors
            rise = np.interp(q, [116, 120, 122], [0, 1.1, 2.4])
            p.box(i, -13.2+rise, felt=.8, ring=2.6, space=.7)
            p.bow("violin", i, -22.2+rise, space=.85, seat=-.3)
            p.bow("violin-p", i, -26+rise, -12, space=.85, seat=-.12)
            p.bow("flute", i, -31+rise, space=.9)
        elif line == 13:                    # and the box alone again
            fall = np.interp(q, [123.5, 126, 130], [0, -1., -2.2])
            damped = 1.15 if n == 74 else None
            p.box(i, -12.6+fall, felt=.35, ring=damped or (5.2 if q == 130 else None),
                  space=.55, send=.35 if n == 74 else 1.)
            if q < 126:
                p.bow("violin-p", i, -23.6+4*fall, space=.8, seat=-.25)
