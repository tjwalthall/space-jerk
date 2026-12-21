const ink = '#0c0910';

function block(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

export function sprite(ctx, type, x, y, tick = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const b = (color, x, y, w, h) => block(ctx, color, x, y, w, h);
  if (type === 'drop') {
    shape(ctx, '#ff981e', [[0,-9],[6,0],[5,6],[1,9],[-5,6],[-6,1]]);
    b('#ffd884', -3, 1, 2, 4);
    b('#ad461d', 2, 3, 3, 3);
  } else if (type === 'scoop') {
    scoop();
  } else if (type === 'can') {
    b('#4a2116', -8, -11, 16, 23);
    b('#d6c4a1', -7, -12, 14, 3);
    b('#cb631a', -7, -9, 14, 19);
    b('#ffb438', -5, -9, 3, 19);
    b('#622b19', -7, -3, 14, 9);
    b('#d6c4a1', -7, 10, 14, 2);
    ctx.fillStyle = '#fff2d4';
    ctx.font = 'bold italic 8px monospace';
    ctx.fillText('C4', -5, 4);
  } else {
    b('#668da0', 5, -5, 7, 12);
    b('#171825', 7, -3, 3, 7);
    b('#d2f3f1', 10, -5, 1, 9);
    b('#719aaf', -9, -9, 17, 18);
    b('#30283c', -7, -7, 13, 14);
    if (type > 1) {
      b('#a54a1b', -7, -4, 13, 12);
      b('#f6932b', -6, -4, 11, 2);
      b('#da6d23', -6, 2, 4, 5);
      for (let i = 0; i < 4; i++) b('#ffd366', -5 + i * 3, -3 + (Math.floor(tick * 9) + i * 3) % 9, 1, 1);
    }
    b('#ddf4eb', -9, -9, 17, 2);
    b('#b1e0e0', -8, -5, 2, 10);
    b('#aad9dd', 5, -5, 1, 10);
    b('#e4f1de', -7, 8, 13, 2);
    if (type === 3) {
      ctx.translate(-1, -8);
      scoop();
      b('#ffe7b5', -8, 6, 3, 4);
      b('#efbf80', 3, 6, 3, 3);
    }
  }
  ctx.restore();

  function scoop() {
    shape(ctx, '#b98158', [[-9,2],[-8,-4],[-4,-8],[3,-9],[8,-5],[10,1],[8,6],[-7,6]]);
    shape(ctx, '#ffe8b9', [[-8,1],[-6,-5],[-2,-8],[3,-8],[7,-4],[8,2],[5,4],[-7,4]]);
    b('#fff6da', -4, -5, 6, 2);
    b('#efc78d', 0, 2, 4, 2);
    b('#e7af73', -5, 0, 2, 1);
    b('#fff6da', 4, -2, 2, 2);
  }
}

let seed = 447;
const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
const stars = Array.from({length: 275}, () => [random() * 480, random() * 310, random(), random()]);
const planet = document.createElement('canvas');
planet.width = planet.height = 100;
const planetContext = planet.getContext('2d');
for (let y = 0; y < 100; y++) {
  for (let x = 0; x < 100; x++) {
    const dx = (x - 50) / 44;
    const dy = (y - 50) / 44;
    if (dx * dx + dy * dy > 1) continue;
    const shade = Math.max(0, .65 - dx * .32 - dy * .5);
    const bands = Math.sin(y * .32 + Math.sin(x * .07) * 1.3) * .19 + random() * .17;
    const value = Math.max(0, shade + bands);
    block(planetContext, `rgb(${24 + value * 84},${14 + value * 34},${20 + value * 33})`, x, y, 1, 1);
  }
}

export function space(ctx, time, idle, top, bottom) {
  const background = ctx.createLinearGradient(0, top, 0, bottom);
  background.addColorStop(0, '#09070d');
  background.addColorStop(.5, '#160c16');
  background.addColorStop(1, '#08070c');
  ctx.fillStyle = background;
  ctx.fillRect(0, top, 480, bottom - top);
  for (const [x, y, phase, size] of stars) {
    const visible = .37 + .2 * Math.sin(phase * 28 + time * (1 + size * 2));
    ctx.globalAlpha = visible;
    block(ctx, phase > .7 ? '#f4ac66' : '#a6a6c2', x, top + (y + time * (2 + size * 4)) % (bottom - top), size > .94 ? 2 : 1, 1);
  }
  ctx.globalAlpha = idle ? .85 : .55;
  ctx.drawImage(planet, idle ? 377 : 409, top + 9, idle ? 90 : 57, idle ? 90 : 57);
  ctx.globalAlpha = 1;
  if (idle) {
    sparkle(ctx, 65, top + 72, 6, '#d69361');
    sparkle(ctx, 420, bottom - 57, 5, '#f4c381');
    sparkle(ctx, 95, bottom - 74, 3, '#b392a8');
  }
}

export function sparkle(ctx, x, y, size, color) {
  block(ctx, color, x - size, y, size * 2 + 1, 1);
  block(ctx, color, x, y - size, 1, size * 2 + 1);
  block(ctx, '#fff2be', x, y, 1, 1);
}

export function cannon(ctx, time, charging) {
  block(ctx, '#332731', 206, 13, 68, 12);
  block(ctx, '#71565c', 211, 10, 58, 10);
  block(ctx, '#ab8a84', 219, 9, 42, 3);
  block(ctx, '#25212c', 228, 19, 24, 15);
  block(ctx, '#594651', 233, 20, 14, 14);
  block(ctx, charging ? '#ffb63a' : '#964125', 229, 32, 22, 4);
  if (charging) sparkle(ctx, 240, 36, 3 + Math.round(Math.sin(time * 20) * 2), '#ffb63a');
}

export function ship(ctx, x, y, t) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const b = (color, x, y, w, h) => block(ctx, color, x, y, w, h);
  for (const jet of [-22, 17]) {
    const length = 9 + Math.floor((Math.sin(t * 45 + jet) + 1) * 3);
    shape(ctx, '#be472a', [[jet,-1],[jet+8,-1],[jet+5,length],[jet+2,length-2]]);
    b('#ff9f33', jet+2, -1, 4, length-3);
    b('#fff4aa', jet+3, 0, 2, 4);
  }
  shape(ctx, ink, [[-39,-15],[33,-15],[42,-10],[40,-4],[29,1],[-28,1],[-41,-6]]);
  shape(ctx, '#b8c3cf', [[-38,-14],[33,-14],[40,-10],[37,-6],[28,-3],[-30,-3],[-39,-8]]);
  b('#fff4dc', -33, -14, 66, 2);
  b('#922f31', -30, -10, 62, 5);
  b('#ef654b', -26, -10, 53, 2);
  b('#536075', -24, -3, 48, 3);
  b('#ffc264', 32, -9, 4, 2);
  b('#ffc264', -35, -9, 4, 2);
  shape(ctx, '#68647c', [[-14,-15],[-14,-30],[-10,-37],[5,-39],[13,-33],[15,-15]]);
  shape(ctx, '#35495a', [[-12,-17],[-12,-30],[-8,-35],[5,-36],[11,-31],[12,-17]]);
  b('#d1eff0', -11, -31, 2, 9);
  b('#a7c6d0', -8, -35, 9, 1);
  b('#ffe1a4', -4, -29, 10, 9);
  b('#bc7957', 4, -25, 3, 3);
  b('#50363f', 2, -26, 1, 2);
  b('#fff2d3', -6, -31, 12, 3);
  b('#e85542', -5, -29, 9, 1);
  b('#e7d6c3', -7, -20, 14, 6);
  b('#bc4134', -3, -19, 7, 2);
  b('#bcc8d4', 20, -22, 3, 8);
  b('#f0e1cb', 17, -23, 9, 2);
  b('#c8583b', 19, -25, 5, 2);
  ctx.restore();
}
