// A small osu!-style rhythm game: hit the stars in time to draw constellations.
// Shapes are simplified outlines, in 0..1 coordinates, listed in the order you hit them.
const SHAPES = [
  ['Cassiopeia', [[.16, .34], [.32, .66], [.5, .42], [.67, .72], [.84, .36]]],
  ['The Big Dipper', [[.12, .3], [.27, .27], [.4, .38], [.53, .47], [.57, .72], [.8, .74], [.84, .46]]],
  ['Orion', [[.36, .2], [.64, .24], [.56, .5], [.5, .52], [.44, .54], [.34, .82], [.66, .8]]],
];
const BEAT = .6, AHEAD = 1.05, LATE = .2;
const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880];

export function initGame({ reduced, onPlay }) {
  const $ = id => document.getElementById(id);
  const box = $('play'), cv = $('game'), g = cv.getContext('2d');
  let W = 0, H = 0, stars = [], t0 = 0, on = false, score = 0, combo = 0, best = 0, beat = 0, pops = [], mouse = [0, 0], ac;

  const R = () => Math.max(24, Math.min(W, H) * .085);
  const now = () => performance.now() / 1000 - t0;
  const at = s => [s.x * W, s.y * H];
  const fit = () => {
    const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); draw();
  };

  function tone(freq, len, type = 'triangle', vol = .12, slide) {
    if (!ac || !$('sound').checked) return;
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  }

  function start() {
    try { ac ??= new AudioContext(); ac.resume(); } catch { /* plays fine silent */ }
    stars = []; let b = 4;
    SHAPES.forEach(([, pts], shape) => {
      pts.forEach(([x, y], i) => { stars.push({ x, y, t: b * BEAT, i, shape, got: null }); b += i % 4 === 3 ? 2 : 1; });
      b += 3;
    });
    score = combo = best = beat = 0; pops = []; on = true; t0 = performance.now() / 1000;
    box.classList.add('playing'); onPlay(true); hud(); requestAnimationFrame(loop);
  }
  function hud() { $('score').textContent = 'Score ' + score.toLocaleString('en-US'); $('combo').textContent = 'Combo ' + combo; }
  function judge(s, pts) {
    s.got = pts; const [x, y] = at(s);
    if (pts) {
      combo++; best = Math.max(best, combo); score += pts * combo;
      const f = NOTES[(s.i + s.shape) % 7]; tone(f, .5); tone(f * 2, .25, 'sine', .05);
    } else combo = 0;
    pops.push({ x, y, t: now(), txt: pts || 'Miss' }); hud();
  }
  function hit(x, y) {
    if (!on) return;
    const t = now(), s = stars.find(s => s.got === null);
    if (!s || s.t - t > .45) return;
    const [sx, sy] = at(s), e = Math.abs(s.t - t);
    if (Math.hypot(x - sx, y - sy) <= R() * 1.35) judge(s, e < .07 ? 300 : e < .13 ? 100 : e < .25 ? 50 : 0);
  }
  function finish() {
    on = false; box.classList.remove('playing'); onPlay(false);
    const n = stars.filter(s => s.got).length, acc = Math.round(stars.reduce((a, s) => a + s.got, 0) / (stars.length * 3));
    $('result').textContent = `${n} of ${stars.length} stars, ${acc}% accuracy, best combo ${best}`;
    $('start').textContent = 'Play again'; draw();
  }

  function spark(x, y, r) {
    g.fillStyle = '#fffbe6'; g.beginPath();
    for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .36 : r, a = i * Math.PI / 4; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
    g.fill();
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    if (!on) return;
    const t = now(), r = R(), next = stars.find(s => s.got === null);
    // keep a finished constellation up until the next one starts
    let shape = next ? next.shape : SHAPES.length - 1;
    if (next && next.i === 0 && shape > 0 && next.t - t > AHEAD) shape--;
    const set = stars.filter(s => s.shape === shape);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'round';
    g.strokeStyle = '#fff3d6'; g.lineWidth = 2.5;
    for (let i = 1; i < set.length; i++) if (set[i].got && set[i - 1].got) { g.beginPath(); g.moveTo(...at(set[i - 1])); g.lineTo(...at(set[i])); g.stroke(); }
    g.fillStyle = '#fff3d6'; g.font = '600 22px "Barlow Condensed",sans-serif'; g.fillText(SHAPES[shape][0], W / 2, H - 22);
    for (const s of set) if (s.got !== null) { g.globalAlpha = s.got ? 1 : .3; spark(...at(s), s.got ? 13 : 7); g.globalAlpha = 1; }
    for (const s of [...stars].reverse()) {
      const left = s.t - t; if (s.got !== null || left > AHEAD) continue;
      const [x, y] = at(s);
      g.globalAlpha = Math.min(1, (AHEAD - left) / .3);
      g.fillStyle = '#d4492f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${r}px "Barlow Condensed",sans-serif`; g.fillText(s.i + 1, x, y + 2);
      g.lineWidth = 3; g.strokeStyle = '#ffd866'; g.beginPath(); g.arc(x, y, r * (1 + Math.max(0, left) * 2.2), 0, 7); g.stroke();
      g.globalAlpha = 1;
    }
    pops = pops.filter(p => t - p.t < .7);
    for (const p of pops) {
      const k = (t - p.t) / .7; g.globalAlpha = 1 - k; g.fillStyle = p.txt === 'Miss' ? '#ff9d8a' : '#ffd866';
      g.font = '700 24px "Barlow Condensed",sans-serif'; g.fillText(p.txt, p.x, p.y - r - (reduced ? 10 : 10 + k * 22)); g.globalAlpha = 1;
    }
  }
  function loop() {
    if (!on) return;
    const t = now();
    if (t > beat * BEAT) {
      if (beat % 2 === 0) tone(120, .18, 'sine', .22, 45); else tone(5200, .03, 'square', .012);
      if (beat % 8 === 0) for (const f of [196, 246.94, 293.66]) tone(f * (beat % 16 ? .89 : 1), 4.4, 'sine', .035);
      beat = Math.floor(t / BEAT) + 1;
    }
    for (const s of stars) if (s.got === null && t - s.t > LATE) judge(s, 0);
    draw();
    if (t > stars.at(-1).t + 1.8) return finish();
    requestAnimationFrame(loop);
  }

  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => hit(...pt(e)));
  cv.addEventListener('pointermove', e => { mouse = pt(e); });
  addEventListener('keydown', e => { if (on && !e.repeat && /^[zx]$/i.test(e.key)) hit(...mouse); });
  $('start').addEventListener('click', start);
  const gameSize = new ResizeObserver(fit); gameSize.observe(cv);
}
