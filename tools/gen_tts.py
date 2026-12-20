# Usage: python3 tools/gen_tts.py items.json audio_dir   (items.json = {id: english text})
# Kokoro TTS, voice af_heart, speed 0.85 (same voice as the earlier pages).
# Model files: github.com/thewh1teagle/kokoro-onnx releases model-files-v1.0, path in KOKORO_DIR.
import json, sys, io, os, subprocess
import soundfile as sf
from kokoro_onnx import Kokoro
d = os.environ.get('KOKORO_DIR', '/home/user/kok')
k = Kokoro(d + '/kokoro-v1.0.onnx', d + '/voices-v1.0.bin')
items = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
for key, t in items.items():
    p = os.path.join(out, key + '.mp3')
    if os.path.exists(p):
        continue
    s, sr = k.create(t, voice='af_heart', speed=0.85, lang='en-us')
    b = io.BytesIO(); sf.write(b, s, sr, format='WAV')
    mp3 = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'wav', '-i', '-', '-ac', '1', '-ar', '24000', '-b:a', '32k', '-f', 'mp3', '-'], input=b.getvalue(), capture_output=True).stdout
    open(p, 'wb').write(mp3)
print('done', len(items))
