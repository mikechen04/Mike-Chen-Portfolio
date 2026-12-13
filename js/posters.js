// Artwork for the billboards and café signs, drawn on 2D canvases and used as textures.
import * as THREE from 'three';

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const TAU = Math.PI * 2;
const font = (g, px) => { g.font = `700 ${px}px "Barlow Condensed","Arial Narrow",sans-serif`; };
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const ring = (g, x, y, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const rr = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const title = (g, lines, x, y, px, col) => {
  g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; font(g, px);
  lines.forEach((l, i) => g.fillText(l, x, y + i * px * .95));
};
const heart = (g, x, y, s, fill) => {
  g.fillStyle = fill; g.beginPath(); g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .8, y - s * 1.1, x, y - s * .35);
  g.bezierCurveTo(x + s * .8, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9); g.fill();
};
const face = (g, x, y, r, col) => {
  disc(g, x, y, r, col);
  disc(g, x - r * .32, y - r * .1, r * .1, '#40304f'); disc(g, x + r * .32, y - r * .1, r * .1, '#40304f');
  g.strokeStyle = '#40304f'; g.lineWidth = r * .08; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + r * .05, r * .32, .3, Math.PI - .3); g.stroke();
};

// 1024 × 512. Order here is the order along the road.
export const posters = {
  circle(g, w, h) {
    g.fillStyle = '#f0dcfa'; g.fillRect(0, 0, w, h);
    disc(g, 800, 560, 420, '#e2c6f6');
    ring(g, 760, 250, 196, 10, '#ff5c9d');
    face(g, 655, 290, 108, '#ff9cc4'); face(g, 860, 300, 92, '#b9a2f5'); face(g, 765, 150, 78, '#ffd08a');
    title(g, ['circle!'], 60, 250, 190, '#40304f');
    title(g, ['e-friend finder'], 66, 335, 72, '#e03a80');
  },
  island(g, w, h) {
    g.fillStyle = '#8fdbe6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c93ad'; g.fillRect(0, 370, w, 142);
    g.fillStyle = '#f7dc9a'; g.beginPath(); g.ellipse(745, 392, 240, 62, 0, Math.PI, 0); g.fill();
    g.strokeStyle = '#7d4f35'; g.lineWidth = 22; g.lineCap = 'round';
    g.beginPath(); g.moveTo(760, 345); g.quadraticCurveTo(790, 230, 745, 135); g.stroke();
    for (const a of [-2.9, -2.2, -.9, -.25, .35, 2.8]) {
      g.save(); g.translate(745, 135); g.rotate(a);
      g.fillStyle = '#23845f'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(75, -52, 160, 12); g.quadraticCurveTo(75, -8, 0, 0); g.fill();
      g.restore();
    }
    g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineJoin = 'round'; g.beginPath();
    [[40, 462], [190, 425], [300, 470], [450, 415], [600, 455], [760, 430], [960, 385]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.stroke();
    disc(g, 960, 385, 20, '#ffcf3f');
    title(g, ['Island', 'Exchange', 'Tracker'], 56, 130, 124, '#103f54');
  },
  deranker(g, w, h) {
    g.fillStyle = '#ffcf56'; g.fillRect(0, 0, w, h);
    disc(g, 765, 256, 205, '#e8472f'); ring(g, 765, 256, 178, 20, '#fff'); disc(g, 765, 256, 142, '#b92d1a');
    g.fillStyle = '#fff'; g.textAlign = 'center'; font(g, 200); g.fillText('v2', 762, 322);
    ring(g, 765, 256, 238, 7, '#25213f');
    title(g, ['deranker', 'checker'], 56, 250, 140, '#25213f');
  },
  anime(g, w, h) {
    g.fillStyle = '#372a6b'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'screen';
    disc(g, 690, 195, 140, '#ee4778'); disc(g, 840, 195, 140, '#2f8fe0'); disc(g, 765, 325, 140, '#c99a1c');
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#372a6b'; g.beginPath(); g.moveTo(744, 202); g.lineTo(744, 272); g.lineTo(802, 237); g.fill();
    title(g, ['Shared', 'Anime'], 56, 250, 190, '#fff3ea');
  },
  compat(g, w, h) {
    g.fillStyle = '#ffb3c6'; g.fillRect(0, 0, w, h);
    ring(g, 720, 256, 130, 28, '#fff'); ring(g, 866, 256, 130, 28, '#8f1d4e');
    heart(g, 793, 258, 58, '#e0255f');
    title(g, ['Ultimate', 'Compatibility', 'Test'], 50, 160, 104, '#5c0f33');
  },
  bba(g, w, h) {
    g.fillStyle = '#4353d6'; g.fillRect(0, 0, w, h);
    rr(g, 560, 60, 410, 392, 26, '#f2f3ff');
    disc(g, 625, 128, 36, '#4353d6'); rr(g, 682, 100, 190, 22, 11, '#25213f'); rr(g, 682, 136, 120, 16, 8, '#a5abe0');
    [90, 150, 120, 200, 168].forEach((v, i) => rr(g, 598 + i * 70, 420 - v, 48, v, 8, i === 3 ? '#ff8a4c' : '#8b95ee'));
    title(g, ['BBA', 'Statistics', 'Bot'], 56, 165, 142, '#fff');
  },
  mikebot(g, w, h) {
    g.fillStyle = '#62d2b4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#17384a'; g.lineWidth = 14; g.beginPath(); g.moveTo(765, 130); g.lineTo(765, 70); g.stroke();
    disc(g, 765, 62, 24, '#ff7a59');
    rr(g, 572, 250, 40, 90, 14, '#17384a'); rr(g, 918, 250, 40, 90, 14, '#17384a');
    rr(g, 600, 125, 330, 300, 56, '#f7fffb'); rr(g, 636, 172, 258, 165, 40, '#17384a');
    disc(g, 708, 252, 30, '#ffe27a'); disc(g, 822, 252, 30, '#ffe27a');
    g.strokeStyle = '#17384a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(715, 380); g.lineTo(815, 380); g.stroke();
    title(g, ['Mike', 'Bot'], 60, 245, 205, '#17384a');
  },
  video(g, w, h) {
    g.fillStyle = '#ff7e5f'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(0, 300);
    g.fillStyle = '#25213f'; g.fillRect(0, 0, w, 170);
    for (let i = 0; i < 20; i++) { rr(g, 12 + i * 52, 10, 28, 18, 4, '#ff7e5f'); rr(g, 12 + i * 52, 142, 28, 18, 4, '#ff7e5f'); }
    ['#ffd9a0', '#f6b7a8', '#9fc7d8', '#ffe9b8', '#c3b1e8'].forEach((c, i) => { g.fillStyle = c; g.fillRect(14 + i * 203, 38, 188, 94); disc(g, 75 + i * 203, 78, 20, '#fff8'); });
    g.strokeStyle = '#ffe14d'; g.lineWidth = 16; g.strokeRect(318, -8, 400, 186);
    rr(g, 300, 45, 34, 80, 10, '#ffe14d'); rr(g, 702, 45, 34, 80, 10, '#ffe14d');
    g.restore();
    title(g, ['videotools'], 56, 215, 205, '#fff3ea');
  },
};

export const cafeSign = (g, w, h) => {
  g.fillStyle = '#fff1df'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#25213f'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  // cup
  g.fillStyle = '#c93d25'; g.beginPath(); g.moveTo(62, 88); g.lineTo(178, 88); g.quadraticCurveTo(172, 182, 120, 182); g.quadraticCurveTo(68, 182, 62, 88); g.fill();
  ring(g, 182, 122, 24, 12, '#c93d25');
  g.strokeStyle = '#25213f'; g.lineWidth = 7; g.lineCap = 'round';
  for (const x of [96, 122, 148]) { g.beginPath(); g.moveTo(x, 74); g.bezierCurveTo(x - 12, 62, x + 12, 52, x, 40); g.stroke(); }
  g.fillStyle = '#25213f'; g.textAlign = 'left'; g.textBaseline = 'middle'; font(g, 164);
  g.fillText('AHERIEZ CAFE', 232, h / 2 + 10, w - 270);
};

export const cafeWindow = (g, w, h) => {
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffe3a1'); k.addColorStop(1, '#f59a55');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.fillStyle = '#a65434'; g.fillRect(0, 70, w, 7); g.fillRect(0, 122, w, 7); // shelves
  for (let i = 0; i < 26; i++) {
    const t = 16 + (i * 37) % 22;
    g.fillStyle = ['#8c4030', '#c7653f', '#5a5070', '#fff0cf'][i % 4]; g.fillRect(14 + i * 39, (i % 2 ? 122 : 70) - t, 20, t);
  }
  g.fillStyle = '#6b3535'; g.fillRect(0, 198, w, 60); // counter
  const person = (x, y, s, c) => { disc(g, x, y, 17 * s, c); rr(g, x - 24 * s, y + 18 * s, 48 * s, 90 * s, 18 * s, c); };
  person(230, 132, 1, '#4a2c45'); person(610, 146, 1, '#5b3340'); person(800, 140, 1.05, '#3f2b4a');
  for (const x of [130, 420, 710, 920]) { g.fillStyle = '#4a2c35'; g.fillRect(x - 2, 0, 4, 34); disc(g, x, 44, 17, '#fffbe6'); }
  g.fillStyle = '#4b3a50'; for (const x of [0, 252, 506, 760, w - 10]) g.fillRect(x, 0, 11, h);
};
