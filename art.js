import {scenery} from './scenery.js';
import {aim, cannonPosition} from './rules.js';

async function load(file) {
  const image = new Image();
  image.src = 'assets/' + file + '.png';
  await image.decode();
  return image;
}

const [sheet, soda, product] = await Promise.all([
  load('fountain'), load('foam'), load('c4-root-beer-float')
]);

function canvas(width, height) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface.getContext('2d');
}

// Source coordinates in the campaign art. Keep the dark interior shading on chrome.
function tile(image, x, y, w, h, outline, threshold = 24) {
  const ctx = canvas(w, h);
  if (outline) {
    ctx.translate(-x, -y);
    ctx.clip(new Path2D(outline));
    ctx.translate(x, y);
  }
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const light = Math.max(data[i], data[i + 1], data[i + 2]);
    if (light < threshold) data[i + 3] = 0;
  }
  ctx.putImageData(pixels, 0, 0);
  return ctx.canvas;
}

const mugs = [null,
  tile(sheet, 385, 147, 122, 121),
  tile(sheet, 1340, 146, 131, 125),
  tile(sheet, 524, 116, 141, 155, 'M524 116H646V166L665 177V271H524Z')
];

// Downsample the actual package once. Preserve its alpha and the black label,
// with a short ramp for each material and a one-pixel backlit edge.
function canSprite(image) {
  const width = 45;
  const height = 85;
  const ctx = canvas(width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  const sprite = ctx.getImageData(0, 0, width, height);
  const data = sprite.data;
  const ink = ['#08060e', '#191622', '#312937', '#554b52', '#887874', '#b4aaa1', '#e1dfd7', '#ffffff'];
  const cream = ['#3d1808', '#773712', '#a95920', '#dc8933', '#ffb553', '#ffdb89', '#fff0bf', '#fffdec'];
  ctx.clearRect(0, 0, width, height);
  for (let i = 0; i < data.length; i += 4) {
    const x = i / 4 % width;
    const y = Math.floor(i / (width * 4));
    if (data[i + 3] < 128) {
      if ([i - 4, i + 4, i - width * 4, i + width * 4].some(j => data[j + 3] >= 128)) {
        ctx.fillStyle = x < width * .45 ? '#ffe39e' : '#ff9021';
        ctx.fillRect(x, y, 1, 1);
      }
      continue;
    }
    const [r, g, b] = data.subarray(i, i + 3);
    const value = Math.floor((r + g + b) / 96);
    if (g > 105 && g > b * 1.55 && g > .77 * r) {
      ctx.fillStyle = g > 224 ? '#fff782' : g > 165 ? '#ffda04' : '#de8500';
    } else {
      ctx.fillStyle = r > b + 15 ? cream[value] : ink[value];
    }
    ctx.fillRect(x, y, 1, 1);
  }
  return ctx.canvas;
}

const can = canSprite(product);
const rocket = tile(sheet, 340, 588, 768, 346,
  'M340 844L452 823L480 823L449 763H530L566 802H589L562 740L579 723L558 697V643L592 592H702L740 638V697L751 686L761 650H780L811 676L815 706H858V754L868 769L911 737L963 681H1018L1026 734L962 780L965 797L1030 801L1107 848V876L1008 930L485 933V905L340 891Z');
const orbital = tile(sheet, 552, 0, 570, 190,
  'M552 0H1122V100L1000 111L983 141L942 119L901 163L870 188H800L760 152L713 111L665 142L645 107L552 91Z');
// Fade the top of the cropped hull without painting over the nebula behind it.
const hull = orbital.getContext('2d');
const hullMask = hull.createLinearGradient(0, 0, 0, orbital.height * .23);
hullMask.addColorStop(0, 'transparent');
hullMask.addColorStop(1, '#fff');
hull.globalCompositeOperation = 'destination-in';
hull.fillStyle = hullMask;
hull.fillRect(0, 0, orbital.width, orbital.height);

const scoop = tile(soda, 11, 77, 159, 125,
  'M11 169L12 139L37 91L85 78L125 87L166 137L168 184L134 183L109 199L48 199L11 186Z', 80);
const planet = tile(sheet, 1559, 79, 69, 67);
const bubble = tile(soda, 452, 704, 45, 44, 'M453 726A21 21 0 1 0 495 726A21 21 0 1 0 453 726', 47);

function stamp(ctx, image, x, y, height) {
  const width = Math.round(height * image.width / image.height);
  ctx.drawImage(image, Math.round(x - width / 2), Math.round(y - height / 2), width, Math.round(height));
}

export function recipe(ctx) {
  for (let i = 1; i <= 3; i++) stamp(ctx, mugs[i], 45 + 100 * (i - 1), 40, i === 3 ? 72 : 55);
  ctx.fillStyle = '#ffb131';
  ctx.font = 'bold 22px monospace';
  for (const x of [87, 187]) ctx.fillText('→', x, 46);
}

function glow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function spark(ctx, x, y, size) {
  const n = Math.round(size);
  x = Math.round(x);
  y = Math.round(y);
  glow(ctx, x, y, n * 2, '#ff8500bc');
  ctx.fillStyle = '#ffb019';
  ctx.fillRect(x - n, y - 1, n * 2, 2);
  ctx.fillRect(x - 1, y - n, 2, n * 2);
  ctx.fillStyle = '#fffcd9';
  ctx.fillRect(x - 2, y - 2, 4, 4);
}

const stars = Array.from({length: 280}, () => ({
  x: Math.random(), y: Math.random(), phase: Math.random() * 6.28, size: Math.random()
}));

// Stagger rising streams, keeping larger bubbles close to the foam.
const fizz = Array.from({length: 84}, (_, i) => ({
  x: (i + Math.random()) / 84,
  phase: (i * .618 + Math.random() * .16) % 1,
  size: i % 6 === 2 ? .94 + Math.random() * .06 : Math.random() * .83,
  speed: .075 + Math.random() * .11
}));
let sky;

function carbonation(ctx, w, h, t) {
  const scale = Math.min(w, h);
  const stride = w < h ? 2 : 1;
  for (let i = 0; i < fizz.length; i += stride) {
    const {x, phase, size, speed} = fizz[i];
    const progress = (phase + t * speed) % 1;
    const height = scale * (.005 + .046 * size ** 3);
    const px = x * w + Math.sin(t * 1.7 + phase * 16) * height * .33;
    const rise = (.34 - size * .13) * progress;
    const py = h - (rise + .043 * (2 * x - 1) ** 2) * scale;
    ctx.globalAlpha = Math.min(1, (1 - progress) * 7);
    if (size > .72) glow(ctx, px, py, height * .85, '#ff840065');
    stamp(ctx, bubble, px, py, height);
  }
  ctx.globalAlpha = 1;
}

function background(w, h) {
  const ctx = canvas(w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scenery(w, h), 0, 0, w, h);
  stamp(ctx, planet, w * .88, h * .14, Math.min(w, h) * .05);
  // Catch the crests with clusters of bright, half-submerged pearls.
  const groups = w < h ? 6 : 12;
  for (let i = 0; i < groups; i++) {
    const u = (i + .48 + .22 * Math.sin(i * 5)) / groups;
    const diameter = Math.min(w, h) * (.025 + .019 * Math.cos(i * 2.5));
    const y = h - Math.min(.112 * h, .09 * w) * (.22 + .6 * (2 * u - 1) ** 2);
    stamp(ctx, bubble, w * u, y, diameter);
    stamp(ctx, bubble, w * u + diameter * .6, y - diameter * .21, diameter * .38);
  }
  return ctx.canvas;
}

export function space(ctx, t) {
  const {width: w, height: h} = ctx.canvas;
  if (!w || !h) return;
  if (sky?.width !== w || sky?.height !== h) sky = background(w, h);
  ctx.drawImage(sky, 0, 0);
  for (const {x, y, phase, size} of stars) {
    const px = Math.floor(x * w);
    const py = Math.floor((y * h + t * (1 + size * 2)) % h);
    ctx.globalAlpha = .68 + Math.sin(phase + t * 1.8) * .3;
    if (size > .963) spark(ctx, px, py, 4 + Math.sin(phase + t * 2) * 2);
    else {
      const width = size > .73 ? 3 : 2;
      ctx.fillStyle = phase < 3 ? '#a4b8ff' : '#ffe3bc';
      ctx.fillRect(px, py, width, width);
    }
  }
  carbonation(ctx, w, h, t);
}

// All gameplay coordinates use logical columns and rows so resizing preserves shots.
export function layout(ctx, game) {
  const {width: w, height: h} = ctx.canvas;
  const pitch = w * .86 / (game.columns - 1);
  const span = h * (w < h ? .65 : .565);
  const cell = Math.min(pitch * .96, span / game.rows);
  const base = h * (w < h ? .81 : .765) - cell / 2;
  return {
    w, h, cell, pitch,
    x: column => w * .07 + pitch * column,
    y: row => base - row * (span - cell) / (game.rows - 1)
  };
}

function drawGun(ctx, game, grid, t) {
  const {cannon} = game;
  const top = Math.round(grid.h * .066);
  const height = Math.min(grid.h * .121, grid.w * .126);
  const x = grid.x(cannonPosition(game));
  const y = top + height * .78;
  stamp(ctx, orbital, x, top + height / 2, height);
  if (cannon.armed) {
    const power = Math.max(0, (game.time - cannon.start) / cannon.duration);
    glow(ctx, x, y, height * (.3 + power * .65), '#ff8300df');
    spark(ctx, x, y, height * (.12 + power * .38));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + t * 5;
      const r = (1 - power) * grid.cell * .72;
      ctx.fillStyle = '#ffe896';
      ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 4, 4);
    }
  }
  return y;
}

