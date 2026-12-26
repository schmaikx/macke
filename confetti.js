// Konfettiregen über der ganzen Seite, blockiert keine Eingaben und räumt sich selbst weg.
const COLORS = ['#3d9bff', '#ff62a5', '#34d35f', '#ffd91f', '#ae7dff', '#17d4c6', '#b4e330', '#ee74f5'];
const DURATION = 4000;

export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  const scale = Math.min(devicePixelRatio, 2);
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = w * scale;
  canvas.height = h * scale;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const rnd = (min, max) => min + Math.random() * (max - min);

  // Je eine Hälfte schießt aus den unteren Ecken nach oben zur Mitte und fällt dann herunter.
  const pieces = Array.from({ length: 160 }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? 0 : w, y: h * 0.75, vx: rnd(0.1, 1) * w * (left ? 1 : -1), vy: -rnd(0.7, 1.7) * h,
      size: rnd(7, 13), color: COLORS[i % COLORS.length], angle: rnd(0, 6.3), spin: rnd(-9, 9), flip: rnd(4, 11),
    };
  });

  let begin;
  let last;
  requestAnimationFrame(function frame(time) {
    begin ??= time;
    const age = time - begin;
    const dt = Math.min((time - (last ?? time)) / 1000, 0.05);
    last = time;
    if (age > DURATION) { canvas.remove(); return; }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.min(1, (DURATION - age) / 600);
    pieces.forEach((p) => {
      p.vx *= 1 - 1.6 * dt;
      p.vy = Math.min(p.vy + 1.9 * h * dt, 0.45 * h);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      ctx.setTransform(scale, 0, 0, scale, p.x * scale, p.y * scale);
      ctx.rotate(p.angle);
      ctx.scale(1, Math.cos((age / 1000) * p.flip));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    });
    requestAnimationFrame(frame);
  });
}
