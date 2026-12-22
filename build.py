"""Builds index.html, the page GitHub Pages serves, from the files in src/."""
import sys
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"

# The web address of the Firebase Realtime Database that holds two-device games.
# It isn't a secret: database.rules.json decides what anyone can do with it.
# Leave it empty to build the game without online play.
GAME_DB = "https://apollo-chess-default-rtdb.firebaseio.com"


def build(game_db):
    page = (SRC / "page.html").read_text()
    if not game_db:
        option = '<option value="net">Online: another device</option>'
        assert page.count(option) == 1
        page = page.replace(option, "")
        page = page.replace("Play someone online from another device, play a friend on the same screen, or", "Play a friend on the same screen or")
    store = (SRC / "store.js").read_text().replace('/*GAME_DB*/""', '"%s"' % game_db)
    page = page.replace("/*ONLINE*/", store + (SRC / "online.js").read_text())
    for mark, name in {"/*ENGINE*/": "engine.js", "/*CELLS*/": "cells.json"}.items():
        page = page.replace(mark, (SRC / name).read_text())
    # On the website, the online window explains invite links instead.
    page = page.replace("Each of you opens this page on your own device. Moves show up on both boards.", "Start a game, then send the other player its invite link. Moves show up on both boards.")
    return page


if __name__ == "__main__":
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "index.html"
    out.write_text(build(sys.argv[1] if len(sys.argv) > 1 else GAME_DB))
