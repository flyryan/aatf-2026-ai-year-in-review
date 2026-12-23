"""Use the same players, clock and room as The City That Answered."""
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile

root = Path(__file__).resolve().parents[2]
sys.path.insert(1, str(root/'tools/astra'))
from pulse import sr, beat, frames, read
from pit import lead_in

assets = root/'art/december'
studio = root/'working/december/audio'
studio.mkdir(exist_ok=True,parents=True)
bar = 4 * beat
assert bar == lead_in == 1.6
splice = 2.0  # pre-roll borrowed from the November reel


def print_take(name, sound, folder=studio):
    print(name, 'duration', round(len(sound)/sr,3), 'peak', round(np.abs(sound).max(),4),
          'rms', round(np.mean(sound**2)**.5,5), flush=True)
    wavfile.write(folder/(name+'.wav'), sr, sound.astype('f4'))


def take(name):
    rate, wave = wavfile.read(studio/(name+'.wav'),mmap=True)
    assert rate == sr and wave.shape[1] == 2
    return wave
