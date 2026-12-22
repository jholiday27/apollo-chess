"""Builds index.html, the page GitHub Pages serves, from the files in src/."""
from pathlib import Path

SRC = Path(__file__).parent / "src"
page = (SRC / "page.html").read_text()
# Online play needs the storage of the claude.ai version, so this version leaves the choice out.
option = '<option value="net">Online: another device</option>'
assert page.count(option) == 1
page = page.replace(option, "")
page = page.replace("Play someone online from another device, play a friend on the same screen, or", "Play a friend on the same screen or")
for mark, name in {"/*ENGINE*/": "engine.js", "/*CELLS*/": "cells.json", "/*ONLINE*/": "online.js"}.items():
    page = page.replace(mark, (SRC / name).read_text())
(Path(__file__).parent / "index.html").write_text(page)
