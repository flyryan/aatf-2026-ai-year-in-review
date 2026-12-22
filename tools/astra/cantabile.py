# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Pass the upper tune to the horns on the train and turn it over in the sky."""
from lead import phrase
from pit import Pit


def play(pit, first, last, chairs, rise=None):
    # A single phrase can bridge a change of instrument on a held note.
    # Follow the downbeat from the score. Wind players can breathe together.
    previous = None
    for i,(q,n,d) in enumerate(phrase(first,last)):
        turn = 0 if previous is None else previous-n
        trim = rise[i] if rise else 0.
        previous=n
        for name,transpose,level in chairs:
            fast = d<=.5
            connection = i>0 and abs(turn)<=4 and not (q%4==0 and d>1.5)
            lead = -.026 if fast else (-.013 if q%4==0 else .006)
            pit.note(name,q,n+transpose,level+trim-(1.23 if fast else 0),
                     d*.92 if fast else d-.081, release=.117 if fast else min(.244,d*.167),
                     slur=connection or fast, lean=lead, slope=1.76 if d>=2 else -.63,
                     glide=max(-28,min(28,8*turn)) if connection else 0, space=.81)


def opening(pit):
    play(pit,0,1,[("violin-p",0,-26),("flute",0,-32),("clarinet",-12,-31)], [0,-2.1])
    # The bassoon and horn first reply at a great distance. The wood
    # of the pencil already has the three pickups that introduce them.
    pit.note("bassoon",1.448,50,-33,.45,release=.141)
    pit.note("felt",4,38,-30,2.35)
    pit.note("felt",4.14,62,-35,1.64)
    pit.note("felt",8,50,-35,2.36)
    pit.note("felt",11.526,66,-39,1.18)
    pit.note("felt",12,47,-29,2.65)
    pit.note("felt",12.47,54,-37,1.37)
    pit.note("clarinet",16,59,-37,3.6,space=.97,slope=4)
    pit.note("bassoon",20,52,-35,1.7,slope=2.)
    play(pit,5,6,[("horn",-12,-30),("clarinet",0,-35)],[-1.7,1.9])
    pit.note("horn",24,62,-29,1.73,slope=-3.,space=.91)
    # A quieter phrase crosses under the bells in the opposite direction.
    for q,n,d in [(28,57,2.84),(31,54,1.71),(33,50,1.61),(35,55,1.),(36,52,2.79)]:
        pit.note("cello-p",q,n,-28.5,d, slur=q%4!=0, seat=.14)
        pit.note("bassoon",q,n,-34,d, slur=q%4!=0,space=.89)


def train(pit):
    # Guide the melody through the eighth-note patterns below it. Let the
    # lower cellos have the last two notes before the train leaves.
    play(pit,10,12, [("violin",0,-26.4),("horn",-12,-27.9),("clarinet",-12,-34.5)])
    play(pit,12,14, [("violin",0,-25.2),("flute",0,-33.9),("horn-f",-12,-28.9)])
    play(pit,14,15, [("cello-p",-12,-27.3),("viola",0,-29.),("oboe",-12,-31.9)])
    # Out over the river grow from two chairs to a section at the bend.
    play(pit,15,16, [("oboe",0,-31),("viola",0,-28),("horn",-12,-30.7)])
    play(pit,16,18, [("violin",0,-24.1),("flute",0,-32),("horn-f",-12,-28.3)])
    play(pit,18,19, [("violin",0,-26.1),("trumpet",-12,-33.2)], [0,-4])
    # A breath of the last two bars is audible in the distance until
    # the water takes over. No new attack on the diver.
    pit.note("tremolo",74.58,81,-34,3.15,slope=-4.6,seat=.35,space=1.)


def lift(pit):
    play(pit,21,24,[("violin",0,-27.4),("horn",-12,-29.7)],[-2.7,-1.4,1.6])
    play(pit,24,26,[("violin",0,-24.7),("flute",0,-31.4),("trumpet",-12,-30.2)])
    # A long independent legato phrase, starting with the mouth of the
    # canal and arriving at the island just before its belfries speak.
    for i,(q,n,d) in enumerate([(88,50,5.91),(94,57,1.84),(96,59,3.74),
                                 (100,57,1.82),(102,54,1.71),(104,52,1.9)]):
        pit.note("trombone",q,n,-30.7,d,slur=i%3==1,space=.891,slope=2.7)
        pit.note("cello-p",q,n+12,-32.1,d,slur=i in (1,4),seat=.183)
    pit.note("tremolo",104,83,-35.4,1.82,slope=-4.38)
    pit.note("flute",109.5,79,-34.1,2.29,slope=3.9)


def release(pit):
    # Opposite to the five ascending notes of the whale, the violins
    # sing D A F sharp E D. Hold through the suspended second, then
    # float the last D back onto the surface of the drinking glass.
    start=28*4
    for j,(off,top,d) in enumerate([(0,86,2.82),(3,81,1.87),(5,78,2.88),
                                    (8,76,1.84),(10,74,4.65)]):
        q=start+off
        pit.note("violin",q,top,[-24,-24.8,-23.8,-25,-28][j],d,slope=1 if j<4 else -6,
                 release=.381,seat=-.398,space=.91)
        pit.note("flute",q,top,-30.5-j*.41,d,slur=j in (2,3,4),slope=-1.7,space=.895)
        pit.note("horn-p" if j==0 else "horn-f",q,top-12,-28.6-j*.49,d-.081,
                 release=.42,slope=-1.34,space=.81)
        if j<3:
            pit.note("trumpet",q,top-12,-30.6,d-.19,slur=j==2,space=.858)
    pit.note("clarinet",124,66,-33,3.61,slope=-5.5)
    pit.note("felt",128,50,-28.2,3.3)
    pit.note("felt",132,42,-31.1,1.71)
    # Two short notes after the stray drop. The machine enters a beat
    # later, making a new variation in the key of the next story.
    play(pit,34,35,[("bassoon",-12,-28),("clarinet",0,-30)])
    play(pit,35,36,[("viola",0,-25.5),("oboe",0,-31.7),("horn",-12,-31)])
    play(pit,36,38,[("violin",0,-25),("clarinet",-12,-28),("horn-f",-12,-31)])


def performance(**options):
    pit=Pit(221121, **options)
    opening(pit)
    train(pit)
    lift(pit)
    release(pit)
    return pit


if __name__=="__main__":
    performance().record("Soloists",level=.51)
