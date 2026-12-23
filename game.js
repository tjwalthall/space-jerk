import {space, recipe, layout, drawGame, drawUltra, ULTRA_DURATION} from './art.js';
import {lettering} from './lettering.js';
import {ArcadeAudio} from './audio.js';
import {LEVEL_SECONDS, SPOTS, ULTRA_POINTS, createGame, serve, advanceCannon} from './rules.js';

const $ = id => document.getElementById(id);
const ctx = $('field').getContext('2d');
const audio = new ArcadeAudio();
const formatScore = value => String(value).padStart(6, '0');
const storageKey = 'space-jerk-scores-v1';
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const overlays = ['title', 'crawl', 'clear', 'over'];
let leaders = [];
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(stored)) leaders = stored.filter(entry =>
    entry && /^[A-Z0-9]{1,3}$/.test(entry.name) && Number.isFinite(entry.score)
  ).sort((a, b) => b.score - a.score).slice(0, 5);
} catch { /* Storage can be disabled in private browsing. */ }

let mode = 'title';
let game;
let shots = [];
let hits = [];
let time = 0;
let previousFrame;
let ultraTime = 0;
let movement;

function show(screen) {
  mode = screen;
  movement = undefined;
  for (const id of overlays) $(id).hidden = id !== screen;
  const active = screen === 'play' || screen === 'ultra';
  $('hud').hidden = $('touch').hidden = !active;
  $('utility').hidden = active || screen === 'clear';
  resize();
}

function resize() {
  const field = $('field');
  const scale = Math.min(2, 1728 / Math.max(field.clientWidth, field.clientHeight));
  field.width = Math.round(field.clientWidth * scale);
  field.height = Math.round(field.clientHeight * scale);
  ctx.imageSmoothingEnabled = true;
}

function startLevel(level, score) {
  audio.unlock();
  audio.next = audio.step = 0;
  shots = [];
  hits = [];
  show('play');
  game = createGame(ctx.canvas.width < ctx.canvas.height ? 6 : 9, level, score);
  previousFrame = undefined;
  updateHud();
  document.activeElement.blur();
}

function start() {
  startLevel(1, 0);
}

function nextLevel() {
  if (mode === 'clear') startLevel(game.level + 1, game.score);
}

