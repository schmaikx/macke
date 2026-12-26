import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, addTurn, totals, currentPlayer, currentRound, isOver, winners, undo, zone, evaluate, ranking, nextFirst } from './logic.js';

const play = (game, ...points) => points.reduce(addTurn, game);

test('zählt Punkte pro Spieler und wechselt reihum', () => {
  const g = play(newGame(['A', 'B', 'C']), 300, 0, 500, 150);
  assert.deepEqual(totals(g), [450, 0, 500]);
  assert.equal(currentPlayer(g), 1);
  assert.equal(currentRound(g), 2);
});

test('Runde wird zu Ende gespielt, Nachzügler kann noch gewinnen', () => {
  let g = play(newGame(['A', 'B'], 1000), 1000);
  assert.equal(isOver(g), false);
  g = play(g, 1200);
  assert.deepEqual(winners(g), [1]);
});

test('ohne Rundenende gewinnt, wer das Ziel zuerst erreicht', () => {
  assert.deepEqual(winners(play(newGame(['A', 'B'], 1000, false), 1000)), [0]);
});

test('Gleichstand ergibt mehrere Gewinner', () => {
  assert.deepEqual(winners(play(newGame(['A', 'B'], 1000), 1000, 1000)), [0, 1]);
});

test('nach Spielende zählt nichts mehr, Rückgängig öffnet das Spiel wieder', () => {
  const g = play(newGame(['A', 'B'], 1000), 1000, 0);
  assert.equal(addTurn(g, 500), g);
  assert.equal(isOver(undo(g)), false);
  assert.deepEqual(undo(newGame(['A', 'B'])).turns, []);
});

test('Bereiche vor dem Ziel', () => {
  assert.deepEqual([7950, 8000, 9000, 9050, 9950, 10000].map((s) => zone(s, 10000)),
    ['', 'warn', 'warn', 'final', 'final', 'done']);
});

test('über 9.000 zählt nur ein Zug, der das Ziel erreicht', () => {
  let g = play(newGame(['A', 'B']), 9000, 0, 300, 0, 650, 0);
  assert.deepEqual(totals(g), [9300, 0]);
  assert.equal(evaluate(g).counted[4], false);
  g = play(g, 700, 0);
  assert.deepEqual(totals(g), [10000, 0]);
  assert.deepEqual(winners(g), [0]);
  assert.deepEqual(totals(play(newGame(['A', 'B']), 9300, 0, 1200)), [10500, 0]);
});

test('Rangliste sortiert nach Punkten, Gleichstand teilt den Platz', () => {
  const g = play(newGame(['A', 'B', 'C', 'D'], 1000), 300, 500, 1000, 500);
  assert.deepEqual(ranking(g).map((r) => [r.place, r.player]), [[1, 2], [2, 1], [2, 3], [4, 0]]);
});

test('der Letzte beginnt das nächste Spiel, die Sitzordnung bleibt', () => {
  const g = play(newGame(['A', 'B', 'C'], 1000), 1000, 500, 200);
  assert.equal(nextFirst(g), 2);
  let next = newGame(g.players, 1000, true, nextFirst(g));
  assert.equal(currentPlayer(next), 2);
  next = play(next, 300, 1000);
  assert.deepEqual(totals(next), [1000, 0, 300]);
  assert.equal(isOver(next), false);
  next = play(next, 50);
  assert.equal(isOver(next), true);
  assert.equal(nextFirst(next), 1);
});

test('teilen sich zwei den letzten Platz, beginnt wer früher dran war', () => {
  assert.equal(nextFirst(play(newGame(['A', 'B', 'C'], 1000, true, 2), 0, 1000, 0)), 2);
});

test('ältere Spielstände ohne Startspieler bleiben lesbar', () => {
  assert.deepEqual(totals({ players: ['A', 'B'], target: 1000, finishRound: true, turns: [100, 200] }), [100, 200]);
});