function drawBeam(ctx, x, y, grid, age) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, 1 - age / .29);
  const end = grid.y(0) + grid.cell * .56;
  for (const [width, color] of [[.58, '#ff560039'], [.29, '#ff7b0077'], [.11, '#ffc013'], [.045, '#ffffff']]) {
    const size = grid.cell * width;
    ctx.fillStyle = color;
    ctx.fillRect(x - size / 2, y, size, end - y);
  }
  spark(ctx, x, end, grid.cell * .27);
  ctx.restore();
}

function drawPilot(ctx, grid, game, t) {
  const height = Math.min(grid.h * .215, grid.w * .29);
  const margin = height * .82;
  const x = Math.max(margin, Math.min(grid.w - margin, grid.x(game.ship)));
  const y = grid.h - height * .53 - grid.h * .008 + Math.sin(t * 5) * 2;
  const facing = game.ship < (game.columns - 1) / 2 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  glow(ctx, -height * .98, height * .30, height * (.32 + .04 * Math.sin(40 * t)), '#ff8b00bc');
  stamp(ctx, rocket, -height * .32, 0, height);
  ctx.restore();
  return {x, y: y - height * .15};
}

function drawTarget(ctx, grid, target, t) {
  const x = grid.x(target.column);
  const y = grid.y(target.row);
  const d = grid.cell * (.45 + .025 * Math.sin(t * 8));
  ctx.fillStyle = '#ffcc4b';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + side * (d + i * 3) - 2, y - 2 - i * 3, 4, 4 + i * 6);
    }
  }
  glow(ctx, x, y, d, '#ff95002c');
}

