"""Build the offline QueueLab handout using only Python's standard library.

Run without arguments to refresh classroom/QueueLab.html, or use --check to
compare the existing file without modifying it. No network or packages required.
"""
from hashlib import sha256
from html.parser import HTMLParser
import re
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
NAMES = ('index.html', 'style.css', 'scheduler.js', 'app.js', 'LICENSE')


def replace_once(s, before, after):
    if s.count(before) != 1:
        raise ValueError('Unexpected page layout: ' + before)
    return s.replace(before, after, 1)


class ResourceCheck(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ('src', 'srcset', 'poster') or (name == 'href' and tag != 'a'):
                raise ValueError('Unbundled resource in <' + tag + '>: ' + name)
        if tag in ('iframe', 'object', 'embed'):
            raise ValueError('Embedded resource not supported: ' + tag)


def render(root=ROOT):
    raw = {n: (root/n).read_bytes() for n in NAMES}
    # Normalize checkout newlines so archives and CRLF Git checkouts agree.
    inputs = {n: b.decode('utf-8').replace('\r\n', '\n') for n, b in raw.items()}
    html = inputs['index.html']
    css = inputs['style.css']
    if ('</style' in css.lower() or '-->' in inputs['LICENSE']
            or re.search(r'@import\b|url\s*\(', css, flags=re.IGNORECASE)):
        raise ValueError('Input cannot be embedded safely')
    provenance = '\n'.join(sha256(inputs[n].encode()).hexdigest() + '  ' + n for n in NAMES)
    license_comment = ('<!--\nStandalone QueueLab classroom handout. Source: '
                       'https://github.com/Santosh0607/cpu-scheduling-lab\n'
                       'Source file SHA-256 (LF-normalized UTF-8):\n' + provenance
                       + '\n\n' + inputs['LICENSE'] + '\n-->\n')
    charset = '<meta charset="utf-8">'
    html = replace_once(html, charset, charset + '\n' + license_comment)
    csp = ('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; '
           'script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; '
           'base-uri \'none\'; form-action \'none\'">')
    html = replace_once(html, '<link rel="stylesheet" href="style.css">',
                        csp + '\n<style>\n' + css + '\n</style>')
    scripts = []
    for name in ('scheduler.js', 'app.js'):
        js = inputs[name]
        if '</script' in js.lower():
            raise ValueError('Script cannot be embedded safely')
        html = replace_once(html, '<script defer src="' + name + '"></script>', '')
        scripts.append('<script>\n' + js + '\n</script>')
    # Inline classic scripts are not deferred; move them after the controls.
    html = replace_once(html, '</body>', '\n'.join(scripts) + '\n</body>')
    checker = ResourceCheck()
    checker.feed(html)
    checker.close()
    return html.encode('utf-8')


HANDOUT = ROOT / 'classroom' / 'QueueLab.html'


def main(args):
    if args not in ([], ['--check']):
        print('Usage: python3 scripts/build_offline.py [--check]', file=sys.stderr)
        return 2
    data = render()
    if args:
        try:
            matches = HANDOUT.read_bytes() == data
        except FileNotFoundError:
            matches = False
        if not matches:
            print('Handout is missing or stale; run python3 scripts/build_offline.py', file=sys.stderr)
            return 1
        print('Classroom handout matches source.')
        return 0
    HANDOUT.parent.mkdir(parents=True, exist_ok=True)
    HANDOUT.write_bytes(data)
    print('Wrote classroom/QueueLab.html')
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
