export const COLUMNS = 6;
export const ROWS = 3;
export const SHIFT = 90;
export const WARNING = 2.7;

export const levelAt = time => Math.min(3, 1 + Math.floor(time / 30));
export const intervalAt = time => [12, 9.5, 7.5][levelAt(time) - 1];

export function createBoard() {
  return Array.from({length: ROWS}, () => Array(COLUMNS).fill(0));
}

export function targetRow(board, column, ingredient, pending) {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][column] === ingredient && !pending.some(shot => shot.row === row && shot.column === column)) return row;
  }
  return -1;
}

export function pickRows(board, previous, level, cycle, random = Math.random) {
  if (cycle === 0) return [ROWS - 1];
  const candidates = board.map((row, index) => ({
    index,
    weight: row.filter(Boolean).length * 1.1 + random() * level * 2 - (previous.includes(index) ? 2 : 0)
  })).sort((a, b) => b.weight - a.weight);
  return candidates.slice(0, level === 3 && cycle % 2 === 0 ? 2 : 1).map(row => row.index);
}

export function clearRows(board, rows) {
  let points = 0;
  const cleared = [];
  for (const row of rows) {
    const count = board[row].filter(stage => stage === 3).length;
    points += 100 * count + 75 * count * (count - 1) / 2;
    board[row].forEach((stage, column) => {
      if (stage) cleared.push({row, column, stage});
      board[row][column] = 0;
    });
  }
  return {points, cleared};
}
