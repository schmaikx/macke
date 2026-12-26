// Spiellogik ohne Oberfläche. Ein Spiel ist nur die Liste aller Züge in Reihenfolge;
// Punktestand, Runde und aktueller Spieler werden daraus berechnet.

export function newGame(players, target = 10000, finishRound = true) {
  return { players: [...players], target, finishRound, turns: [] };
}

// Bereich eines Punktestands: 'warn' in den vorletzten, 'final' in den letzten 1.000 Punkten
// vor dem Ziel (bei 10.000: 8.000 bis 9.000 und über 9.000), 'done' ab dem Ziel.
export function zone(sum, target) {
  if (sum >= target) return 'done';
  if (sum > target - 1000) return 'final';
  return sum >= target - 2000 ? 'warn' : '';
}

// Schlussregel: Im Bereich 'final' zählt ein Zug nur, wenn er das Ziel erreicht oder überschreitet.
export const counts = (sum, points, target) => zone(sum, target) !== 'final' || sum + points >= target;

// Punktestände und je Zug, ob er gezählt hat.
export function evaluate(game) {
  const sums = game.players.map(() => 0);
  const counted = game.turns.map((points, i) => {
    const p = i % game.players.length;
    const ok = counts(sums[p], points, game.target);
    if (ok) sums[p] += points;
    return ok;
  });
  return { sums, counted };
}

export const totals = (game) => evaluate(game).sums;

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

// Alle Spieler nach Punkten sortiert; bei Gleichstand teilen sie sich den Platz (1, 2, 2, 4).
export function ranking(game) {
  const sums = totals(game);
  return sums.map((sum, player) => ({ player, sum, place: sums.filter((s) => s > sum).length + 1 }))
    .sort((a, b) => a.place - b.place);
}

export function addTurn(game, points) {
  if (isOver(game)) return game;
  return { ...game, turns: [...game.turns, points] };
}

export const undo = (game) => ({ ...game, turns: game.turns.slice(0, -1) });
