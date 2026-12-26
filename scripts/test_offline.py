"""Tests for the checked-in classroom edition; Python standard library only."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import build_offline as builder


class Blocks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.block = None
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ('style', 'script'):
            self.block = tag

    def handle_endtag(self, tag):
        if self.block == tag:
            self.block = None

    def handle_data(self, data):
        if self.block:
            self.parts.append((self.block, data))


def copy_inputs(root, crlf=False):
    for name in builder.NAMES:
        data = (builder.ROOT / name).read_bytes().replace(b'\r\n', b'\n')
        (root / name).write_bytes(data.replace(b'\n', b'\r\n') if crlf else data)


class HandoutTest(unittest.TestCase):
    def test_initial_handout_shows_static_example_before_inactive_controls(self):
        # This is the DOM source a preview gets when it cannot run the scripts.
        markup = builder.render().decode('utf-8').split('<script>', 1)[0]
        self.assertIn('<div id="interactive-lab" hidden>', markup)
        static, controls = markup.split('<div id="interactive-lab" hidden>', 1)
        self.assertIn('<section id="static-lab" aria-labelledby="static-title">', static)
        for text in ('JavaScript-enabled desktop browser', '10.25', '2.50'):
            self.assertIn(text, static)
        for control in ('id="reset"', 'id="save"', 'id="jobs"'):
            self.assertNotIn(control, static)
            self.assertIn(control, controls)

    def test_utf8_declared_within_first_1024_bytes(self):
        self.assertIn(b'<meta charset="utf-8">', builder.render()[:1024])

    def test_embeds_exact_source_and_license(self):
        result = builder.render().decode('utf-8')
        parser = Blocks()
        parser.feed(result)
        parser.close()
        sources = [('style', 'style.css'), ('script', 'scheduler.js'), ('script', 'app.js')]
        self.assertEqual(parser.parts, [
            (tag, '\n' + (builder.ROOT / name).read_text(encoding='utf-8') + '\n')
            for tag, name in sources
        ])
        self.assertIn((builder.ROOT / 'LICENSE').read_text(encoding='utf-8'), result)

    def test_crlf_and_lf_inputs_build_identical_bytes(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            copy_inputs(root, crlf=True)
            self.assertEqual(builder.render(root), builder.render())

    def test_unbundled_resources_are_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            copy_inputs(root)
            page = root / 'index.html'
            original = page.read_text(encoding='utf-8')
            page.write_text(original.replace('</head>', '<script src="extra.js"></script></head>'), encoding='utf-8')
            with self.assertRaises(ValueError):
                builder.render(root)
            page.write_text(original, encoding='utf-8')
            css = root / 'style.css'
            css.write_text(css.read_text(encoding='utf-8') + '\n@import "other.css";\n', encoding='utf-8')
            with self.assertRaises(ValueError):
                builder.render(root)

    def test_cli_detects_and_repairs_missing_or_stale_artifact(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            copy_inputs(root)
            scripts = root / 'scripts'
            scripts.mkdir()
            script = scripts / 'build_offline.py'
            script.write_bytes(Path(builder.__file__).read_bytes())
            dest = root / 'classroom' / 'QueueLab.html'

            def status(*args):
                return subprocess.run([sys.executable, '-B', str(script), *args],
                                      cwd=root, capture_output=True).returncode

            self.assertEqual(status('--check'), 1)
            self.assertFalse(dest.exists())
            self.assertEqual(status(), 0)
            original = dest.read_bytes()
            self.assertEqual(status('--check'), 0)
            dest.write_bytes(original + b' ')
            self.assertEqual(status('--check'), 1)
            self.assertEqual(dest.read_bytes(), original + b' ')
            self.assertEqual(status(), 0)
            self.assertEqual(dest.read_bytes(), original)
            with (root / 'style.css').open('ab') as css:
                css.write(b'\n/* changed source */\n')
            self.assertEqual(status('--check'), 1)
            self.assertEqual(status(), 0)
            self.assertEqual(status('--check'), 0)
            self.assertNotEqual(dest.read_bytes(), original)


if __name__ == '__main__':
    unittest.main()
