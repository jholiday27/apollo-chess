# Apollo Chess

A playable 3D version of a warped, circular chess board. Its 64 curved squares bend around two round wells and sit at 16 different heights, with the Kings and Queens at the top.

The name comes from [Apollonian circles](https://en.wikipedia.org/wiki/Apollonian_circles), the pattern the curved lines closely follow.

- Tap a piece, then tap where it should go.
- Play a friend on the same screen, the computer at three levels, or someone on another device with an invite link.
- Full chess rules, including castling, en passant, promotion and draws.
- Captured pieces rest in the two wells.

## Run it

Open `index.html` in a browser. It loads the 3D library ([three.js](https://threejs.org)) and fonts from the web, so you need a connection.

## Change it

Edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.

- `src/cells.json`: the shape and height of every square
- `src/engine.js`: chess rules and the computer player
- `src/page.html`: the board, the pieces and the controls
- `src/online.js`: two-device play
- `src/store.js`: saves two-device games in a Firebase Realtime Database
- `database.rules.json`: the rules to publish in that database

The database address is `GAME_DB` at the top of `build.py`. Leave it empty to build the game without two-device play.
