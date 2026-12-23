# SPACE JERK

A browser arcade game for C4 Ultimate Root Beer Float.

## Run

Serve the repository root with any static server, such as `python3 -m http.server 8000`, and open [localhost:8000](http://localhost:8000). GitHub Pages can serve the root directly. No build is needed.

## Play

Fill all 36 spots with finished floats before the 30-second timer runs out. The center display tracks your level and how many complete floats are currently on screen.

Press **Space** or tap **Serve** once per ingredient. Three presses place a glass, pour the root beer and add vanilla ice cream. The fountain works up a column and automatically finds the next open spot. Use **← / →** or **A / D** to steer, or tap a column to serve there.

Watch the alien cannon glow. Refill each column it clears. A vertical strike turns completed floats into cans worth 500 points for the first, 625 for the second, and 125 more for each successive float in that column. Partial orders burst for zero points. When all 36 spots hold finished floats, the ultra laser sweeps the board, turns every float into a C4 can and awards 36,000 points. Press Space or tap the next level button to start a fresh 30 seconds with your score intact. The alien cannon moves and fires faster each level. Running out of time ends the run.

Both landscape (9 × 4) and portrait (6 × 6) have 36 spots. Each level uses the current orientation at launch. Portrait gives you more time between shots because a strike clears six spots.

Tap the timer or press **P** for pause and controls. **M** toggles sound. The top five scores are saved in the current browser.

## Files

- `assets/space-jerk.png` is the supplied logo. `assets/fountain.png` and `assets/foam.png` are the two supplied gameplay illustrations used as sprite sheets.
- `art.js` defines sprite regions, animation and responsive layout. It renders the supplied `assets/c4-root-beer-float.png` package as a 45 × 85 pixel sprite.
- `scenery.js` draws the amber nebula and vanilla foam at the current screen aspect ratio.
- `lettering.js` draws the arcade lettering.
- `rules.js` handles serving, cannon movement and scoring.
- `game.js` runs the round, input, animation timing and local leaderboard.
- `audio.js` synthesizes music and effects.
