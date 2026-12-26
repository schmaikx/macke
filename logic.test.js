import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, addTurn, totals, currentPlayer, currentRound, isOver, winners, undo, zone, evaluate } from './logic.js';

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
