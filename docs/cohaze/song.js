/* CoSong: words to notes, and back from the sound alone. Each byte of UTF-8 is two notes, high half first. The last byte is the sum of the others, modulo 256.
   Sixteen notes of a five-note scale, from 220 Hz. No secrets: this file is the key. */
const SONG = (() => {
  const step = .13, lead = .06, scale = [0, 2, 4, 7, 9], hz = n => 220 * 2 ** ((12 * Math.floor(n / 5) + scale[n % 5]) / 12);
  const notes = s => { const b = [...new TextEncoder().encode(s)]; b.push(b.reduce((a, x) => (a + x) % 256, 0)); return b.flatMap(x => [x >> 4, x & 15]); };
  function sing(s, rate) {
    const n = notes(s), d = new Float32Array(Math.ceil((lead + n.length * step + 1.2) * rate));
    n.forEach((k, i) => { const a = Math.round((lead + i * step) * rate), f = hz(k), len = Math.min(d.length - a, Math.round(.5 * rate));
      for (let j = 0; j < len; j++) { const t = j / rate, env = Math.min(1, t / .012) * (t < step * .9 ? 1 - t * 2.2 : .742 * Math.exp(-(t - step * .9) * 26)); d[a + j] += .3 * env * Math.sin(2 * Math.PI * f * t); } });
    for (let j = 0; j < d.length; j++) { const t = j / rate, e = Math.min(1, t / .4, (d.length / rate - t) / .9); d[j] += .05 * Math.max(0, e) * (Math.sin(2 * Math.PI * 55 * t) + .6 * Math.sin(2 * Math.PI * 82.5 * t)); }   // a low hum, for people. It carries nothing
    return d;
  }
  function power(d, a, n, f, rate) { let re = 0, im = 0; for (let j = 0; j < n; j++) { const w = .5 - .5 * Math.cos(2 * Math.PI * j / (n - 1)), p = 2 * Math.PI * f * j / rate; re += d[a + j] * w * Math.cos(p); im += d[a + j] * w * Math.sin(p); } return (re * re + im * im) / (n * n); }
  function hear(d, rate) {
    const n = Math.round(step * .86 * rate), out = [], all = [...Array(16).keys()];
    let peak = 0;
    for (let i = 0; ; i++) { const a = Math.round((lead + i * step + step * .08) * rate); if (a + n > d.length || i > 2000) break;
      const p = all.map(k => power(d, a, n, hz(k), rate)), m = Math.max(...p); peak = Math.max(peak, m); if (!peak || m < peak * .06) break; out.push(p.indexOf(m)); }
    const b = []; for (let i = 0; i + 1 < out.length; i += 2) b.push(out[i] * 16 + out[i + 1]);
    const sum = b.pop(); if (!b.length || out.length % 2 || b.reduce((a, x) => (a + x) % 256, 0) !== sum) return { ok: false };
    try { return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(b)) }; } catch { return { ok: false }; }
  }
  function wav(d, rate) { const v = new DataView(new ArrayBuffer(44 + d.length * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); v.setUint32(4, 36 + d.length * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, d.length * 2, true);
    d.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true)); return v.buffer; }
  return { step, lead, hz, notes, sing, hear, wav };
})();
if (typeof module !== "undefined") module.exports = SONG;
