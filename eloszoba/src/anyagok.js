// Eljárással rajzolt felületek: tölgy, világos ajtófurnér, márványmintás burkolat
import * as THREE from 'three';
let mag = 11; export const vel = () => (mag = (mag * 16807) % 2147483647) / 2147483647;
function kep(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// Semleges, világos erezet, a színt az anyag adja. 0,6 × 1,2 m, a rost függőleges.
export const faKep = kep(1024, 2048, (g, W, H) => {
  let x = 0;
  while (x < W) {
    const w = 70 + vel() * 110, l = 86 + vel() * 11, f = vel() * 6, am = 2 + vel() * 6;
    g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); g.fillStyle = `hsl(34 9% ${l + 1}%)`; g.fillRect(x, 0, w, H);
    for (let i = 0; i < w * .7; i++) {
      const u = x + vel() * w; g.strokeStyle = `hsla(28 20% ${40 + vel() * 20}% / ${.05 + vel() * .22})`; g.lineWidth = .5 + vel() * 1.6; g.beginPath();
      for (let t = 0; t <= 40; t++) { const y = H * t / 40, q = u + Math.sin(t / 40 * Math.PI * 4 + f) * am; t ? g.lineTo(q, y) : g.moveTo(q, y); } g.stroke();
    }
    if (w > 110) { const cx = x + w / 2; for (let y = -200, n = 0; y < H; y += 26 + vel() * 30, n++) { const s = 10 + (n % 9) * 4, h = 70 + vel() * 60; g.strokeStyle = `hsla(28 22% 42% / ${.12 + vel() * .16})`; g.lineWidth = 1 + vel(); g.beginPath(); g.moveTo(cx - s, y + h); g.quadraticCurveTo(cx, y - h * .4, cx + s, y + h); g.stroke(); } }
    g.restore(); x += w;
  }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `hsla(26 24% 30% / ${.08 + vel() * .2})`; g.fillRect(vel() * W, vel() * H, 1, 5 + vel() * 22); }
});
// 2,4 × 2,4 m: nyolc darab 1200 × 600 mm-es fényes lap, ritka szürke és okkeres erekkel, a fotók szerint
export const padloKep = kep(2048, 2048, (g, W, H) => {
  const w = W / 2, h = H / 4;
  for (let i = 0; i < 8; i++) {
    const x0 = (i % 2) * w, y0 = (i >> 1) * h; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = `hsl(220 6% ${92 + vel() * 2}%)`; g.fillRect(x0, y0, w, h);
    for (let k = 0; k < 5; k++) { const x = x0 + vel() * w, y = y0 + vel() * h, r = 120 + vel() * 240, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(205,208,214,${.1 + vel() * .14})`); q.addColorStop(1, 'rgba(205,208,214,0)'); g.fillStyle = q; g.fillRect(x0, y0, w, h); }
    const er = (x, y, ir, n, v, ag) => {
      let e = ir; for (let s = 0; s < n; s++) {
        e += (vel() - .5) * .9; e = ir + (e - ir) * .82; const l = 12 + vel() * 24, nx = x + Math.cos(e) * l, ny = y + Math.sin(e) * l, vv = v * (.5 + vel());
        g.strokeStyle = 'rgba(130,128,124,.2)'; g.lineWidth = vv * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        g.strokeStyle = vel() > .55 ? 'rgba(98,84,56,.85)' : 'rgba(80,80,78,.8)'; g.lineWidth = vv; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        x = nx; y = ny; if (ag && vel() > .92) er(x, y, ir + (vel() > .5 ? .9 : -.9), 6 + vel() * 8, v * .55, false);
      }
    };
    er(x0 - 10, y0 + h * (.2 + vel() * .6), (vel() - .5) * .7, 60, 3.4, true); if (vel() > .35) er(x0 + w * (.3 + vel() * .5), y0 - 8, 1.2 + vel() * .8, 28, 2.6, true);
    g.restore(); g.fillStyle = 'rgba(150,150,150,.75)'; g.fillRect(x0, y0, w, 1.6); g.fillRect(x0, y0, 1.6, h);
  }
});
