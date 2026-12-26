import { newGame, addTurn, evaluate, zone, counts, modeOf, seats, isOver, winners, ranking, nextFirst, mackeKings, undo } from './logic.js';
import { confetti } from './confetti.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('de-DE');
const list = new Intl.ListFormat('de');
const KEY = 'macke';
const COLORS = 8; // Anzahl der Spielerfarben in style.css
const still = matchMedia('(prefers-reduced-motion: reduce)');

const MODES = {
  first: 'Wer das Ziel zuerst erreicht, gewinnt sofort.',
  round: 'Die Runde wird fertig gespielt, dann gewinnen die meisten Punkte.',
  all: 'Alle spielen, bis sie das Ziel erreicht haben. Wer zuerst da ist, gewinnt.',
};

const state = {
  names: [], target: 10000, theme: 'auto', game: null, pending: 0,
  ...load(),
};
state.mode = modeOf(state);
delete state.finishRound; // Name der Einstellung in älteren Versionen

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
  render();
}

// Wie update, aber Spieler gleiten an ihren neuen Platz (falls der Browser das kann).
function updateMoving(changes) {
  if (!document.startViewTransition || still.matches) { update(changes); return; }
  Object.assign(state, changes);
  // Ein abgebrochener Übergang (z. B. Gerät gedreht) ist harmlos: Der neue Stand wird trotzdem gezeigt.
  document.startViewTransition(() => update()).ready.catch(() => {});
}

function render() {
  document.querySelectorAll('[name="theme"]').forEach((r) => { r.checked = r.value === state.theme; });
  $('new').hidden = !state.game;
  $('setup').hidden = !!state.game;
  $('game').hidden = !state.game;
  if (state.game) renderGame(); else { shown = null; renderSetup(); }
}