function drawShot(ctx, grid, shot, nozzle, time) {
  const p = (time - shot.start) / shot.duration;
  const x = nozzle.x + (grid.x(shot.column) - nozzle.x) * p;
  const y = nozzle.y + (grid.y(shot.row) - nozzle.y) * p;
  const size = grid.cell * .42;
  glow(ctx, x, y, size, '#ff8b00c0');
  for (let i = 1; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ff8f11' : '#ffedba';
    ctx.fillRect(x - 2 + Math.sin(i * 4 + time * 30) * 4, y + i * size * .19, 4, 5);
  }
  if (shot.stage === 2) {
    for (let i = 0; i < 3; i++) stamp(ctx, bubble, x, y + i * 8, size * (.68 - i * .14));
  } else stamp(ctx, shot.stage === 1 ? mugs[1] : scoop, x, y, size);
}

function drawCan(ctx, x, y, size) {
  glow(ctx, x, y, size * .7, '#ff9900a0');
  ctx.imageSmoothingEnabled = false;
  stamp(ctx, can, x, y, size * .84);
  ctx.imageSmoothingEnabled = true;
}

function drawCashout(ctx, grid, effect, age, refills) {
  const {column, cells, awards} = effect;
  const x = grid.x(column);
  const size = grid.cell;
  cells.forEach((stage, row) => {
    if (!stage) return;
    const fading = refills[row] > 0 ? 2.6 : 1;
    const y = grid.y(row) - age * size * .25;
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, (1 - age * fading) * 3));
    if (awards[row]) {
      drawCan(ctx, x, y, size);
      ctx.textAlign = 'center';
      ctx.font = '900 ' + Math.round(size * .2) + 'px monospace';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#380a00';
      ctx.fillStyle = '#ffda30';
      ctx.strokeText('+' + awards[row], x, y - size * .41);
      ctx.fillText('+' + awards[row], x, y - size * .41);
    }
    for (let i = 0; i < 17; i++) {
      const angle = i * 2.4 + row;
      const radius = size * ((awards[row] ? .43 : .18) + Math.sqrt(age) * (.33 + (i % 4) * .19));
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius + size * age * age * .45;
      if (awards[row] && i % 3 === 0) spark(ctx, px, py, (1 - age) * 10);
      else stamp(ctx, bubble, px, py, size * (.045 + i % 4 * .025));
    }
    ctx.restore();
  });
}

