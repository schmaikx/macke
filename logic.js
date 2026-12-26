// Spiellogik ohne Oberfläche. Ein Spiel ist nur die Liste aller Züge in Reihenfolge;
// Punktestand, Runde und aktueller Spieler werden daraus berechnet.

// first: Nummer des Spielers, der beginnt. Fehlt bei älteren gespeicherten Spielen, dann beginnt der erste.
export function newGame(players, target = 10000, finishRound = true, first = 0) {
  return { players: [...players], target, finishRound, first, turns: [] };
}

// Welcher Spieler macht den Zug mit dieser Nummer?
export const playerOf = (game, turn) => ((game.first ?? 0) + turn) % game.players.length;

// Bereich eines Punktestands: 'warn' in den vorletzten, 'final' in den letzten 1.000 Punkten
// vor dem Ziel (bei 10.000: 8.000 bis 8.950 und ab 9.000), 'done' ab dem Ziel.
export function zone(sum, target) {
  if (sum >= target) return 'done';
  if (sum >= target - 1000) return 'final';
  return sum >= target - 2000 ? 'warn' : '';
}

// Schlussregel: Im Bereich 'final' zählt ein Zug nur, wenn er das Ziel erreicht oder überschreitet.
export const counts = (sum, points, target) => zone(sum, target) !== 'final' || sum + points >= target;

// Punktestände und je Zug, ob er gezählt hat.
export function evaluate(game) {
  const sums = game.players.map(() => 0);
  const counted = game.turns.map((points, i) => {
    const p = playerOf(game, i);
    const ok = counts(sums[p], points, game.target);
    if (ok) sums[p] += points;
    return ok;
  });
  return { sums, counted };
}

export const totals = (game) => evaluate(game).sums;

export const currentPlayer = (game) => playerOf(game, game.turns.length);

export const currentRound = (game) => Math.floor(game.turns.length / game.players.length) + 1;

export function isOver(game) {
  if (Math.max(...totals(game)) < game.target) return false;
  return !game.finishRound || game.turns.length % game.players.length === 0;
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

// Wer die meisten Macken im Spiel hatte (bei Gleichstand mehrere, ohne Macken niemand).
export function mackeKings(game) {
  const macken = game.players.map(() => 0);
  game.turns.forEach((points, i) => { if (points === 0) macken[playerOf(game, i)] += 1; });
  const count = Math.max(...macken);
  return { count, players: count === 0 ? [] : macken.flatMap((m, p) => (m === count ? [p] : [])) };
}

// Der Letzte beginnt das nächste Spiel. Bei Gleichstand der, der im alten Spiel früher dran war.
export function nextFirst(game) {
  const sums = totals(game);
  const least = Math.min(...sums);
  return game.players.map((_, turn) => playerOf(game, turn)).find((p) => sums[p] === least);
}

export function addTurn(game, points) {
  if (isOver(game)) return game;
  return { ...game, turns: [...game.turns, points] };
}

export const undo = (game) => ({ ...game, turns: game.turns.slice(0, -1) });
