# SPACE JERK

A 90-second browser arcade game for C4 Ultimate Root Beer Float.

## Run

Serve the repository root with any static server, such as `python3 -m http.server 8000`, and open [localhost:8000](http://localhost:8000). GitHub Pages can serve the root directly. No build is needed.

## Play

Press **Space** or tap **Serve** once per ingredient. Three presses place a glass, pour the root beer and add vanilla ice cream. The fountain works up a column and automatically finds the next open spot. Use **← / →** or **A / D** to steer, or tap a column to serve there. A full board banks extra presses until the cannon makes room.

Watch the moving cannon glow. A vertical strike turns completed floats into cans worth 500 points for the first, 625 for the second, and 125 more for each successive float in that column. Partial orders burst for zero points. The cannon speeds up over the shift. Both landscape (9 × 4) and portrait (6 × 6) have 36 spots. Orientation is chosen when the round starts.

Tap the timer or press **P** for pause and controls. **M** toggles sound. The top five scores are saved in the current browser.

## Files

- `assets/space-jerk.png` is the supplied logo. `assets/fountain.png` and `assets/foam.png` are the two supplied gameplay illustrations used as sprite sheets.
- `art.js` defines sprite regions, animation and responsive layout. It renders the supplied `assets/c4-root-beer-float.png` package as a 45 × 85 pixel sprite.
- `scenery.js` draws the amber nebula and vanilla foam at the current screen aspect ratio.
- `lettering.js` draws the arcade lettering.
- `rules.js` handles serving, cannon movement and scoring.
- `game.js` runs the round, input, animation timing and local leaderboard.
- `audio.js` synthesizes music and effects.
