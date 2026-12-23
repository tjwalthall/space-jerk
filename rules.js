export const LEVEL_SECONDS = 30;
export const SPOTS = 36;

export const ULTRA_POINTS = SPOTS * 1000;

// Portrait loses six glasses per shot instead of four. Space its shots farther apart.
export function laserInterval(level, rows) {
  return (2 + 12 * .79 ** (level - 1)) * rows / 4;
}

export function createGame(columns, level = 1, score = 0) {
  const center = Math.floor(columns / 2);
  const rows = SPOTS / columns;
  return {
    columns, rows, level, time: 0, score, floats: 0,
    board: Array.from({length: columns}, () => Array(SPOTS / columns).fill(0)),
    column: center, ship: center, direction: 1,
    cannon: {
      from: center, to: center + 1, start: 0, direction: 1,
      duration: .24 + .32 * .86 ** (level - 1),
      armed: false, ready: laserInterval(level, rows)
    }
  };
}

// Each column is stored from the bottom up. Aim past completed floats.
export function aim(game) {
  let column = game.column;
  let direction = game.direction;
  for (let i = 0; i < game.columns * 2; i++) {
    const row = game.board[column].findIndex(stage => stage < 3);
    if (row !== -1) return {column, row, direction};
    if (column + direction < 0 || column + direction >= game.columns) direction *= -1;
    column += direction;
  }
  return null;
}

export function serve(game) {
  if (game.time >= LEVEL_SECONDS) return null;
  const target = aim(game);
  if (!target) return null;
  const {column, row, direction} = target;
  // Reserve the ingredient immediately, even while earlier shots are in flight.
  const stage = ++game.board[column][row];
  game.direction = direction;
  game.column = column;
  if (stage === 3) {
    game.floats++;
    if (game.floats === SPOTS) {
      game.cannon.armed = false;
      game.score += ULTRA_POINTS;
    } else {
      game.column = aim(game).column;
    }
  }
  return {column, row, stage};
}

function discharge(game, column) {
  const cells = game.board[column];
  let complete = 0;
  const awards = cells.map(stage => {
    if (stage !== 3) return 0;
    const award = 500 + 125 * complete;
    complete++;
    return award;
  });
  game.floats -= complete;
  game.score += awards.reduce((total, value) => total + value, 0);
  game.board[column] = Array(game.rows).fill(0);
  return {column, cells, awards};
}

export function cannonPosition(game) {
  const {from, to, start, duration} = game.cannon;
  const progress = Math.max(0, Math.min(1, (game.time - start) / duration));
  return from + (to - from) * progress;
}

// Plan one crossing ahead so the barrel can glow before an exact vertical hit.
export function advanceCannon(game, random = Math.random) {
  const gun = game.cannon;
  if (game.floats === SPOTS || game.time >= LEVEL_SECONDS) return null;
  if (game.time < gun.start + gun.duration) return null;
  const hit = gun.armed ? discharge(game, gun.to) : null;
  if (hit) {
    gun.ready = game.time + laserInterval(game.level, game.rows) * (.95 + random() * .1);
  }
  if (gun.to === 0 || gun.to === game.columns - 1) gun.direction *= -1;
  gun.from = gun.to;
  gun.to += gun.direction;
  gun.start = game.time + (hit ? .18 : 0);

  const occupied = game.board.map(column => column[0] > 0);
  const moreAhead = occupied.some((filled, index) => filled && (index - gun.to) * gun.direction > 0);
  const ready = gun.start + gun.duration >= gun.ready;
  gun.armed = ready && (occupied[gun.to] ? !moreAhead || random() < .66 : !occupied.some(Boolean));
  return hit;
}
