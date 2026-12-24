"""A second ear. Send a short excerpt of our own print to a model that takes sound.

    python3 tools/ending/audio/ear.py <wav> <from> <to> "<question>" [--env-file PATH] [--model ID]

Only the sound and the question leave this machine. The answers are hints.
"""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.request

# The file that holds OPENROUTER_API_KEY, as for the other art tools.
ENV = os.environ.get("REVIEW_ENV_FILE", ".env")
MODEL = "google/gemini-4-carbon"


def ask(path, a, b, question, model=MODEL, env=ENV):
    sound = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(a), "-to", str(b), "-i", str(path), "-map_metadata", "-1",
                            "-c:a", "libmp3lame", "-b:a", "256k", "-f", "mp3", "-"], capture_output=True, check=True).stdout
    key = next(line.split("=", 1)[1].strip().strip("\"'") for line in Path(env).read_text().splitlines() if line.startswith("OPENROUTER_API_KEY="))
    body = dict(model=model, temperature=.2, usage=dict(include=True), messages=[dict(role="user", content=[
        dict(type="text", text=question), dict(type="input_audio", input_audio=dict(data=base64.b64encode(sound).decode(), format="mp3"))])])
    r = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", json.dumps(body).encode(),
                               {"Authorization": "Bearer "+key, "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=300) as f:
        out = json.load(f)
    return out["choices"][0]["message"]["content"], out.get("usage", {}).get("cost")


if __name__ == "__main__":
    args = sys.argv[1:]
    options = {}
    for flag, name in (("--env-file", "env"), ("--model", "model")):
        if flag in args:
            i = args.index(flag)
            options[name] = args[i+1]
            del args[i:i+2]
    text, cost = ask(args[0], float(args[1]), float(args[2]), args[3], **options)
    print(text)
    print("cost", cost, file=sys.stderr)
