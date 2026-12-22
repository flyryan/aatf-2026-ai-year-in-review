# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Balance the on-screen sources against the orchestra and print the 36 bars."""
import argparse
import json
import subprocess

import numpy as np
from scipy import signal

from acoustics import air
from pit import gain, lead_in, length
from pulse import sr, root, out, bus, frames, duration, save, curve, ramp, wavfile, band

credit = (root/"art/astra/credit.txt").read_text().strip()
dest = root/"public/astra/score.m4a"
# Frame times in the shot, levels in dB relative to the isolated stems.
city = {
    "Pencil": [(0,1.52),(1.6,1.52),(2.4,-.67),(4.8,-.67),(5.5,.32),
               (8,.32),(50.9,-.39),(53.2,-.35),(53.6,.08),(55.4,1.7)],
    "Bronze": -2.31,
    "Rail": [(12,2.1),(15.5,2.32),(17.3,1.19),(21,2.44),(24,1.91),(27.8,2.53)],
    "Keys": -4.18,
    "Bridge": [(24,-6.05),(26,-5.94),(28.6,-6.5),(29.9,-7.44),(30.8,-6.66)],
    "River": [(30,-.67),(32,.0),(33,.0),(35.6,1.36),(37.94,-.6),(39.55,-.6),(40.7,.13)],
    "Singer": [(35.2,-4.54),(36.6,-5.94),(38,-4.68),(39,1.21),(41,.5),
               (44.8,-3.11),(46,-3.42),(46.8,-4.63),(47.6,-4.52),(48.8,-3.54),(50.93,-5.48)],
    "Lights": [(7.6,-.84),(10.4,-.84),(42.2,-.54),(44.5,.39),(45.2,1.73),(48.8,1.73),(50,.27)],
    "Projector": -.75,
}
orchestra = {
    "Strings": [(0,-.51),(2.4,1.4),(5.6,1.4),(9.6,.67),(16,.46),(24,.0),(29.8,.09),
                (32,1.),(35.2,.9),(38,.0),(44.8,-.83),(49.6,-.21),(51.2,1.34),(54.4,1.6),(56,.1)],
    "Soloists": [(0,-1.26),(6,-1.09),(12,-.64),(16,-1.66),(20,-.91),(24,-.87),(29.6,-1.73),
                 (35,-.44),(39,-.64),(44.46,-1.85),(48,-1.29),(50,-.34),(56,-.36)],
    "Downbeats": [(0,4.33),(10,4.58),(15,5.19),(21,6.57),(28,5.26),(34,3.04),
                  (36,2.74),(39,5.74),(44,4.32),(49,5.23),(56,5.62)],
    "Windows": [(33,-1.58),(35.2,-1.16),(37,-2.36),(41,-3.3),(45.6,-3.4),(47,-2.1),(49,-2.12),(51,-3.69)],
}


def read(name, seconds):
    s, x = wavfile.read(out/f"{name}.wav")
    assert s == sr and x.shape == (frames(seconds),2) and np.isfinite(x).all(), name
    return x.astype(float)


def ride(track, levels, pre=0):
    if np.isscalar(levels):
        return track*gain(levels)
    # Sample the faders every 5 ms. Interpolate the gain at audio rate.
    knots = np.arange(-pre, len(track)/sr-pre+.006,.005)
    values = gain(curve(knots,levels))
    return track * np.interp(np.arange(len(track)),(knots+pre)*sr,values)[:,None]


def stage():
    music = bus(length)
    for name, level in orchestra.items():
        music += ride(read(name+"-full",length),level,lead_in)
    save("Orchestra",music)
    direct = bus(length)
    first = frames(lead_in)
    for name,level in city.items():
        wave = read(name,duration)
        if name=="Singer":
            # Leave the pitch tracker out of the mix. Give the breath
            # enough detail for small speakers, and a reflection from the
            # far bank independent of the orchestra's concert hall.
            wave += .26*band(wave,365,1830,2)
            wave += .144*air(wave,"heights")
        direct[first:first+len(wave)] += ride(wave,level)
    post = read("Projector-handle",1.6)
    direct[first+frames(duration):first+frames(duration)+len(post)] += gain(city["Projector"])*post
    save("Production",direct)
    return music+direct


def balance(sound):
    # No hard limiter. Leave headroom for AAC reconstruction and for
    # later effects added on either side of the two transitions.
    x = signal.sosfiltfilt(signal.butter(2,30,fs=sr,btype="highpass",output="sos"),sound,axis=0)
    x = ride(x,[(0,.62),(6,.62),(9,.42),(13,.02),(17,-.36),(24,0),(27,0),
                (29.6,-.66),(32,-.04),(34.5,.01),(37,.17),(39,-.09),(44.8,-.29),
                (47.58,-.57),(49.4,.0),(52,.7),(55,.59),(57.6,0.)],lead_in)
    return x


def trim(x):
    start = frames(lead_in)
    chapter = x[start:start+frames(duration)].copy()
    # Only the free-standing screening needs the tiny guards against
    # DAC pops. The editor's print carries both tails unmixed with silence.
    t = np.arange(len(chapter))/sr
    chapter *= (ramp(t,0,.032)*ramp(t,t[-1],t[-1]-.062))[:,None]
    return chapter


def master(sound):
    x = balance(sound)
    save("Concert",x)
    chapter = trim(x)
    save("City",chapter)
    return chapter


def check(path):
    probe = subprocess.check_output(["ffprobe","-v","error","-show_entries",
             "stream=codec_name,duration_ts,time_base,channels","-of","json",str(path)])
    stream, = json.loads(probe)["streams"]
    assert stream["channels"]==2 and stream["time_base"]=="1/48000", path
    assert stream["duration_ts"]==frames(duration), stream
    # Integrated loudness and oversampled true peak, measured after AAC.
    logs = subprocess.run(["ffmpeg","-nostdin","-hide_banner","-nostats","-i",str(path),
        "-af","loudnorm=I=-18:TP=-1.6:LRA=12:print_format=json","-f","null","-"],
        capture_output=True,text=True,check=True).stderr
    result = json.loads(logs[logs.rfind("{"):logs.rfind("}")+1])
    print(path.name,result["input_i"],"LUFS",result["input_tp"],"dBTP",result["input_lra"],"LRA")
    assert -19.2 < float(result["input_i"]) < -16.75
    assert float(result["input_tp"]) < -1.35


def encode(path):
    temp = path.with_suffix(".tmp.m4a")
    try:
        subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",str(out/"City.wav"),
            "-c:a","aac","-b:a","256k","-movflags","+faststart",
            "-metadata","title=The City That Answered","-metadata",f"comment={credit}",str(temp)],check=True)
        check(temp)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--studio",action="store_true",help="Write only to the working folder")
    args=parser.parse_args()
    if args.check:
        check(dest)
    else:
        master(stage())
        encode(out/"Mix.m4a" if args.studio else dest)
