# Writes sw.js with a precache list of every app file and a version hash. Run after any change.
import os, hashlib
files = ['./', 'index.html', 'app.css', 'exams.css', 'app.js', 'items.js', 'exams.js', 'content/data.js', 'content/exams.js', 'manifest.webmanifest'] + ['icons/' + f for f in sorted(os.listdir('icons'))] + ['audio/' + f for f in sorted(os.listdir('audio'))]
h = hashlib.sha1()
for f in files[1:]:
    h.update(open(f, 'rb').read())
v = h.hexdigest()[:10]
tpl = open('tools/sw.tpl.js').read()
open('sw.js', 'w').write(tpl.replace('__V__', v).replace('__FILES__', repr(files)))
print('sw', v, len(files))
