// Spiellogik ohne Oberfläche. Ein Spiel ist nur die Liste aller Züge in Reihenfolge;
// Punktestand, Runde und aktueller Spieler werden daraus berechnet.

// mode, wann das Spiel endet:
//   'first'  sofort, wenn jemand das Ziel erreicht
//   'round'  nach der Runde, in der jemand das Ziel erreicht; dann zählen die meisten Punkte
//   'all'    wenn alle das Ziel erreicht haben; es zählt, wer zuerst da war. Fertige setzen aus.
// first: Nummer des Spielers, der beginnt.
export function newGame(players, target = 10000, mode = 'round', first = 0) {
  return { players: [...players], target, mode, first, turns: [] };
}

// Ältere gespeicherte Spiele kennen nur finishRound (ja/nein).
export const modeOf = ({ mode, finishRound }) => mode ?? (finishRound === false ? 'first' : 'round');

// Bereich eines Punktestands: 'warn' in den vorletzten, 'final' in den letzten 1.000 Punkten
// vor dem Ziel (bei 10.000: 8.000 bis 8.950 und ab 9.000), 'done' ab dem Ziel.
export function zone(sum, target) {
  if (sum >= target) return 'done';
  if (sum >= target - 1000) return 'final';
  return sum >= target - 2000 ? 'warn' : '';
}

// Schlussregel: Im Bereich 'final' zählt ein Zug nur, wenn er das Ziel erreicht oder überschreitet.
export const counts = (sum, points, target) => zone(sum, target) !== 'final' || sum + points >= target;

// Spielt alle Züge nach. who, counted, rounds: je Zug der Spieler, ob er gezählt hat und die Runde.
// finished: Spieler in der Reihenfolge, in der sie das Ziel erreicht haben, mit Runde.
// next, round: wer als Nächstes dran ist und in welcher Runde.
export function evaluate(game) {
  const order = seats(game);
  const all = modeOf(game) === 'all';
  const sums = game.players.map(() => 0);
  const result = { sums, who: [], counted: [], rounds: [], finished: [] };
  let seat = 0;
  let round = 1;
  const advance = () => {
    seat += 1;
    if (seat === order.length) { seat = 0; round += 1; }
  };
  game.turns.forEach((points) => {
    const p = order[seat];
    const ok = counts(sums[p], points, game.target);
    const before = sums[p];
    if (ok) sums[p] += points;
    if (before < game.target && sums[p] >= game.target) result.finished.push({ player: p, round });
    result.who.push(p);
    result.counted.push(ok);
    result.rounds.push(round);
    advance();
    if (all && result.finished.length < order.length) {
      while (sums[order[seat]] >= game.target) advance();
    }
  });
  const reached = result.finished.length;
  const over = { first: reached > 0, round: reached > 0 && seat === 0, all: reached === order.length }[modeOf(game)];
  return { ...result, next: order[seat], round, over };
}

// Spieler in Zugreihenfolge, beginnend mit dem Startspieler.
export const seats = (game) => game.players.map((_, i) => ((game.first ?? 0) + i) % game.players.length);

export const totals = (game) => evaluate(game).sums;
export const currentPlayer = (game) => evaluate(game).next;
export const currentRound = (game) => evaluate(game).round;
export const isOver = (game) => evaluate(game).over;

// Rangliste: nach Punkten, bei Gleichstand teilen sich Spieler den Platz (1, 2, 2, 4).
// Im Modus 'all' nach der Reihenfolge, in der das Ziel erreicht wurde.
export function ranking(game) {
  const { sums, finished } = evaluate(game);
  if (modeOf(game) === 'all') {
    return finished.map(({ player, round }, i) => ({ player, round, sum: sums[player], place: i + 1 }));
  }
  return sums.map((sum, player) => ({ player, sum, place: sums.filter((s) => s > sum).length + 1 }))
    .sort((a, b) => a.place - b.place);
}

// Bei Gleichstand gibt es mehrere Gewinner.
export const winners = (game) => (isOver(game)
  ? ranking(game).filter(({ place }) => place === 1).map(({ player }) => player) : []);

// Wer die meisten Macken im Spiel hatte (bei Gleichstand mehrere, ohne Macken niemand).
export function mackeKings(game) {
  const { who } = evaluate(game);
  const macken = game.players.map(() => 0);
  game.turns.forEach((points, i) => { if (points === 0) macken[who[i]] += 1; });
  const count = Math.max(...macken);
  return { count, players: count === 0 ? [] : macken.flatMap((m, p) => (m === count ? [p] : [])) };
}

// Der Letzte beginnt das nächste Spiel. Bei Gleichstand der, der im alten Spiel früher dran war.
export function nextFirst(game) {
  const ranks = ranking(game);
  const last = ranks.at(-1).place;
  return seats(game).find((p) => ranks.some(({ player, place }) => player === p && place === last));
}

export function addTurn(game, points) {
  if (isOver(game)) return game;
  return { ...game, turns: [...game.turns, points] };
}

export const undo = (game) => ({ ...game, turns: game.turns.slice(0, -1) });