export function drawGame(ctx, game, shots, hits, t) {
  const grid = layout(ctx, game);
  const nozzle = drawPilot(ctx, grid, game, t);
  const gunY = drawGun(ctx, game, grid, t);
  const target = aim(game);
  if (target) drawTarget(ctx, grid, target, t);
  game.board.forEach((column, index) => column.forEach((stage, row) => {
    if (!stage) return;
    const inbound = shots.find(shot => shot.column === index && shot.row === row);
    const shown = inbound ? inbound.stage - 1 : stage;
    if (!shown) return;
    const size = grid.cell * .90;
    const x = grid.x(index);
    const y = grid.y(row) + Math.sin(t * 2 + index + row) * 2;
    if (shown === 3) {
      glow(ctx, x, y, size * .63, '#ff720037');
      if (Math.sin(t * 4 + index + row * 3) > .77) spark(ctx, x + size * .24, y - size * .31, 6);
    }
    stamp(ctx, mugs[shown], x, y + (shown === 3 ? 0 : size * .1), shown === 3 ? size : size * .78);
  }));
  for (const shot of shots) drawShot(ctx, grid, shot, nozzle, game.time);
  for (const hit of hits) {
    const age = game.time - hit.time;
    if (age < .29) drawBeam(ctx, grid.x(hit.column), gunY, grid, age);
    drawCashout(ctx, grid, hit, age, game.board[hit.column]);
  }
}

// The pilot's beam climbs through the rows, then holds the full board of cans.
export const ULTRA_DURATION = 2.75;

function ultraBeam(ctx, grid, nozzle, y, power) {
  const {cell, w} = grid;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = power;
  for (const [width, color] of [[.62, '#ff670026'], [.28, '#ff67006a'], [.1, '#ffb700'], [.04, '#fffadc']]) {
    const thickness = cell * width;
    ctx.fillStyle = color;
    ctx.fillRect(nozzle.x - thickness / 2, y, thickness, nozzle.y - y);
    ctx.fillRect(0, y - thickness / 2, w, thickness);
  }
  spark(ctx, nozzle.x, y, cell * .53);
  spark(ctx, nozzle.x, nozzle.y, cell * .26);
  ctx.restore();
}

export function drawUltra(ctx, game, elapsed, t, reduced) {
  const grid = layout(ctx, game);
  const nozzle = drawPilot(ctx, grid, game, t);
  const bottom = grid.y(0) + grid.cell / 2;
  const top = grid.y(game.rows - 1) - grid.cell / 2;
  const sweep = Math.min(1, Math.max(0, (elapsed - .25) / 1.1));
  const beamY = bottom - (bottom - top) * sweep;
  const fade = Math.min(1, Math.max(0, (ULTRA_DURATION - elapsed) / .45));
  ctx.save();
  ctx.globalAlpha = fade;
  for (let row = 0; row < game.rows; row++) {
    const y = grid.y(row);
    const converted = reduced ? elapsed >= .3 : y >= beamY;
    for (let column = 0; column < game.columns; column++) {
      const x = grid.x(column);
      if (!converted) {
        stamp(ctx, mugs[3], x, y, grid.cell * .9);
        continue;
      }
      const phase = column * 2.4 + row * 1.5 + t * 4;
      const size = grid.cell * (reduced ? 1 : fade * (1 + Math.sin(phase) * .045));
      drawCan(ctx, x, y, size);
      if (reduced) continue;
      for (let i = 0; i < 3; i++) {
        const angle = phase + i * 2.1;
        const radius = grid.cell * (.39 + (1 - fade) * .48);
        spark(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius,
          grid.cell * (.045 + .03 * Math.sin(angle * 3)));
      }
    }
  }
  ctx.restore();
  if (reduced) return;
  if (elapsed < .25) {
    spark(ctx, nozzle.x, nozzle.y, grid.cell * elapsed * 1.65);
  } else if (elapsed < 1.5) {
    ultraBeam(ctx, grid, nozzle, beamY, Math.min(1, (1.5 - elapsed) / .15));
  }
}
