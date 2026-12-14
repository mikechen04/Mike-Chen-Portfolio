import { initGame } from './game.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);

/* ── Copy buttons ── */
let toastTimer;
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  let msg = b.dataset.copy + ' copied';
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { msg = "Couldn't copy. Select the text instead."; }
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
});

initGame({ reduced });

/* ── The drive: scroll position gives two neighbouring stops and how far between them we are ── */
const stops = [...document.querySelectorAll('[data-stop]')];
let mids = [];
function measure() {
  mids = stops.map(s => { const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
  mids[0] = innerHeight / 2;
  mids[mids.length - 1] = document.documentElement.scrollHeight - innerHeight / 2;
}
function progress() {
  const y = scrollY + innerHeight / 2;
  let i = 0; while (i < mids.length - 2 && y > mids[i + 1]) i++;
  return i + Math.min(1, Math.max(0, (y - mids[i]) / (mids[i + 1] - mids[i])));
}
// Linger at each stop, drive in between
const hold = k => { k = Math.min(1, Math.max(0, (k - .14) / .72)); return k * k * (3 - 2 * k); };

const bare = e => !e.target.closest('a,button,label,.sign,.play');

async function boot() {
  let world;
  try {
    const font = Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
    const [{ createWorld }] = await Promise.all([import('./world.js'), font]);
    world = createWorld($('#world'), { reduced });
  } catch (e) { console.warn('3D scene unavailable, showing the plain page.', e); return; }

  /* ── Trip line ── */
  const trip = $('#trip'), dot = document.createElement('i');
  stops.forEach((s, i) => {
    s.id ||= s.dataset.stop;
    const a = document.createElement('a'), n = document.createElement('span');
    a.href = '#' + s.id; n.textContent = s.dataset.name; a.append(n);
    a.style.left = i / (stops.length - 1) * 100 + '%'; trip.append(a);
  });
  trip.append(dot);

  const refit = () => { measure(); world.resize(); };
  const pageSize = new ResizeObserver(refit); pageSize.observe(document.body);
  addEventListener('resize', refit); measure();

  await world.warm();

  let at = progress(), last = performance.now(), drawn = 0, busy = 0, moved = null, sum = 0, count = 0, skip = 20, told = false;
  const frame = now => {
    requestAnimationFrame(frame);
    const raw = now - last; last = now;
    // Every 40 frames, lower the resolution if this machine can't keep up
    if (raw > 0 && raw < 1000 && !(skip && skip--)) {
      sum += raw;
      if (++count === 40 || sum > 2500) {
        const mean = sum / count; sum = count = 0;
        if (mean > 21 && !world.slower(mean > 45 ? .6 : .8) && mean > 45 && !told) { told = true; $('#slow').hidden = false; }
        skip = 5;
      }
    }
    const want = progress();
    if (Math.abs(want - at) > .0005 || moved) busy = now;
    // Full speed while driving (up to about 150 fps), 30 fps while parked
    const gap = now - drawn; if (gap < (now - busy < 900 ? 6.4 : 30)) return;
    drawn = now; const dt = Math.min(.05, gap / 1000);
    // Reduced motion: cut between stops instead of travelling
    at = reduced ? Math.round(want) : at + (want - at) * (1 - Math.exp(-dt * 8));
    const i = Math.min(stops.length - 2, Math.floor(at));
    world.render(stops[i].dataset.stop, stops[i + 1].dataset.stop, hold(at - i), reduced ? 3 : now / 1000, dt);
    dot.style.transform = `translateX(${at / (stops.length - 1) * trip.clientWidth}px)`;
    document.documentElement.classList.toggle('driving', at > .12);
    if (moved) { document.body.classList.toggle('pick', bare(moved) && !!world.pick(moved.clientX, moved.clientY)); moved = null; }
  };
  requestAnimationFrame(frame); document.documentElement.classList.add('ready');
  $('#slow button').addEventListener('click', () => { $('#slow').hidden = true; });

  /* ── Pointer: lean the camera, open billboards, honk ── */
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!reduced) { world.mouse.x = e.clientX / innerWidth * 2 - 1; world.mouse.y = e.clientY / innerHeight * 2 - 1; }
    moved = e;
  });
  addEventListener('click', e => {
    if (!bare(e) || String(getSelection())) return;
    const hit = world.pick(e.clientX, e.clientY);
    if (hit?.car) world.honk(); else if (hit) $(`[data-stop="${hit.stop}"] .btn`).click();
  });
}
boot();