function updateHud() {
  const remaining = Math.ceil(LEVEL_SECONDS - game.time);
  const progress = 'LV ' + game.level + '  ' + String(game.floats).padStart(2, '0') + '/' + SPOTS;
  lettering($('progress'), mode === 'ultra' ? 'ULTRA LASER' : progress, mode === 'ultra');
  lettering($('score'), formatScore(game.score), true);
  lettering($('time'), Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0'), true);
}

function playing() {
  return mode === 'play' && !$('instructions').open && !document.hidden;
}

function launch() {
  if (!playing()) return;
  const order = serve(game);
  if (!order) return;
  if (game.floats === SPOTS) {
    // Lock the win on the input frame, before the next timer tick or alien shot.
    show('ultra');
    ultraTime = 0;
    updateHud();
    audio.effect('beam');
    return;
  }
  const duration = prefersReducedMotion ? 0 : .085 + .16 * order.row / game.rows;
  if (duration) shots.push({...order, start: game.time, duration});
  audio.effect(['glass', 'beer', 'cream'][order.stage - 1]);
}

function move(direction) {
  if (!playing()) return;
  game.direction = direction;
  const column = game.column;
  for (let i = column + direction; i >= 0 && i < game.columns; i += direction) {
    if (game.board[i].at(-1) < 3) {
      game.column = i;
      break;
    }
  }
}

function beginMove(direction, owner) {
  if (!playing()) return;
  move(direction);
  movement = {direction, owner, next: time + .22};
}

function update(dt) {
  if (document.hidden || $('instructions').open) return;
  if (mode === 'ultra') {
    ultraTime += dt;
    if (ultraTime >= ULTRA_DURATION) {
      show('clear');
      lettering($('cleared'), 'LEVEL ' + game.level + ' CLEAR', true);
      $('reward').textContent = '+' + ULTRA_POINTS.toLocaleString() + ' POINTS';
      $('next').textContent = '▶ START LEVEL ' + (game.level + 1);
      $('next').focus({preventScroll: true});
    }
    return;
  }
  if (mode !== 'play') return;
  game.time = Math.min(LEVEL_SECONDS, game.time + dt);
  if (game.time >= LEVEL_SECONDS) {
    finish();
    return;
  }
  if (movement && time >= movement.next) {
    move(movement.direction);
    movement.next = time + .14;
  }
  game.ship += (game.column - game.ship) * Math.min(1, dt * 22);
  const hit = advanceCannon(game);
  if (hit) {
    hits.push({...hit, time: game.time});
    shots = shots.filter(shot => shot.column !== hit.column);
    audio.effect('beam');
    if (hit.awards.some(Boolean)) audio.effect('score');
  }
  hits = hits.filter(hit => game.time - hit.time < 1);
  shots = shots.filter(shot => {
    if (game.time - shot.start < shot.duration) return true;
    audio.effect('pop');
    return false;
  });
  audio.music(game.time);
  updateHud();
}

function finish() {
  show('over');
  $('reached').textContent = `LEVEL ${game.level} · ${game.floats}/${SPOTS} FLOATS`;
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
$('next').addEventListener('click', nextLevel);
$('help').addEventListener('click', () => {
  movement = undefined;
  $('instructions').showModal();
});
$('timer').addEventListener('click', () => $('help').click());
$('close-help').addEventListener('click', () => $('instructions').close());
$('sound').addEventListener('click', () => {
  audio.enabled = !audio.enabled;
  if (audio.enabled) audio.unlock();
  $('sound').setAttribute('aria-pressed', audio.enabled);
  $('toggle-audio').textContent = audio.enabled ? 'SOUND ON' : 'SOUND OFF';
});

$('toggle-audio').addEventListener('click', () => $('sound').click());
$('serve').addEventListener('click', launch);
$('field').addEventListener('pointerdown', event => {
  if (!playing() || event.button !== 0) return;
  const grid = layout(ctx, game);
  const x = event.offsetX * grid.w / ctx.canvas.clientWidth;
  const column = Math.round((x - grid.x(0)) / grid.pitch);
  game.column = Math.max(0, Math.min(game.columns - 1, column));
  launch();
});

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

window.addEventListener('keydown', event => {
  if ($('instructions').open || event.altKey || event.ctrlKey || event.metaKey || mode === 'over') return;
  if (event.code === 'Space' || (event.code === 'Enter' && document.activeElement === document.body)) {
    event.preventDefault();
    if (event.repeat) return;
    if (mode === 'title') opening();
    else if (mode === 'crawl') start();
    else if (mode === 'clear') nextLevel();
    else if (event.code === 'Space') launch();
    return;
  }
  if (event.repeat) return;
  if (event.code === 'KeyM') $('sound').click();
  if (event.code === 'KeyP' || event.code === 'Escape') $('help').click();
  if (event.code in directions) {
    event.preventDefault();
    beginMove(directions[event.code], event.code);
  }
});
window.addEventListener('keyup', event => {
  if (movement?.owner === event.code) movement = undefined;
});
window.addEventListener('blur', () => { movement = undefined; });
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { previousFrame = undefined; });

function frame(timestamp) {
  const dt = previousFrame === undefined ? 0 : (timestamp - previousFrame) / 1000;
  previousFrame = timestamp;
  if (!$('instructions').open) time += dt;
  update(dt);
  const visualTime = prefersReducedMotion ? 0 : time;
  space(ctx, visualTime);
  if (mode === 'play') drawGame(ctx, game, shots, hits, visualTime);
  if (mode === 'ultra') drawUltra(ctx, game, ultraTime, visualTime, prefersReducedMotion);
  requestAnimationFrame(frame);
}

$('start').textContent = '▶ JUST PRESS START';
$('start').disabled = false;
for (const label of document.querySelectorAll('#hud span, #start, .title p')) {
  lettering(label, label.textContent);
}
recipe(document.querySelector('.recipe canvas').getContext('2d'));
resize();
requestAnimationFrame(frame);
