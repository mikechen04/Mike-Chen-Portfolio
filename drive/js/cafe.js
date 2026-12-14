// Artwork for the café, drawn on 2D canvases and used as textures.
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

export const cafeSign = (g, w, h) => {
  g.fillStyle = '#fff1df'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#25213f'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  // cup
  g.fillStyle = '#c93d25'; g.beginPath(); g.moveTo(62, 88); g.lineTo(178, 88); g.quadraticCurveTo(172, 182, 120, 182); g.quadraticCurveTo(68, 182, 62, 88); g.fill();
  ring(g, 182, 122, 24, 12, '#c93d25');
  g.strokeStyle = '#25213f'; g.lineWidth = 7; g.lineCap = 'round';
  for (const x of [96, 122, 148]) { g.beginPath(); g.moveTo(x, 74); g.bezierCurveTo(x - 12, 62, x + 12, 52, x, 40); g.stroke(); }
  g.fillStyle = '#25213f'; g.textAlign = 'left'; g.textBaseline = 'middle'; font(g, 164);
  g.fillText("Mike's Cafe", 232, h / 2 + 10, w - 270);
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
