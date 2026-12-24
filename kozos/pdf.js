// Oldalanként egy JPEG képből (vászonból) álló, A4 fekvő PDF
export async function pdf(lapok) {
  const e = new TextEncoder(), ki = [], hol = []; let n = 0; const ir = x => { const b = typeof x === 'string' ? e.encode(x) : x; ki.push(b); n += b.length; }, obj = (i, s) => { hol[i] = n; ir(`${i} 0 obj\n${s}\nendobj\n`); }, N = lapok.length;
  ir('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${lapok.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (let i = 0; i < N; i++) {
    const c = lapok[i], b = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .88))).arrayBuffer()), o = 3 + i * 3, s = 'q 842 0 0 595.5 0 0 cm /K Do Q'; const w = c.width, h = c.height; c.width = c.height = 0;
    obj(o, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 595.5]/Resources<</XObject<</K ${o + 1} 0 R>>>>/Contents ${o + 2} 0 R>>`); hol[o + 1] = n; ir(`${o + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`); ir(b); ir('\nendstream\nendobj\n'); obj(o + 2, `<</Length ${s.length}>>stream\n${s}\nendstream`);
  }
  const x = n, db = 3 + N * 3; ir(`xref\n0 ${db}\n0000000000 65535 f \n${Array.from({ length: db - 1 }, (_, i) => String(hol[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${db}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(ki, { type: 'application/pdf' });
}
