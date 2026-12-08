# -*- coding: utf-8 -*-
"""Builds the static site (GitHub Pages) from the canvas project.
Each screen X.dc.html becomes a small HTML page that loads src/X.dc.html through dc.js."""
import os, re, shutil, sys, glob, html

PROJECT = '/home/claude/canvas/project'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/hskwebsite'
HERE = os.path.dirname(os.path.abspath(__file__))
# design explorations on the canvas, not part of the site
SKIP = re.compile(r'^(Bento|Dusk.*|Ladder|Main|Paper|Home-blue|Video)\.dc\.html$')

def clean(path):
    for name in os.listdir(path):
        if name == '.git': continue
        p = os.path.join(path, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)

def shell(page, title):
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · Liuli 流利</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23161B48'/%3E%3Ctext x='32' y='45' font-size='38' text-anchor='middle' fill='%23FBF3F6'%3E%E6%B5%81%3C/text%3E%3C/svg%3E">
<style>body{{margin:0;background:#FBF3F6}}#root:empty::before{{content:'';display:block;height:100vh}}</style>
</head>
<body>
<div id="root"></div>
<script src="dc.js" data-page="{page}"></script>
</body>
</html>
'''

def main():
    os.makedirs(OUT, exist_ok=True)
    clean(OUT)
    os.makedirs(OUT + '/src')
    pages = []
    for f in sorted(glob.glob(PROJECT + '/*.dc.html')):
        name = os.path.basename(f)
        if SKIP.match(name): continue
        shutil.copy(f, OUT + '/src/' + name)
        t = open(f, encoding='utf-8').read()
        m = re.search(r'<title>(.*?)</title>', t, re.S)
        pages.append((name, m.group(1).strip() if m else name))
    for name, title in pages:
        open(OUT + '/' + name, 'w', encoding='utf-8').write(shell(name, title))
    open(OUT + '/index.html', 'w', encoding='utf-8').write(shell('Home-lanterns.dc.html', 'طريقك إلى الطلاقة'))
    open(OUT + '/404.html', 'w', encoding='utf-8').write(shell('Home-lanterns.dc.html', 'طريقك إلى الطلاقة'))
    shutil.copy(HERE + '/dc.js', OUT + '/dc.js')
    shutil.copytree(PROJECT + '/i18n', OUT + '/i18n')
    shutil.copytree(PROJECT + '/audio', OUT + '/audio')
    shutil.copy(HERE + '/README.md', OUT + '/README.md')
    open(OUT + '/.nojekyll', 'w').write('')
    print(len(pages), 'pages →', OUT)

if __name__ == '__main__':
    main()
