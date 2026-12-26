import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, addTurn, totals, currentPlayer, currentRound, isOver, winners, undo, zone, evaluate, ranking, nextFirst, mackeKings } from './logic.js';

const play = (game, ...points) => points.reduce(addTurn, game);

test('zählt Punkte pro Spieler und wechselt reihum', () => {
  const g = play(newGame(['A', 'B', 'C']), 300, 0, 500, 150);
  assert.deepEqual(totals(g), [450, 0, 500]);
  assert.equal(currentPlayer(g), 1);
  assert.equal(currentRound(g), 2);
});

test('Runde wird zu Ende gespielt, Nachzügler kann noch gewinnen', () => {
  let g = play(newGame(['A', 'B'], 5000), 5000);
  assert.equal(isOver(g), false);
  g = play(g, 5200);
  assert.deepEqual(winners(g), [1]);
});

test('ohne Rundenende gewinnt, wer das Ziel zuerst erreicht', () => {
  assert.deepEqual(winners(play(newGame(['A', 'B'], 5000, 'first'), 5000)), [0]);
});

test('Gleichstand ergibt mehrere Gewinner', () => {
  assert.deepEqual(winners(play(newGame(['A', 'B'], 5000), 5000, 5000)), [0, 1]);
});

test('nach Spielende zählt nichts mehr, Rückgängig öffnet das Spiel wieder', () => {
  const g = play(newGame(['A', 'B'], 5000), 5000, 0);
  assert.equal(addTurn(g, 500), g);
  assert.equal(isOver(undo(g)), false);
  assert.deepEqual(undo(newGame(['A', 'B'])).turns, []);
});

test('Bereiche vor dem Ziel', () => {
  assert.deepEqual([7950, 8000, 8950, 9000, 9950, 10000].map((s) => zone(s, 10000)),
    ['', 'warn', 'warn', 'final', 'final', 'done']);
});

test('ab genau 9.000 zählt nur ein Zug, der das Ziel erreicht', () => {
  let g = play(newGame(['A', 'B']), 8950, 0, 350, 0, 650, 0);
  assert.deepEqual(totals(g), [9300, 0]);
  assert.equal(evaluate(g).counted[4], false);
  g = play(g, 700, 0);
  assert.deepEqual(totals(g), [10000, 0]);
  assert.deepEqual(winners(g), [0]);
  assert.deepEqual(totals(play(newGame(['A', 'B']), 9300, 0, 1200)), [10500, 0]);
  for (const target of [5000, 10000, 15000, 20000]) {
    const at = play(newGame(['A', 'B'], target), target - 1000, 0, 950, 0);
    assert.deepEqual(totals(at), [target - 1000, 0]);
    assert.deepEqual(totals(play(at, 1000)), [target, 0]);
  }
});

test('Rangliste sortiert nach Punkten, Gleichstand teilt den Platz', () => {
  const g = play(newGame(['A', 'B', 'C', 'D'], 5000), 300, 500, 5000, 500);
  assert.deepEqual(ranking(g).map((r) => [r.place, r.player]), [[1, 2], [2, 1], [2, 3], [4, 0]]);
});

test('der Letzte beginnt das nächste Spiel, die Sitzordnung bleibt', () => {
  const g = play(newGame(['A', 'B', 'C'], 5000), 5000, 500, 200);
  assert.equal(nextFirst(g), 2);
  let next = newGame(g.players, 5000, 'round', nextFirst(g));
  assert.equal(currentPlayer(next), 2);
  next = play(next, 300, 5000);
  assert.deepEqual(totals(next), [5000, 0, 300]);
  assert.equal(isOver(next), false);
  next = play(next, 50);
  assert.equal(isOver(next), true);
  assert.equal(nextFirst(next), 1);
});

test('teilen sich zwei den letzten Platz, beginnt wer früher dran war', () => {
  assert.equal(nextFirst(play(newGame(['A', 'B', 'C'], 5000, 'round', 2), 0, 5000, 0)), 2);
});

test('ältere Spielstände ohne Startspieler bleiben lesbar', () => {
  assert.deepEqual(totals({ players: ['A', 'B'], target: 5000, finishRound: true, turns: [100, 200] }), [100, 200]);
});

test('Macke-König hat die meisten Macken, verfallene Punkte sind keine Macke', () => {
  const g = newGame(['A', 'B', 'C'], 5000, 'round', 1);
  assert.deepEqual(mackeKings(play(g, 4000, 0, 100, 300, 0, 0)), { count: 2, players: [2] });
  assert.deepEqual(mackeKings(play(g, 0, 0, 100)), { count: 1, players: [1, 2] });
  assert.deepEqual(mackeKings(play(g, 50, 50, 50)), { count: 0, players: [] });
});

test('Modus alle: Fertige setzen aus, es endet erst, wenn alle im Ziel sind', () => {
  let g = play(newGame(['A', 'B', 'C'], 5000, 'all'), 3000, 5000, 100);
  assert.equal(isOver(g), false);
  assert.equal(currentPlayer(g), 0);
  g = play(g, 2000); // A im Ziel, B ist schon fertig, also C
  assert.equal(currentPlayer(g), 2);
  g = play(g, 0);
  assert.equal(currentPlayer(g), 2);
  assert.equal(currentRound(g), 3);
  g = play(g, 5400);
  assert.equal(isOver(g), true);
  assert.deepEqual(totals(g), [5000, 5000, 5500]);
  assert.deepEqual(winners(g), [1]);
  assert.deepEqual(ranking(g).map((r) => [r.place, r.player, r.round]), [[1, 1, 1], [2, 0, 2], [3, 2, 3]]);
  assert.equal(nextFirst(g), 2);
  assert.deepEqual(mackeKings(g), { count: 1, players: [2] });
  assert.equal(currentPlayer(undo(g)), 2);
});

test('Modus alle: Schlussregel gilt auch hier, auch wenn der Startspieler fertig ist', () => {
  let g = play(newGame(['A', 'B'], 5000, 'all', 1), 5000, 4200, 300);
  assert.deepEqual(totals(g), [4200, 5000]);
  g = play(g, 800);
  assert.equal(isOver(g), true);
  assert.equal(currentRound(play(newGame(['A', 'B'], 5000, 'all', 1), 5000, 100, 100)), 3);
});

test('ältere Spielstände behalten ihren Modus', () => {
  const old = { players: ['A', 'B'], target: 5000, turns: [5000] };
  assert.equal(isOver({ ...old, finishRound: false }), true);
  assert.equal(isOver({ ...old, finishRound: true }), false);
});