// Kreis mit Initialen, außen der Fortschritt bis zum Ziel (0 bis 1).
function avatar(name, progress) {
  const svg = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  };
  const root = svg('svg', { class: 'avatar', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
  const circle = (r, cls, more) => svg('circle', { cx: 50, cy: 50, r, class: cls, ...more });
  const text = svg('text', { x: 50, y: 62 });
  text.textContent = name.split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
  if (progress !== undefined) root.append(circle(46, 'track'));
  if (progress > 0) root.append(circle(46, 'ring', { pathLength: 100, 'stroke-dasharray': dash(progress) }));
  root.append(circle(progress === undefined ? 46 : 38, 'disc'), text);
  return root;
}

const dash = (progress) => `${Math.min(progress, 1) * 100} 200`;

function iconButton(symbol, label, onClick) {
  const b = el('button', symbol);
  b.setAttribute('aria-label', label);
  b.onclick = onClick;
  return b;
}

function renderSetup() {
  $('names').replaceChildren(...state.names.map((name, i) => {
    const li = el('li');
    li.dataset.c = i % COLORS;
    li.append(avatar(name), el('span', name, 'name'));
    if (i > 0) li.append(iconButton('↑', `${name} nach oben`, () => {
      const names = [...state.names];
      [names[i - 1], names[i]] = [names[i], names[i - 1]];
      update({ names });
    }));
    li.append(iconButton('✕', `${name} entfernen`, () => update({ names: state.names.filter((_, j) => j !== i) })));
    return li;
  }));
  document.querySelectorAll('[name="target"]').forEach((r) => { r.checked = Number(r.value) === state.target; });
  document.querySelectorAll('[name="mode"]').forEach((r) => { r.checked = r.value === state.mode; });
  $('modeText').textContent = MODES[state.mode];
  $('start').disabled = state.names.length < 2;
  $('start').textContent = state.names.length < 2 ? 'Mindestens 2 Spieler eintragen' : 'Spiel starten';
}

let shown = null; // zuletzt angezeigtes Spiel und dessen Punktestände

function renderGame() {
  const { game, pending } = state;
  const result = evaluate(game);
  const { sums, next: now, over } = result;

  if (shown?.game !== game) {
    renderBoard(game, result);
    if (shown?.sums.length === sums.length) {
      sums.forEach((sum, i) => { if (sum !== shown.sums[i]) countTo(i, shown.sums[i], sum, game.target); });
    }
    shown = { game, sums };
  }

  $('game').classList.toggle('over', over);
  $('entry').hidden = over;
  $('result').hidden = !over;
  if (!over) {
    showPending();
    $('hint').textContent = hint(sums[now], pending, game.target);
    $('save').disabled = pending === 0 || pending % 50 !== 0;
    $('clear').hidden = pending === 0;
  }
}

// Der aktuelle Spieler steht groß oben, darunter die anderen in der Reihenfolge, in der sie drankommen.
function renderBoard(game, result) {
  const { sums, finished, next: now, over } = result;
  const all = modeOf(game) === 'all';
  const n = game.players.length;
  const arrival = (i) => finished.findIndex(({ player }) => player === i);
  $('round').textContent = over ? 'Rangliste' : `Runde ${result.round}`;
  $('undo').disabled = game.turns.length === 0;
  $('game').dataset.c = (over ? winners(game)[0] : now) % COLORS;

  const fill = (node, i) => {
    const z = over ? 'over' : zone(sums[i], game.target);
    const missing = fmt(game.target - sums[i]);
    const note = {
      over: all ? `im Ziel in Runde ${finished[arrival(i)]?.round}` : behind(sums, i),
      done: all ? `Fertig, Platz ${arrival(i) + 1}` : 'Ziel erreicht',
      final: `braucht ${missing} in einem Zug`, warn: `Achtung, noch ${missing}`,
    }[z] ?? `noch ${missing}`;
    node.dataset.c = i % COLORS;
    node.dataset.player = i;
    node.classList.toggle('warn', z === 'warn');
    node.classList.toggle('final', z === 'final');
    const parts = { avatar: avatar(game.players[i], sums[i] / game.target), name: el('div', game.players[i], 'name'), score: el('div', fmt(sums[i]), 'score'), last: lastEntry(game, result, i) };
    Object.entries(parts).forEach(([key, part]) => part.style.setProperty('view-transition-name', `${key}-${i}`));
    const text = el('div', undefined, 'text');
    if (node.id === 'hero') {
      const line = el('div', undefined, 'line');
      line.append(parts.score, parts.last);
      text.append(parts.name, line, el('div', note, 'note'));
      node.replaceChildren(parts.avatar, text);
    } else {
      text.append(parts.name, el('div', note, 'note'));
      const numbers = el('div', undefined, 'numbers');
      numbers.append(parts.score, parts.last);
      node.replaceChildren(parts.avatar, text, numbers);
    }
    return node;
  };

  const hero = $('hero');
  if (over) {
    const w = winners(game);
    const names = w.map((i) => game.players[i]);
    delete hero.dataset.player;
    hero.dataset.c = w[0] % COLORS;
    hero.className = 'win';
    const cup = el('span', '🏆', 'cup');
    cup.setAttribute('aria-hidden', 'true');
    hero.replaceChildren(cup, el('div', w.length > 1 ? `Gleichstand: ${list.format(names)}` : `${names[0]} gewinnt!`, 'winner'));
    $('scores').replaceChildren(...ranking(game).map(({ player, place }) => {
      const li = fill(el('li'), player);
      li.prepend(el('span', `${place}.`, 'place'));
      return li;
    }));
  } else {
    hero.className = '';
    fill(hero, now);
    const others = game.players.map((_, k) => (now + k) % n).slice(1);
    // Wer fertig ist, rutscht nach unten.
    if (all) others.sort((a, b) => arrival(a) - arrival(b));
    $('scores').replaceChildren(...others.map((i) => fill(el('li'), i)));
  }

  renderKing(game, over);

  // Eine Zeile je Runde, Spalten in Zugreihenfolge. Wer schon im Ziel ist, hat dort ein leeres Feld.
  const order = seats(game);
  const head = el('tr');
  head.append(el('th', 'Runde'), ...order.map((p) => el('th', game.players[p])));
  const rows = [];
  game.turns.forEach((points, i) => {
    const r = result.rounds[i] - 1;
    if (!rows[r]) {
      rows[r] = el('tr');
      rows[r].append(el('td', r + 1), ...order.map(() => el('td')));
    }
    const cell = rows[r].cells[order.indexOf(result.who[i]) + 1];
    cell.textContent = points ? fmt(points) : 'Macke';
    cell.className = points ? (result.counted[i] ? '' : 'void') : 'zero';
  });
  $('history').replaceChildren(head, ...rows);
}

// Letzter eingetragener Zug eines Spielers, zur Kontrolle. Der allerneueste ist hervorgehoben.
function lastEntry(game, { who, counted }, player) {
  const turn = who.lastIndexOf(player);
  const node = el('div', undefined, 'last');
  if (turn < 0) return node;
  const points = game.turns[turn];
  node.textContent = points ? `+${fmt(points)}` : 'Macke';
  node.classList.toggle('zero', points === 0);
  node.classList.toggle('void', !counted[turn]);
  node.classList.toggle('latest', turn === who.length - 1);
  const label = points === 0 ? 'Macke' : `${fmt(points)}${counted[turn] ? '' : ', nicht gezählt'}`;
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', `Letzter Zug: ${label}`);
  return node;
}

function renderKing(game, over) {
  const { count, players } = mackeKings(game);
  $('king').hidden = !over || count === 0;
  if ($('king').hidden) return;
  const crown = el('span', '👑', 'crown');
  crown.setAttribute('aria-hidden', 'true');
  const text = el('div', undefined, 'text');
  const several = players.length > 1;
  text.append(
    el('div', several ? 'Macke-Könige' : 'Macke-König', 'note'),
    el('div', list.format(players.map((i) => game.players[i])), 'name'),
  );
  $('king').replaceChildren(crown, text, el('div', `${several ? 'je ' : ''}${count} ${count === 1 ? 'Macke' : 'Macken'}`, 'count'));
}

function behind(sums, i) {
  const gap = Math.max(...sums) - sums[i];
  return gap === 0 ? 'Gewonnen' : `${fmt(gap)} dahinter`;
}

// Lässt Punktestand und Ring vom alten auf den neuen Wert laufen.
function countTo(i, from, to, target) {
  if (still.matches) return;
  const node = document.querySelector(`#game [data-player="${i}"]`);
  const score = node.querySelector('.score');
  const ring = node.querySelector('.ring');
  const begin = performance.now();
  const step = (time) => {
    const t = Math.min(Math.max((time - begin) / 700, 0), 1);
    const value = from + (to - from) * (1 - (1 - t) ** 3);
    score.textContent = fmt(t < 1 ? Math.round(value / 10) * 10 : to);
    ring?.setAttribute('stroke-dasharray', dash(value / target));
    if (t < 1 && score.isConnected) requestAnimationFrame(step);
  };
  step(begin);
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
    return `Unter ${fmt(target - sum)} zählt dieser Zug nicht.`;
  }
  if (z !== 'final' && zone(sum + points, target) === 'final') {
    return `Ab ${fmt(target - 1000)} gilt: Danach müssen ${fmt(target - sum - points)} in einem Zug fallen.`;
  }
  return '';
}

