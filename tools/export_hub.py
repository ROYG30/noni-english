# Copies the test engine, its content and the recordings it needs to the sources of Noam's hub page.
# Usage: python3 tools/export_hub.py <dir with hub.tpl.html>, then build the hub page as usual.
import sys, json, base64, os, glob
out = sys.argv[1]
for a, b in [('content/data.js', 'x.data.js'), ('content/exams.js', 'x.content.js'), ('items.js', 'x.items.js'), ('exams.js', 'x.exams.js'), ('exams.css', 'x.exams.css')]:
    open(os.path.join(out, b), 'w', encoding='utf-8').write(open(a, encoding='utf-8').read())
aud = {os.path.basename(f)[:-4]: base64.b64encode(open(f, 'rb').read()).decode() for p in ('u1w-*', 'u64w-*', 'u64x-*') for f in sorted(glob.glob('audio/' + p))}
json.dump(aud, open(os.path.join(out, 'x.aud.json'), 'w'))
print('exported', len(aud), 'recordings')
