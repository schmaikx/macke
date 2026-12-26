import { newGame, addTurn, totals, currentPlayer, currentRound, isOver, winners, undo } from './logic.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('de-DE');
const KEY = 'macke';

const state = {
  names: [], target: 10000, finishRound: true, game: null, pending: 0,
  ...load(),
};

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function update(changes = {}) {
  Object.assign(state, changes);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* Speicher gesperrt: läuft ohne Sichern weiter */ }
  $('setup').hidden = !!state.game;
  $('game').hidden = !state.game;
  if (state.game) renderGame(); else renderSetup();
}

function iconButton(symbol, label, onClick) {
  const b = el('button', symbol);
  b.setAttribute('aria-label', label);
  b.onclick = onClick;
  return b;
}

function renderSetup() {
  $('names').replaceChildren(...state.names.map((name, i) => {
    const li = el('li');
    li.append(el('span', name));
    if (i > 0) li.append(iconButton('↑', `${name} nach oben`, () => {
      const names = [...state.names];
      [names[i - 1], names[i]] = [names[i], names[i - 1]];
      update({ names });
    }));
    li.append(iconButton('✕', `${name} entfernen`, () => update({ names: state.names.filter((_, j) => j !== i) })));
    return li;
  }));
  $('target').value = state.target;
  $('finish').checked = state.finishRound;
  $('start').disabled = state.names.length < 2;
  $('start').textContent = state.names.length < 2 ? 'Mindestens 2 Spieler eintragen' : 'Spiel starten';
}

function renderGame() {
  const { game, pending } = state;
  const sums = totals(game);
  const now = currentPlayer(game);
  const over = isOver(game);
  const n = game.players.length;

  $('round').textContent = over ? 'Ende' : `Runde ${currentRound(game)}`;
  $('undo').disabled = game.turns.length === 0;

  $('scores').replaceChildren(...game.players.map((player, i) => {
    const li = el('li', undefined, !over && i === now ? 'now' : '');
    if (!over && i === now) li.setAttribute('aria-current', 'true');
    const name = el('span', player, 'name');
    name.append(el('small', sums[i] >= game.target ? 'Ziel erreicht' : `noch ${fmt(game.target - sums[i])}`));
    li.append(name, el('b', fmt(sums[i])));
    return li;
  }));

  const head = el('tr');
  head.append(el('th', 'Runde'), ...game.players.map((p) => el('th', p)));
  const rows = [];
  for (let start = 0; start < game.turns.length; start += n) {
    const tr = el('tr');
    tr.append(el('td', start / n + 1), ...game.turns.slice(start, start + n)
      .map((p) => (p ? el('td', fmt(p)) : el('td', 'Macke', 'zero'))));
    rows.push(tr);
  }
  $('history').replaceChildren(head, ...rows);

  $('entry').hidden = over;
  $('result').hidden = !over;
  if (over) {
    const w = winners(game).map((i) => game.players[i]);
    $('winner').textContent = w.length > 1 ? `Gleichstand: ${w.join(' und ')}` : `${w[0]} gewinnt!`;
  } else {
    $('who').textContent = `${game.players[now]} würfelt`;
    $('sum').textContent = fmt(pending);
    $('save').disabled = pending === 0;
    $('clear').hidden = pending === 0;
    document.querySelector('#scores .now').scrollIntoView({ block: 'nearest' });
  }
}

const finishTurn = (points) => update({ game: addTurn(state.game, points), pending: 0 });

$('chips').append(...[50, 100, 200, 300, 400, 500, 600, 1000].map((points) => {
  const b = el('button', `+${fmt(points)}`);
  b.onclick = () => update({ pending: state.pending + points });
  return b;
}));

$('add').onsubmit = (e) => {
  e.preventDefault();
  const name = $('name').value.trim();
  if (!name) return;
  $('name').value = '';
  update({ names: [...state.names, name] });
};
$('target').onchange = (e) => update({ target: Number(e.target.value) });
$('finish').onchange = (e) => update({ finishRound: e.target.checked });

const start = () => update({ game: newGame(state.names, state.target, state.finishRound), pending: 0 });
$('start').onclick = start;
$('again').onclick = start;

$('clear').onclick = () => update({ pending: 0 });
$('save').onclick = () => finishTurn(state.pending);
$('macke').onclick = () => finishTurn(0);
$('undo').onclick = () => update({ game: undo(state.game), pending: 0 });
$('new').onclick = () => {
  const running = state.game.turns.length > 0 && !isOver(state.game);
  if (!running || confirm('Laufendes Spiel beenden? Die Punkte gehen verloren.')) update({ game: null, pending: 0 });
};

update();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
