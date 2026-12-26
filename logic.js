// Spiellogik ohne Oberfläche. Ein Spiel ist nur die Liste aller Züge in Reihenfolge;
// Punktestand, Runde und aktueller Spieler werden daraus berechnet.

export function newGame(players, target = 10000, finishRound = true) {
  return { players: [...players], target, finishRound, turns: [] };
}

export function totals(game) {
  const sums = game.players.map(() => 0);
  game.turns.forEach((points, i) => { sums[i % game.players.length] += points; });
  return sums;
}

export const currentPlayer = (game) => game.turns.length % game.players.length;

export const currentRound = (game) => Math.floor(game.turns.length / game.players.length) + 1;

export function isOver(game) {
  if (Math.max(...totals(game)) < game.target) return false;
  return !game.finishRound || currentPlayer(game) === 0;
}

// Bei Gleichstand gibt es mehrere Gewinner.
export function winners(game) {
  if (!isOver(game)) return [];
  const sums = totals(game);
  const best = Math.max(...sums);
  return sums.flatMap((sum, i) => (sum === best ? [i] : []));
}

export function addTurn(game, points) {
  if (isOver(game)) return game;
  return { ...game, turns: [...game.turns, points] };
}

export const undo = (game) => ({ ...game, turns: game.turns.slice(0, -1) });
