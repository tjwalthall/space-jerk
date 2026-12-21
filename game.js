import {space, sprite, ship, sparkle, cannon} from './art.js';
import {ArcadeAudio} from './audio.js';
import {COLUMNS, SHIFT, WARNING, levelAt, intervalAt, createBoard, targetRow, pickRows, clearRows} from './rules.js';

const $ = id => document.getElementById(id);
const ctx = $('field').getContext('2d');
ctx.imageSmoothingEnabled = false;
const audio = new ArcadeAudio();
const ingredientSprites = [1, 'drop', 'scoop'];
const effects = ['glass', 'beer', 'cream'];
const rowY = [74, 126, 178];
const columnX = column => 65 + column * 70;
const formatScore = value => String(value).padStart(6, '0');
const storageKey = 'space-jerk-scores-v1';
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const overlays = ['title', 'crawl', 'over'];
let leaders = [];
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(stored)) leaders = stored.filter(entry =>
    entry && /^[A-Z0-9]{1,3}$/.test(entry.name) && Number.isFinite(entry.score)
  ).sort((a, b) => b.score - a.score).slice(0, 5);
} catch { /* Storage can be disabled in private browsing. */ }

let mode = 'title';
let game;
let time = 0;
let previousFrame;
let movement;
let noticeUntil = 0;

function show(screen) {
  mode = screen;
  movement = undefined;
  for (const id of overlays) $(id).hidden = id !== screen;
  if (screen !== 'play') $('warning').hidden = true;
}

function start() {
  audio.unlock();
  audio.next = audio.step = 0;
  game = {
    time: 0, score: 0, column: 2, x: columnX(2), board: createBoard(),
    pending: [], particles: [], transforms: [], beams: [],
    cycle: 0, lastRows: [], target: [], beamAt: intervalAt(0),
    cycleStart: 0, shotAt: -1
  };
  noticeUntil = 0;
  show('play');
  $('launch').blur();
  $('again').blur();
  updateHud();
}

