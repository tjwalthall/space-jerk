# SPACE JERK

A browser arcade prototype for the C4 Ultimate Root Beer Float campaign. Build your floats before the orbital caffeine cannon reaches your row.

## Run locally

Serve this folder from any static HTTP server. For example, run `python3 -m http.server 8000` here and open [localhost:8000](http://localhost:8000). The game uses browser JavaScript modules and needs no build or install. GitHub Pages can serve `index.html` directly from the root of the repository.

## Play

Move with the arrow keys, A/D or the on-screen arrows. Launch a glass with **1**, pour root beer with **2**, and add ice cream with **3**. Z/X/C and the on-screen ingredient buttons also work. Each shot travels to the nearest available slot at the matching stage in your column.

The shift lasts 90 seconds. Finish at least one float before a cannon sweep to score 100 points per float, plus 75 for every pair of completed floats in the same row. You get a 2.7-second lock warning during full cannon cycles. Higher levels shorten the charge and introduce double-row sweeps. High scores are stored in the current browser.

## Files

- `assets/space-jerk.png` — supplied campaign logo
- `art.js` — pixel sprites, starfield and background
- `audio.js` — original synthesized music and effects
- `rules.js` — targeting, difficulty and scoring
- `game.js` — timing, rendering, UI and controls
