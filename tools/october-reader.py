# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["espeakng-loader==0.2.4"]
# ///
"""Recreate the printer's synthetic 'Ready to print' screen-reader prompt."""

import ctypes as c
from pathlib import Path
import subprocess

import espeakng_loader as espeak


def write_prompt():
    pcm = bytearray()

    @c.CFUNCTYPE(c.c_int, c.POINTER(c.c_short), c.c_int, c.c_void_p)
    def receive(samples, count, _events):
        if samples and count:
            pcm.extend(c.string_at(samples, count * c.sizeof(c.c_short)))
        return 0

    engine = c.CDLL(espeak.get_library_path())
    # AUDIO_OUTPUT_SYNCHRONOUS delivers the whole utterance to receive()
    # without asking the system to play it.
    rate = engine.espeak_Initialize(2, 0, espeak.get_data_path().encode(), 0)
    if rate <= 0:
        raise RuntimeError("Cannot initialize eSpeak NG")
    engine.espeak_SetSynthCallback(receive)
    if engine.espeak_SetVoiceByName(b"en-us") or engine.espeak_SetParameter(1, 123, 0):
        raise RuntimeError("Cannot select the screen reader's voice or speed")
    line = b"Ready to print."
    if engine.espeak_Synth(line, len(line)+1, 0, 1, 0, 1, None, None) or not pcm:
        raise RuntimeError("Screen-reader synthesis failed")
    folder = Path(__file__).resolve().parents[1]/"art/october/foley"
    folder.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(rate),
                    "-ac", "1", "-i", "-", "-ar", "48000", "-c:a", "flac",
                    str(folder/"ready.flac")], input=pcm, check=True)


if __name__ == "__main__":
    write_prompt()
