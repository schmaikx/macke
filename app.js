import { newGame, addTurn, evaluate, zone, counts, currentPlayer, currentRound, isOver, winners, undo } from './logic.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('de-DE');
const KEY = 'macke';

const state = {
  names: [], target: 10000, finishRound: true, theme: 'auto', game: null, pending: 0,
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
  $('theme').value = state.theme;
  $('new').hidden = !state.game;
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
  const { sums, counted } = evaluate(game);
  const now = currentPlayer(game);
  const over = isOver(game);
  const n = game.players.length;

  $('round').textContent = over ? 'Ende' : `Runde ${currentRound(game)}`;
  $('undo').disabled = game.turns.length === 0;

  $('scores').replaceChildren(...game.players.map((player, i) => {
    const z = zone(sums[i], game.target);
    const missing = fmt(game.target - sums[i]);
    const li = el('li');
    li.classList.toggle('now', !over && i === now);
    li.classList.toggle('hot', z === 'warn' || z === 'final');
    if (!over && i === now) li.setAttribute('aria-current', 'true');
    const name = el('span', player, 'name');
    name.append(el('small', {
      done: 'Ziel erreicht', final: `braucht ${missing} in einem Zug`, warn: `Achtung, noch ${missing}`,
    }[z] ?? `noch ${missing}`));
    li.append(name, el('b', fmt(sums[i])));
    return li;
  }));

  const head = el('tr');
  head.append(el('th', 'Runde'), ...game.players.map((p) => el('th', p)));
  const rows = [];
  for (let start = 0; start < game.turns.length; start += n) {
    const tr = el('tr');
    tr.append(el('td', start / n + 1), ...game.turns.slice(start, start + n)
      .map((p, i) => (p ? el('td', fmt(p), counted[start + i] ? '' : 'void') : el('td', 'Macke', 'zero'))));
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
    showPending();
    $('hint').textContent = hint(sums[now], pending, game.target);
    $('save').disabled = pending === 0 || pending % 50 !== 0;
    $('clear').hidden = pending === 0;
    if (document.activeElement !== $('sum')) document.querySelector('#scores .now').scrollIntoView({ block: 'nearest' });
  }
}

// Beim Tippen steht die reine Zahl im Feld, sonst mit Tausenderpunkt.
function showPending() {
  const typing = document.activeElement === $('sum');
  const text = state.pending === 0 ? '' : typing ? String(state.pending) : fmt(state.pending);
  if ($('sum').value !== text) $('sum').value = text;
}

function hint(sum, points, target) {
  if (points % 50 !== 0) return 'Nur Vielfache von 50 sind möglich.';
  const z = zone(sum, target);
  if (z === 'final' && !counts(sum, points, target)) {
    return `Mindestens ${fmt(target - sum)} in diesem Zug, sonst zählen die Punkte nicht.`;
  }
  if (z !== 'final' && zone(sum + points, target) === 'final') {
    return `Damit über ${fmt(target - 1000)}: Danach müssen ${fmt(target - sum - points)} in einem Zug fallen.`;
  }
  return '';
}

function finishTurn(points) {
  $('sum').blur();
  update({ game: addTurn(state.game, points), pending: 0 });
}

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

const menu = $('menu');
document.querySelectorAll('.more').forEach((b) => { b.onclick = () => menu.showModal(); });
$('close').onclick = () => menu.close();
menu.onclick = (e) => { if (e.target === menu && !inside(menu, e)) menu.close(); };
$('theme').onchange = (e) => { update({ theme: e.target.value }); window.setTheme(e.target.value); };

// Ein Tipp auf den abgedunkelten Hintergrund trifft auch das Menü selbst, liegt aber außerhalb seiner Fläche.
function inside(node, { clientX: x, clientY: y }) {
  const r = node.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

const start = () => update({ game: newGame(state.names, state.target, state.finishRound), pending: 0 });
$('start').onclick = start;
$('again').onclick = start;

$('sum').oninput = (e) => update({ pending: Number(e.target.value.replace(/\D/g, '')) });
$('sum').onfocus = $('sum').onblur = showPending;
$('sum').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
$('clear').onclick = () => update({ pending: 0 });
$('save').onclick = () => finishTurn(state.pending);
$('macke').onclick = () => finishTurn(0);
$('undo').onclick = () => update({ game: undo(state.game), pending: 0 });
$('new').onclick = () => {
  menu.close();
  const running = state.game.turns.length > 0 && !isOver(state.game);
  if (!running || confirm('Laufendes Spiel beenden? Die Punkte gehen verloren.')) update({ game: null, pending: 0 });
};

update();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
