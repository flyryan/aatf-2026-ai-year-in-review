"""THEN=1 in front of the scripts: two times as they were when the film's files were made. Since then the camera's flight down to the page begins earlier and
the second burst at the window comes later. His head looks for that burst, and how finely a paint is kept follows the camera. paint.py loads this before the figure."""
import os,room
if os.environ.get('THEN'):
    now=room.cues
    def cues():
        c=now();c['sink']=[27.0,28.2];next(b for b in c['flashes'] if b['at']==28.0).update(at=26.4,whistle=25.1,hold=3.7);return c
    room.cues=cues
