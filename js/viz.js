// Raffigurazioni visive interattive (SVG). Ogni widget si monta in un contenitore.
import { fmt, K_SUGAR, PKA_SO2, CO2_PER_SUGAR } from './exercises.js';

const svg = (w, h, inner, label) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
const css = (n) => `var(--${n})`;

const WIDGETS = {
  // ---------- Ciclo annuale ----------
  ciclo(el) {
    const stages = [
      { m: [11, 1], c: '#6b8fb5', i: '❄️', n: 'Riposo e potatura', d: 'Dicembre–febbraio: la vite è a riposo. Si pota.' },
      { m: [2, 3], c: '#8bbf6a', i: '🌱', n: 'Germogliamento', d: 'Marzo–aprile: le gemme si aprono. Può gelare: attenzione alle gelate tardive.' },
      { m: [4, 5], c: '#4f9a5b', i: '🌿', n: 'Crescita', d: 'Aprile–maggio: i germogli crescono veloci. Si legano e si sfogliano.' },
      { m: [5, 6], c: '#e0a3c0', i: '🌸', n: 'Fioritura e allegagione', d: 'Maggio–giugno: fiorisce e il fiore diventa acino.' },
      { m: [6, 7], c: '#b9a24a', i: '🟢', n: 'Accrescimento', d: 'Luglio: gli acini sono verdi e crescono. Molta acidità, pochi zuccheri.' },
      { m: [7, 8], c: '#a0456b', i: '🍇', n: 'Invaiatura e maturazione', d: 'Agosto–settembre: cambia colore, aumentano gli zuccheri.' },
      { m: [8, 10], c: '#c9792b', i: '🧺', n: 'Vendemmia', d: 'Settembre–ottobre: si raccoglie. La data dipende da vitigno e obiettivo.' },
    ];
    const months = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];
    const cx = 200, cy = 200, R1 = 150, R0 = 92;
    const ang = (m) => (m / 12) * 2 * Math.PI - Math.PI / 2;
    const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const arc = (m0, m1) => {
      let a0 = ang(m0), a1 = ang(m1 + 1); if (a1 <= a0) a1 += 2 * Math.PI;
      const [x0, y0] = pt(R1, a0), [x1, y1] = pt(R1, a1), [x2, y2] = pt(R0, a1), [x3, y3] = pt(R0, a0);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      return `M${x0} ${y0} A${R1} ${R1} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${R0} ${R0} 0 ${large} 0 ${x3} ${y3}Z`;
    };
    let g = '';
    stages.forEach((s, k) => {
      const mid = (ang(s.m[0]) + (ang(s.m[1] + 1) <= ang(s.m[0]) ? ang(s.m[1] + 1) + 2 * Math.PI : ang(s.m[1] + 1))) / 2;
      const [tx, ty] = pt((R0 + R1) / 2, mid);
      g += `<g class="seg" data-k="${k}" tabindex="0" role="button" aria-label="${s.n}" style="cursor:pointer"><path d="${arc(s.m[0], s.m[1])}" fill="${s.c}" stroke="var(--surface)" stroke-width="3"/><text x="${tx}" y="${ty + 8}" text-anchor="middle" font-size="22" style="fill:#fff;pointer-events:none">${s.i}</text></g>`;
    });
    months.forEach((m, k) => { const [x, y] = pt(R1 + 18, ang(k + 0.5)); g += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" style="fill:var(--muted)">${m}</text>`; });
    el.innerHTML = svg(400, 400, g + `<text id="cz-i" x="200" y="196" text-anchor="middle" font-size="40">🍇</text><text id="cz-t" x="200" y="226" text-anchor="middle" font-size="12">Tocca una fase</text>`, 'Ruota delle stagioni della vite: dodici mesi con sette fasi colorate') +
      `<p class="caption" id="cz-d" aria-live="polite">Tocca un colore per leggere la fase. Le lettere sono i mesi (G = gennaio).</p>`;
    const show = (k) => { const s = stages[k]; el.querySelector('#cz-i').textContent = s.i; el.querySelector('#cz-t').textContent = s.n.length > 22 ? s.n.slice(0, 20) + '…' : s.n; el.querySelector('#cz-d').innerHTML = `<b>${s.n}.</b> ${s.d}`; };
    el.querySelectorAll('.seg').forEach((n) => {
      n.addEventListener('click', () => show(+n.dataset.k));
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(+n.dataset.k); } });
    });
  },

  // ---------- Maturazione (curve schematiche) ----------
  maturazione(el) {
    const W = 420, H = 240, L = 44, B = 200, T = 16, Rr = 400;
    const sugar = (w) => 30 + 190 / (1 + Math.exp(-(w - 4) * 0.9));
    const acid = (w) => 6 + 24 * Math.exp(-w * 0.5);
    const ph = (w) => 2.8 + 0.7 * (1 - Math.exp(-w * 0.4));
    const x = (w) => L + (w / 8) * (Rr - L);
    const ys = (v) => B - (v / 240) * (B - T), ya = (v) => B - (v / 36) * (B - T);
    const path = (f, y) => Array.from({ length: 33 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 4)} ${y(f(i / 4))}`).join(' ');
    el.innerHTML = `<label for="mw">Settimane dopo l'invaiatura: <output id="mw-o">4</output></label><input type="range" id="mw" min="0" max="8" step="0.5" value="4">` +
      svg(W, H, `
      <line x1="${L}" y1="${B}" x2="${Rr}" y2="${B}" stroke="var(--muted)"/><line x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="var(--muted)"/>
      <path d="${path(sugar, ys)}" fill="none" stroke="var(--accent)" stroke-width="4"/>
      <path d="${path(acid, ya)}" fill="none" stroke="var(--accent2)" stroke-width="4"/>
      <line id="mx" x1="${x(4)}" x2="${x(4)}" y1="${T}" y2="${B}" stroke="var(--num)" stroke-width="2" stroke-dasharray="5 4"/>
      <circle id="ms" r="7" fill="var(--accent)"/><circle id="ma" r="7" fill="var(--accent2)"/>
      <text x="${L + 4}" y="${T + 10}" font-size="12" style="fill:var(--accent)">● Zuccheri (g/L)</text>
      <text x="${L + 4}" y="${T + 28}" font-size="12" style="fill:var(--accent2)">● Acidità (g/L)</text>
      <text x="${Rr}" y="${B + 20}" text-anchor="end" font-size="12">tempo →</text>`, 'Grafico schematico: gli zuccheri salgono, l\'acidità scende dopo l\'invaiatura') +
      `<p id="mt" class="caption" aria-live="polite"></p><p class="caption">Grafico schematico: i valori reali cambiano con vitigno, annata e luogo.</p>`;
    const upd = () => {
      const w = +el.querySelector('#mw').value;
      el.querySelector('#mw-o').textContent = fmt(w, 1);
      el.querySelector('#mx').setAttribute('x1', x(w)); el.querySelector('#mx').setAttribute('x2', x(w));
      const s = sugar(w), a = acid(w);
      const cs = el.querySelector('#ms'), ca = el.querySelector('#ma');
      cs.setAttribute('cx', x(w)); cs.setAttribute('cy', ys(s)); ca.setAttribute('cx', x(w)); ca.setAttribute('cy', ya(a));
      el.querySelector('#mt').innerHTML = `Zuccheri circa <b class="num">${fmt(s, 0)}</b> g/L · acidità circa <b class="num">${fmt(a, 1)}</b> g/L · pH circa <b class="num">${fmt(ph(w), 2)}</b> · alcol potenziale circa <b class="num">${fmt(s / K_SUGAR, 1)}</b> % vol`;
    };
    el.querySelector('#mw').addEventListener('input', upd); upd();
  },

  // ---------- Fermentazione: zucchero → alcol + CO2 ----------
  fermentazione(el) {
    el.innerHTML = `<label for="fs">Zuccheri nel mosto: <output id="fs-o"></output> g/L</label><input type="range" id="fs" min="100" max="300" step="1" value="210">
      <div class="bars" id="fb"></div>` +
      svg(420, 110, `
        <rect x="6" y="20" width="110" height="64" rx="12" fill="var(--surface2)" stroke="var(--line)" stroke-width="2"/><text x="61" y="48" text-anchor="middle" font-size="14" font-weight="700">Glucosio</text><text x="61" y="68" text-anchor="middle" font-size="12">180 g</text>
        <text x="135" y="58" font-size="26">→</text>
        <rect x="165" y="6" width="110" height="46" rx="12" fill="var(--accent)" opacity=".9"/><text x="220" y="26" text-anchor="middle" font-size="13" font-weight="700" style="fill:#fff">Alcol</text><text x="220" y="43" text-anchor="middle" font-size="12" style="fill:#fff">92 g</text>
        <rect x="165" y="58" width="110" height="46" rx="12" fill="var(--accent2)"/><text x="220" y="78" text-anchor="middle" font-size="13" font-weight="700" style="fill:#fff">CO₂</text><text x="220" y="95" text-anchor="middle" font-size="12" style="fill:#fff">88 g</text>
        <text x="300" y="52" font-size="12">+ calore 🔥</text><text x="300" y="70" font-size="12">+ lieviti 🍞</text>`, 'Schema: 180 grammi di glucosio diventano 92 grammi di alcol e 88 grammi di anidride carbonica') +
      `<p class="caption">Valori teorici (stechiometria). Nella pratica una parte dello zucchero va in glicerina, acidi e nuovo lievito.</p>`;
    const upd = () => {
      const S = +el.querySelector('#fs').value; el.querySelector('#fs-o').textContent = fmt(S, 0);
      const a = S / K_SUGAR, co2 = S * CO2_PER_SUGAR;
      el.querySelector('#fb').innerHTML =
        `<div class="bar"><span>Zuccheri</span><span class="track"><span class="fill" style="width:${(S / 300) * 100}%;display:block"></span></span><span class="val">${fmt(S, 0)} g/L</span></div>` +
        `<div class="bar alt"><span>Alcol</span><span class="track"><span class="fill" style="width:${(a / 18) * 100}%;display:block"></span></span><span class="val">${fmt(a, 1)} % vol</span></div>` +
        `<div class="bar third"><span>CO₂ prodotta</span><span class="track"><span class="fill" style="width:${(co2 / 150) * 100}%;display:block"></span></span><span class="val">${fmt(co2, 0)} g/L</span></div>`;
    };
    el.querySelector('#fs').addEventListener('input', upd); upd();
  },

  // ---------- SO2 molecolare vs pH ----------
  so2(el) {
    const W = 420, H = 230, L = 46, B = 190, T = 14, Rr = 404;
    const frac = (pH) => 100 / (1 + Math.pow(10, pH - PKA_SO2));
    const x = (p) => L + ((p - 2.8) / 1.2) * (Rr - L), y = (f) => B - (f / 8) * (B - T);
    const path = Array.from({ length: 49 }, (_, i) => { const p = 2.8 + (i / 48) * 1.2; return `${i ? 'L' : 'M'}${x(p)} ${y(frac(p))}`; }).join(' ');
    let ticks = ''; for (let p = 2.8; p <= 4.001; p += 0.2) ticks += `<text x="${x(p)}" y="${B + 16}" text-anchor="middle" font-size="11">${fmt(p, 1)}</text>`;
    for (let f = 0; f <= 8; f += 2) ticks += `<text x="${L - 6}" y="${y(f) + 4}" text-anchor="end" font-size="11">${f}%</text>`;
    el.innerHTML = `<div class="fields"><div class="field"><label for="sp">pH: <output id="sp-o"></output></label><input type="range" id="sp" min="2.8" max="4" step="0.05" value="3.4"></div>
      <div class="field"><label for="sf">SO₂ libera: <output id="sf-o"></output> mg/L</label><input type="range" id="sf" min="5" max="80" step="1" value="30"></div></div>` +
      svg(W, H, `<line x1="${L}" y1="${B}" x2="${Rr}" y2="${B}" stroke="var(--muted)"/><line x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="var(--muted)"/>${ticks}
      <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="4"/><line id="sx" y1="${T}" y2="${B}" stroke="var(--num)" stroke-dasharray="5 4" stroke-width="2"/><circle id="sc" r="7" fill="var(--accent)"/>
      <text x="${Rr}" y="${T + 10}" text-anchor="end" font-size="12">% di SO₂ libera in forma molecolare</text><text x="${Rr}" y="${B + 32}" text-anchor="end" font-size="12">pH →</text>`, 'Curva: la percentuale di SO₂ molecolare diminuisce al crescere del pH') +
      `<div class="bars" id="sb"></div><p id="st" class="caption" aria-live="polite"></p>`;
    const upd = () => {
      const p = +el.querySelector('#sp').value, f = +el.querySelector('#sf').value, fr = frac(p), m = (f * fr) / 100;
      el.querySelector('#sp-o').textContent = fmt(p, 2); el.querySelector('#sf-o').textContent = fmt(f, 0);
      el.querySelector('#sx').setAttribute('x1', x(p)); el.querySelector('#sx').setAttribute('x2', x(p));
      el.querySelector('#sc').setAttribute('cx', x(p)); el.querySelector('#sc').setAttribute('cy', y(fr));
      el.querySelector('#sb').innerHTML = `<div class="bar"><span>SO₂ libera</span><span class="track"><span class="fill" style="width:100%;display:block"></span></span><span class="val">${fmt(f, 0)} mg/L</span></div><div class="bar alt"><span>Molecolare</span><span class="track"><span class="fill" style="width:${Math.max(2, (m / 80) * 100 * 6)}%;display:block"></span></span><span class="val">${fmt(m, 2)} mg/L</span></div>`;
      el.querySelector('#st').innerHTML = `A pH <b class="num">${fmt(p, 2)}</b> circa il <b class="num">${fmt(fr, 1)} %</b> della SO₂ libera è molecolare. Fascia di protezione indicativa: 0,5–0,8 mg/L (la barra è ingrandita 6 volte).`;
    };
    el.querySelector('#sp').addEventListener('input', upd); el.querySelector('#sf').addEventListener('input', upd); upd();
  },

  // ---------- Vinificazione: diagramma di flusso ----------
  vinificazione(el) {
    const flows = {
      bianco: ['🧺 Raccolta', '⚙️ Diraspapigiatura (a volte solo pressatura intera)', '🫗 Pressatura', '🥛 Illimpidimento del mosto', '🫧 Fermentazione alcolica (14–18 °C)', '🛢️ Affinamento', '🍾 Imbottigliamento'],
      rosso: ['🧺 Raccolta', '⚙️ Diraspapigiatura', '🍷 Macerazione + fermentazione sulle bucce (25–30 °C)', '🔄 Rimontaggi / follature', '🚰 Svinatura e torchiatura', '🧈 Malolattica', '🛢️ Affinamento', '🍾 Imbottigliamento'],
    };
    el.innerHTML = `<div class="tabsmall" role="group" aria-label="Tipo di vinificazione"><button class="chip" data-k="bianco" aria-pressed="true">🥂 In bianco</button><button class="chip" data-k="rosso" aria-pressed="false">🍷 In rosso</button></div><ol class="steps" id="fl"></ol>
    <p class="caption">Schema semplificato. Le temperature sono indicative.</p>`;
    const draw = (k) => {
      el.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      el.querySelector('#fl').innerHTML = flows[k].map((s) => `<li class="step">${s}</li>`).join('');
    };
    el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => draw(b.dataset.k))); draw('bianco');
  },

  // ---------- Scala del pH ----------
  ph(el) {
    const items = [
      { p: 2.0, n: 'Succo di limone', i: '🍋' }, { p: 3.3, n: 'Vino', i: '🍷' }, { p: 4.5, n: 'Pomodoro', i: '🍅' }, { p: 7, n: 'Acqua pura', i: '💧' }, { p: 8.2, n: 'Bicarbonato', i: '🧂' },
    ];
    const x = (p) => 20 + (p / 14) * 380;
    let g = `<defs><linearGradient id="phg"><stop offset="0" stop-color="#d9534f"/><stop offset=".25" stop-color="#e9b44c"/><stop offset=".5" stop-color="#6fbf73"/><stop offset=".75" stop-color="#4a90c2"/><stop offset="1" stop-color="#6a4fb3"/></linearGradient></defs>
      <rect x="20" y="70" width="380" height="26" rx="13" fill="url(#phg)"/><rect x="${x(3)}" y="64" width="${x(3.8) - x(3)}" height="38" rx="8" fill="none" stroke="var(--text)" stroke-width="3"/>`;
    for (let p = 0; p <= 14; p += 2) g += `<text x="${x(p)}" y="120" text-anchor="middle" font-size="12">${p}</text>`;
    items.forEach((it, k) => { g += `<text x="${x(it.p)}" y="${k % 2 ? 150 : 50}" text-anchor="middle" font-size="22">${it.i}</text><text x="${x(it.p)}" y="${k % 2 ? 168 : 30}" text-anchor="middle" font-size="11">${it.n}</text>`; });
    el.innerHTML = svg(420, 180, g, 'Scala del pH da 0 a 14: il vino sta tra 3 e 3,8, nella zona acida') + '<p class="caption">Il riquadro nero è la zona tipica del vino (pH 3,0–3,8). Più il numero è basso, più è acido.</p>';
  },

  // ---------- Scambio di calore nel tino ----------
  calore(el) {
    el.innerHTML = svg(420, 230, `
      <rect x="110" y="30" width="150" height="150" rx="14" fill="var(--surface2)" stroke="var(--text)" stroke-width="3"/>
      <rect x="116" y="70" width="138" height="104" fill="#8e2f45" opacity=".75"/><rect x="116" y="46" width="138" height="24" fill="#5a3b2e" opacity=".85"/>
      <rect x="98" y="95" width="12" height="60" fill="#5aa9e6"/><rect x="260" y="95" width="12" height="60" fill="#5aa9e6"/>
      <text x="185" y="62" text-anchor="middle" font-size="12" style="fill:#fff">cappello</text><text x="185" y="125" text-anchor="middle" font-size="13" style="fill:#fff">mosto 🔥</text>
      <path d="M280 125h60" stroke="#e5533d" stroke-width="5" marker-end="url(#ar)"/><path d="M40 125h52" stroke="#2f7ab5" stroke-width="5" marker-end="url(#ar2)"/>
      <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#e5533d"/></marker><marker id="ar2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#2f7ab5"/></marker></defs>
      <text x="345" y="130" font-size="12">calore Q</text><text x="6" y="115" font-size="12">acqua fredda</text>
      <text x="185" y="205" text-anchor="middle" font-size="14" font-weight="700">Q = m × c × ΔT</text>`, 'Schema di un tino con camicia di raffreddamento: l\'acqua fredda toglie calore al mosto') +
      '<p class="caption">La camicia (azzurra) porta via il calore prodotto dai lieviti. Più calore = impianto più potente o tempo più lungo.</p>';
  },
};

export function mountViz(id, el) {
  const w = WIDGETS[id];
  if (w) w(el);
}
export const hasViz = (id) => !!WIDGETS[id];