function finishTurn(points) {
  $('sum').blur();
  const game = addTurn(state.game, points);
  updateMoving({ game, pending: 0 });
  if (isOver(game)) setTimeout(confetti, 350); // erst wenn die Spieler auf ihren Plätzen sind
}

$('chips').append(...[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].map((points) => {
  // 700 bis 900 gibt es nur dort, wo Platz ist (iPad im Querformat).
  const b = el('button', `+${fmt(points)}`, points >= 700 && points <= 900 ? 'extra' : '');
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
$('mode').onchange = (e) => update({ mode: e.target.value });

// Ohne diesen Zuhörer zeigt Safari auf dem iPhone gedrückte Tasten nicht an.
document.addEventListener('touchstart', () => {}, { passive: true });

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

$('start').onclick = () => update({ game: newGame(state.names, state.target, state.mode), pending: 0 });
$('again').onclick = () => {
  const { game } = state;
  update({ game: newGame(game.players, game.target, modeOf(game), nextFirst(game)), pending: 0 });
};

$('sum').oninput = (e) => update({ pending: Number(e.target.value.replace(/\D/g, '')) });
$('sum').onfocus = $('sum').onblur = showPending;
$('sum').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
$('clear').onclick = () => update({ pending: 0 });
$('save').onclick = () => finishTurn(state.pending);
$('macke').onclick = () => finishTurn(0);
$('undo').onclick = () => updateMoving({ game: undo(state.game), pending: 0 });
$('new').onclick = () => {
  menu.close();
  const { game } = state;
  const over = isOver(game);
  const running = game.turns.length > 0 && !over;
  if (!running || confirm('Laufendes Spiel beenden? Die Punkte gehen verloren.')) {
    // Nach einem beendeten Spiel steht der Letzte oben in der Liste und beginnt damit.
    const first = over ? nextFirst(game) : 0;
    update({ names: [...game.players.slice(first), ...game.players.slice(0, first)], game: null, pending: 0 });
  }
};

update();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