function updateHud() {
  $('score').textContent = formatScore(game?.score ?? 0);
  $('best').textContent = formatScore(Math.max(leaders[0]?.score ?? 0, game?.score ?? 0));
  $('level').textContent = String(levelAt(game?.time ?? 0)).padStart(2, '0');
  const remaining = Math.ceil(SHIFT - (game?.time ?? 0));
  $('time').textContent = `0${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  $('charge').value = mode === 'play' ? (game.time - game.cycleStart) / (game.beamAt - game.cycleStart) : 0;
  $('cannon-state').textContent = mode !== 'play' ? 'STANDBY' :
    game.target.length ? 'LOCKED' : game.beams.length ? 'FIRING' : 'CHARGING';
}

function launch(ingredient) {
  if (mode !== 'play' || $('instructions').open || game.time < game.shotAt) return;
  const {column} = game;
  const row = targetRow(game.board, column, ingredient, game.pending);
  if (row === -1) {
    const messages = ['COLUMN FULL', 'NEED AN EMPTY GLASS', 'NEED ROOT BEER IN A GLASS'];
    if (!game.target.length) notice(messages[ingredient], .7);
    audio.effect('miss');
    game.shotAt = game.time + .11;
    return;
  }
  const duration = (237 - rowY[row]) / 550;
  game.pending.push({row, column, ingredient, start: game.time, arrival: game.time + duration});
  game.shotAt = game.time + .105;
  audio.effect(effects[ingredient]);
}

function notice(message, seconds) {
  $('warning').textContent = message;
  $('warning').hidden = false;
  noticeUntil = game.time + seconds;
}

function move(direction) {
  if (mode === 'play' && !$('instructions').open) {
    game.column = Math.max(0, Math.min(COLUMNS - 1, game.column + direction));
  }
}

function beginMove(direction, owner) {
  if (mode !== 'play' || $('instructions').open) return;
  move(direction);
  movement = {direction, owner, next: time + .22};
}

function bubbles(x, y, finished) {
  const colors = finished ? ['#fff5bf', '#ffd06c', '#f7952b'] : ['#cd7334', '#f6b766', '#a16f60'];
  const count = prefersReducedMotion ? 4 : finished ? 22 : 10;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const speed = 14 + Math.random() * 55;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 12,
      life: .25 + Math.random() * .55, size: Math.random() < .7 ? 1 : 2, color: colors[i % colors.length]
    });
  }
}

function fire() {
  const rows = game.target;
  const {points, cleared} = clearRows(game.board, rows);
  game.score += points;
  game.beams = rows.map(row => ({row, until: game.time + .30, points: points ?
    cleared.filter(cell => cell.row === row && cell.stage === 3).length : 0}));
  for (const cell of cleared) {
    const x = columnX(cell.column);
    const y = rowY[cell.row];
    bubbles(x, y, cell.stage === 3);
    if (cell.stage === 3) game.transforms.push({x, y, until: game.time + .85});
  }
  // The cannon also vaporizes shots that are still inbound to the cleared rows.
  game.pending = game.pending.filter(shot => !rows.includes(shot.row));
  game.lastRows = rows;
  game.target = [];
  game.cycle++;
  game.cycleStart = game.time;
  game.beamAt = Math.min(SHIFT, game.time + intervalAt(game.time));
  audio.effect('beam');
  if (points) audio.effect('score');
  notice(points ? `+${points} POINTS` : 'ROW CLEARED', .9);
}

function update(dt) {
  if (mode !== 'play' || $('instructions').open || document.hidden) return;
  game.time = Math.min(SHIFT, game.time + dt);
  if (movement && time >= movement.next) {
    move(movement.direction);
    movement.next = time + .15;
  }
  game.x += (columnX(game.column) - game.x) * Math.min(1, dt * 24);
  for (const shot of game.pending) {
    if (shot.arrival <= game.time) {
      game.board[shot.row][shot.column] = shot.ingredient + 1;
      audio.effect('pop');
    }
  }
  game.pending = game.pending.filter(shot => shot.arrival > game.time);
  if (!game.target.length && game.beamAt - game.time <= WARNING) {
    game.target = pickRows(game.board, game.lastRows, levelAt(game.time), game.cycle);
    notice(`⚠ ROW ${game.target.map(row => row + 1).sort().join(' + ')} LOCKED`, WARNING);
    audio.effect('warning');
  }
  if (game.time >= game.beamAt) fire();
  if (game.time >= noticeUntil) $('warning').hidden = true;
  game.beams = game.beams.filter(beam => beam.until > game.time);
  game.transforms = game.transforms.filter(effect => effect.until > game.time);
  for (const particle of game.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += dt * 35;
  }
  game.particles = game.particles.filter(particle => particle.life > 0);
  audio.music(game.time);
  if (game.time >= SHIFT) finish();
  updateHud();
}

function draw() {
  const idle = mode === 'title' || mode === 'crawl';
  const visualTime = prefersReducedMotion ? 0 : time;
  space(ctx, visualTime, idle, 0, 300);
  if (idle) return;
  cannon(ctx, visualTime, game.target.length > 0);
  for (const [row, values] of game.board.entries()) {
    const y = rowY[row];
    if (game.target.includes(row)) {
      ctx.fillStyle = '#ffc155';
      ctx.fillRect(10, y - 9, 2, 18);
      ctx.fillRect(468, y - 9, 2, 18);
      ctx.font = 'bold 8px monospace';
      ctx.fillText(String(row + 1), 17, y + 3);
      ctx.fillText(String(row + 1), 458, y + 3);
    }
    values.forEach((stage, column) => {
      if (stage) sprite(ctx, stage, columnX(column), y + Math.round(Math.sin(visualTime * 3 + column) * 1.1), visualTime);
    });
  }
  for (const shot of game.pending) {
    const progress = Math.max(0, (game.time - shot.start) / (shot.arrival - shot.start));
    const y = 237 + (rowY[shot.row] - 237) * progress;
    sprite(ctx, ingredientSprites[shot.ingredient], columnX(shot.column), y);
  }
  for (const beam of game.beams) {
    const y = rowY[beam.row];
    ctx.globalAlpha = Math.min(1, (beam.until - game.time) * 4);
    ctx.fillStyle = '#9d4a19';
    ctx.fillRect(237, 36, 6, y - 36);
    ctx.fillRect(0, y - 6, 480, 13);
    ctx.fillStyle = '#ffb746';
    ctx.fillRect(0, y - 3, 480, 7);
    ctx.fillStyle = '#fff0b3';
    ctx.fillRect(0, y, 480, 2);
    ctx.globalAlpha = 1;
  }
  for (const effect of game.transforms) {
    const y = effect.y - (effect.until - game.time < .6 ? (.6 - effect.until + game.time) * 30 : 0);
    sprite(ctx, 'can', effect.x, y);
    sparkle(ctx, effect.x + 12, y - 8, 4, '#ffca57');
  }
  for (const particle of game.particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 3);
    ctx.fillStyle = particle.color;
    ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#b17b5c';
  ctx.fillRect(columnX(game.column) - 5, 222, 11, 1);
  ctx.fillRect(columnX(game.column) - 2, 218, 5, 1);
  ship(ctx, game.x, 274, visualTime);
}

function finish() {
  show('over');
  $('result').textContent = `${game.score.toLocaleString()} POINTS`;
  $('entry').hidden = false;
  $('entry').reset();
  renderScores();
  $('initials').focus({preventScroll: true});
}

function renderScores() {
  $('leaders').replaceChildren(...leaders.map(entry => {
    const item = document.createElement('li');
    item.textContent = `${entry.name.padEnd(3, ' ')} · ${formatScore(entry.score)}`;
    return item;
  }));
}

$('entry').addEventListener('submit', event => {
  event.preventDefault();
  if (mode !== 'over' || $('entry').hidden) return;
  leaders.push({name: $('initials').value.toUpperCase(), score: game.score});
  leaders.sort((a, b) => b.score - a.score);
  leaders = leaders.slice(0, 5);
  try { localStorage.setItem(storageKey, JSON.stringify(leaders)); } catch { /* Keep scores in memory. */ }
  $('entry').hidden = true;
  renderScores();
  updateHud();
  $('again').focus();
});

function opening() {
  audio.unlock();
  show('crawl');
  $('launch').focus();
}

$('start').addEventListener('click', opening);
$('launch').addEventListener('click', start);
$('again').addEventListener('click', start);
$('help').addEventListener('click', () => {
  movement = undefined;
  $('instructions').showModal();
});
$('close-help').addEventListener('click', () => $('instructions').close());
$('sound').addEventListener('click', () => {
  audio.enabled = !audio.enabled;
  if (audio.enabled) audio.unlock();
  $('sound').setAttribute('aria-pressed', audio.enabled);
  $('sound').querySelector('span').textContent = audio.enabled ? 'SOUND ON' : 'SOUND OFF';
});

for (const button of document.querySelectorAll('[data-shot]')) {
  const ingredient = Number(button.dataset.shot);
  const icon = button.querySelector('canvas').getContext('2d');
  sprite(icon, ingredientSprites[ingredient], 13, 14);
  button.addEventListener('click', () => launch(ingredient));
}
for (const button of document.querySelectorAll('[data-move]')) {
  const direction = Number(button.dataset.move);
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    beginMove(direction, event.pointerId);
  });
  button.addEventListener('lostpointercapture', event => {
    if (movement?.owner === event.pointerId) movement = undefined;
  });
  button.addEventListener('click', event => {
    if (event.detail === 0) move(direction);
  });
}

const directions = {ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1};
const shots = {Digit1: 0, Digit2: 1, Digit3: 2, KeyZ: 0, KeyX: 1, KeyC: 2};
window.addEventListener('keydown', event => {
  if ($('instructions').open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (mode === 'title' && event.code === 'Enter' && document.activeElement === document.body) {
    opening();
    return;
  }
  if (mode !== 'play') return;
  if (event.code in directions) {
    event.preventDefault();
    if (!event.repeat) beginMove(directions[event.code], event.code);
  } else if (event.code in shots) {
    event.preventDefault();
    if (!event.repeat) launch(shots[event.code]);
  }
});
window.addEventListener('keyup', event => {
  if (movement?.owner === event.code) movement = undefined;
});
window.addEventListener('blur', () => { movement = undefined; });

function frame(timestamp) {
  const dt = previousFrame === undefined ? 0 : Math.min(.05, (timestamp - previousFrame) / 1000);
  previousFrame = timestamp;
  time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
updateHud();
requestAnimationFrame(frame);
