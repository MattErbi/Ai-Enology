// Esercizi: ogni tipo sa generare un problema casuale e risolverlo passo-passo.
// Pensato per la discalculia: i calcoli li fa l'app, lo studente vede
// l'IDEA (parole), la FORMULA con i numeri colorati e il RISULTATO.

export const fmt = (x, d = 2) =>
  Number(x).toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const N = (x, d = 2) => `<span class="num">${fmt(x, d)}</span>`;
const U = (u) => `<span class="unit">${u}</span>`;
const NU = (x, u, d = 2) => `${N(x, d)} ${U(u)}`;
export const R = {
  int: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
  step: (a, b, s) => a + s * Math.floor(Math.random() * ((b - a) / s + 1)),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
};
const bar = (label, value, max, text, cls = '') =>
  `<div class="bar ${cls}"><span>${label}</span><span class="track"><span class="fill" style="width:${Math.max(2, Math.min(100, (value / max) * 100))}%;display:block"></span></span><span class="val">${text}</span></div>`;

export const K_SUGAR = 16.83; // g/L di zuccheri per 1 % vol (valore UE)
export const SO2_FRAC_K2S2O5 = 0.57; // frazione di SO2 nel metabisolfito di potassio (approssimata)
export const PKA_SO2 = 1.81;
export const MOLAR_VOL_CO2 = 24.06; // L/mol a 20 °C, 1 atm
export const CO2_PER_SUGAR = 88 / 180; // rapporto di massa (stechiometria)

export const EXERCISES = [
  {
    id: 'tap', icon: '🍯', title: 'Gradazione potenziale', short: 'Da zuccheri (g/L) a % vol', topic: 'analisi-mosto',
    fields: [{ k: 'S', label: 'Zuccheri del mosto', unit: 'g/L', min: 100, max: 300, step: 1, def: 204, dec: 0 }],
    gen: () => ({ S: R.int(170, 270) }),
    text: (v) => `Un mosto contiene ${NU(v.S, 'g/L', 0)} di zuccheri. Quanta gradazione alcolica potenziale (% vol) si può ottenere?`,
    solve(v) {
      const a = v.S / K_SUGAR;
      return {
        answer: a, unit: '% vol', dec: 1,
        steps: [
          { t: 'Idea', w: 'Per fare 1 % vol di alcol servono circa 16,83 g/L di zuccheri.', f: `1 % vol = ${NU(K_SUGAR, 'g/L')}` },
          { t: 'Dividi', w: 'Dividi gli zuccheri del mosto per 16,83.', f: `${N(v.S, 0)} ÷ ${N(K_SUGAR)} = ${N(a, 3)}`, r: `≈ ${NU(a, '% vol', 1)}` },
        ],
        visual: `<div class="bars">${bar('Zuccheri', v.S, 300, fmt(v.S, 0) + ' g/L')}${bar('Alcol potenziale', a, 300 / K_SUGAR, fmt(a, 1) + ' % vol', 'alt')}</div>`,
      };
    },
  },
  {
    id: 'brix', icon: '🔭', title: 'Stima dai °Brix', short: 'Gradazione dal rifrattometro', topic: 'maturazione',
    fields: [{ k: 'B', label: 'Lettura del rifrattometro', unit: '°Brix', min: 10, max: 32, step: 0.5, def: 22, dec: 1 }],
    gen: () => ({ B: R.step(18, 27, 0.5) }),
    text: (v) => `Il rifrattometro segna ${NU(v.B, '°Brix', 1)}. Stima la gradazione potenziale con la regola pratica (÷ 17 dopo ×10).`,
    solve(v) {
      const a = (v.B * 10) / 17;
      return {
        answer: a, unit: '% vol', dec: 1,
        steps: [
          { t: 'Idea', w: 'Regola pratica: gradazione ≈ °Brix × 10 ÷ 17. È una stima, non un valore di laboratorio.', f: '% vol ≈ °Brix × 10 ÷ 17' },
          { t: 'Moltiplica per 10', w: 'Primo passo: °Brix × 10.', f: `${N(v.B, 1)} × 10 = ${N(v.B * 10, 1)}` },
          { t: 'Dividi per 17', w: 'Secondo passo: dividi per 17.', f: `${N(v.B * 10, 1)} ÷ 17 = ${N(a, 3)}`, r: `≈ ${NU(a, '% vol', 1)}` },
        ],
      };
    },
  },
  {
    id: 'zucchero', icon: '🥄', title: 'Zucchero da aggiungere', short: 'Arricchimento (esercizio didattico)', topic: 'analisi-mosto',
    fields: [
      { k: 'V', label: 'Volume di mosto', unit: 'hL', min: 1, max: 200, step: 1, def: 20, dec: 0 },
      { k: 'a', label: 'Gradazione attuale', unit: '% vol', min: 6, max: 14, step: 0.1, def: 10.5, dec: 1 },
      { k: 'b', label: 'Gradazione obiettivo', unit: '% vol', min: 7, max: 15, step: 0.1, def: 11.5, dec: 1 },
    ],
    gen: () => { const a = R.step(9, 11.5, 0.5); return { V: R.pick([10, 20, 25, 40, 50]), a, b: a + R.pick([0.5, 1, 1.5]) }; },
    text: (v) => `Hai ${NU(v.V, 'hL', 0)} di mosto a ${NU(v.a, '% vol', 1)} potenziali. Quanti kg di saccarosio servirebbero per arrivare a ${NU(v.b, '% vol', 1)}? (Esercizio didattico: l'arricchimento è regolato dalle norme.)`,
    solve(v) {
      const d = v.b - v.a, L = v.V * 100, g = d * 17 * L, kg = g / 1000;
      return {
        answer: kg, unit: 'kg', dec: 1,
        steps: [
          { t: 'Di quanto devo salire?', w: 'Obiettivo meno valore attuale.', f: `${N(v.b, 1)} − ${N(v.a, 1)} = ${N(d, 2)} % vol` },
          { t: 'Zucchero per litro', w: 'Circa 17 g/L di saccarosio per ogni 1 % vol.', f: `${N(d, 2)} × 17 = ${N(d * 17, 2)} g/L` },
          { t: 'Litri totali', w: '1 hL = 100 L.', f: `${N(v.V, 0)} × 100 = ${N(L, 0)} L` },
          { t: 'Grammi totali', w: 'g/L × litri.', f: `${N(d * 17, 2)} × ${N(L, 0)} = ${N(g, 0)} g` },
          { t: 'Da g a kg', w: 'Dividi per 1000.', f: `${N(g, 0)} ÷ 1000 = ${N(kg, 2)}`, r: `≈ ${NU(kg, 'kg', 1)}` },
        ],
      };
    },
  },
  {
    id: 'so2mol', icon: '🧬', title: 'SO₂ molecolare', short: 'Da SO₂ libera e pH', topic: 'so2',
    fields: [
      { k: 'free', label: 'SO₂ libera', unit: 'mg/L', min: 5, max: 80, step: 1, def: 30, dec: 0 },
      { k: 'pH', label: 'pH del vino', unit: '', min: 2.8, max: 4, step: 0.05, def: 3.4, dec: 2 },
    ],
    gen: () => ({ free: R.int(15, 55), pH: R.step(3.0, 3.8, 0.1) }),
    text: (v) => `Un vino ha ${NU(v.free, 'mg/L', 0)} di SO₂ libera e pH ${N(v.pH, 2)}. Quanta SO₂ molecolare contiene? (pKa = 1,81)`,
    solve(v) {
      const e = v.pH - PKA_SO2, p = Math.pow(10, e), den = 1 + p, m = v.free / den;
      return {
        answer: m, unit: 'mg/L', dec: 2,
        steps: [
          { t: 'Idea', w: 'Solo una piccola parte della SO₂ libera è molecolare. Dipende dal pH.', f: 'molecolare = libera ÷ (1 + 10^(pH − 1,81))' },
          { t: 'Esponente', w: 'pH meno 1,81.', f: `${N(v.pH, 2)} − 1,81 = ${N(e, 2)}` },
          { t: 'Potenza di 10', w: 'Calcola 10 elevato all\'esponente (con la calcolatrice).', f: `10^${fmt(e, 2)} = ${N(p, 2)}` },
          { t: 'Aggiungi 1', w: 'Il denominatore è 1 più quel numero.', f: `1 + ${N(p, 2)} = ${N(den, 2)}` },
          { t: 'Dividi', w: 'SO₂ libera diviso il denominatore.', f: `${N(v.free, 0)} ÷ ${N(den, 2)} = ${N(m, 3)}`, r: `≈ ${NU(m, 'mg/L', 2)}` },
        ],
        visual: `<div class="bars">${bar('SO₂ libera', v.free, v.free, fmt(v.free, 0) + ' mg/L')}${bar('Molecolare', m, v.free, fmt(m, 2) + ' mg/L (' + fmt((m / v.free) * 100, 1) + ' %)', 'alt')}</div>`,
        note: m < 0.5 ? 'Valore sotto 0,5 mg/L: protezione antimicrobica debole (soglia indicativa).' : m > 0.8 ? 'Valore sopra 0,8 mg/L: protezione ampia (soglia indicativa).' : 'Valore nella fascia indicativa 0,5–0,8 mg/L.',
      };
    },
  },
  {
    id: 'so2dose', icon: '🧂', title: 'Dose di metabisolfito', short: 'Grammi di K₂S₂O₅ da aggiungere', topic: 'so2',
    fields: [
      { k: 'V', label: 'Volume di vino', unit: 'hL', min: 1, max: 200, step: 1, def: 10, dec: 0 },
      { k: 'add', label: 'SO₂ da aggiungere', unit: 'mg/L', min: 5, max: 60, step: 1, def: 20, dec: 0 },
    ],
    gen: () => ({ V: R.pick([5, 10, 20, 25, 50]), add: R.pick([10, 15, 20, 25, 30]) }),
    text: (v) => `Vuoi aggiungere ${NU(v.add, 'mg/L', 0)} di SO₂ in ${NU(v.V, 'hL', 0)} di vino. Quanti grammi di metabisolfito di potassio (57 % SO₂) servono? (Semplificazione: si ignora la parte che si combina.)`,
    solve(v) {
      const L = v.V * 100, mg = v.add * L, g = mg / 1000, gk = g / SO2_FRAC_K2S2O5;
      return {
        answer: gk, unit: 'g', dec: 1,
        steps: [
          { t: 'Litri', w: '1 hL = 100 L.', f: `${N(v.V, 0)} × 100 = ${N(L, 0)} L` },
          { t: 'SO₂ in mg', w: 'mg/L × litri.', f: `${N(v.add, 0)} × ${N(L, 0)} = ${N(mg, 0)} mg` },
          { t: 'Da mg a g', w: '1000 mg = 1 g.', f: `${N(mg, 0)} ÷ 1000 = ${N(g, 1)} g di SO₂` },
          { t: 'Metabisolfito', w: 'Il sale contiene il 57 % di SO₂ (0,57): dividi per 0,57.', f: `${N(g, 1)} ÷ 0,57 = ${N(gk, 2)}`, r: `≈ ${NU(gk, 'g', 1)} di K₂S₂O₅` },
        ],
      };
    },
  },
  {
    id: 'taglio', icon: '🥃', title: 'Taglio di due vini', short: 'Quadrato di Pearson', topic: 'blend',
    fields: [
      { k: 'a', label: 'Vino A (basso)', unit: '% vol', min: 8, max: 13, step: 0.5, def: 10, dec: 1 },
      { k: 'b', label: 'Vino B (alto)', unit: '% vol', min: 11, max: 16, step: 0.5, def: 14, dec: 1 },
      { k: 't', label: 'Obiettivo', unit: '% vol', min: 9, max: 15, step: 0.1, def: 12.5, dec: 1 },
      { k: 'V', label: 'Volume finale', unit: 'hL', min: 1, max: 200, step: 1, def: 40, dec: 0 },
    ],
    gen: () => { const a = R.step(9, 11, 0.5), b = R.step(13, 15, 0.5); return { a, b, t: R.step(a + 1, b - 1, 0.5), V: R.pick([20, 40, 50, 100]) }; },
    text: (v) => `Vino A: ${NU(v.a, '% vol', 1)}. Vino B: ${NU(v.b, '% vol', 1)}. Vuoi ${NU(v.V, 'hL', 0)} a ${NU(v.t, '% vol', 1)}. Quanti hL di vino A servono?`,
    solve(v) {
      if (!(v.a < v.t && v.t < v.b)) return { error: 'L\'obiettivo deve stare tra A e B (A < obiettivo < B).' };
      const pA = v.b - v.t, pB = v.t - v.a, tot = pA + pB, vA = (v.V * pA) / tot, vB = v.V - vA;
      return {
        answer: vA, unit: 'hL di A', dec: 1,
        steps: [
          { t: 'Parti di A', w: 'Alcol di B meno obiettivo.', f: `${N(v.b, 1)} − ${N(v.t, 1)} = ${N(pA, 2)} parti` },
          { t: 'Parti di B', w: 'Obiettivo meno alcol di A.', f: `${N(v.t, 1)} − ${N(v.a, 1)} = ${N(pB, 2)} parti` },
          { t: 'Parti totali', w: 'Somma.', f: `${N(pA, 2)} + ${N(pB, 2)} = ${N(tot, 2)}` },
          { t: 'Frazione di A', w: 'Parti di A diviso totale.', f: `${N(pA, 2)} ÷ ${N(tot, 2)} = ${N(pA / tot, 3)}` },
          { t: 'Volume di A', w: 'Frazione × volume finale.', f: `${N(pA / tot, 3)} × ${N(v.V, 0)} = ${N(vA, 2)}`, r: `≈ ${NU(vA, 'hL di A', 1)} (e ${fmt(vB, 1)} hL di B)` },
        ],
        visual: `<div class="bars">${bar('Vino A', vA, v.V, fmt(vA, 1) + ' hL')}${bar('Vino B', vB, v.V, fmt(vB, 1) + ' hL', 'alt')}</div>`,
      };
    },
  },
  {
    id: 'acid', icon: '🍋', title: 'Acido tartarico da aggiungere', short: 'Correzione dell\'acidità (didattico)', topic: 'acidita',
    fields: [
      { k: 'V', label: 'Volume', unit: 'hL', min: 1, max: 200, step: 1, def: 20, dec: 0 },
      { k: 'x', label: 'Acidità attuale', unit: 'g/L', min: 3, max: 9, step: 0.1, def: 5.2, dec: 1 },
      { k: 'y', label: 'Acidità obiettivo', unit: 'g/L', min: 4, max: 10, step: 0.1, def: 6.0, dec: 1 },
    ],
    gen: () => { const x = R.step(4.5, 6, 0.1); return { V: R.pick([10, 20, 30, 50]), x, y: x + R.pick([0.5, 0.8, 1, 1.5]) }; },
    text: (v) => `Un mosto di ${NU(v.V, 'hL', 0)} ha acidità totale ${NU(v.x, 'g/L', 1)} (come tartarico). Quanti kg di acido tartarico servono per arrivare a ${NU(v.y, 'g/L', 1)}? (Esercizio didattico; norme UE sulle correzioni.)`,
    solve(v) {
      if (v.y <= v.x) return { error: 'L\'obiettivo deve essere maggiore del valore attuale.' };
      const d = v.y - v.x, L = v.V * 100, g = d * L, kg = g / 1000;
      return {
        answer: kg, unit: 'kg', dec: 2,
        steps: [
          { t: 'Idea', w: 'Circa 1 g/L di acido tartarico aggiunto alza l\'acidità totale di circa 1 g/L.', f: '1 g/L aggiunto ≈ +1 g/L di acidità' },
          { t: 'Differenza', w: 'Obiettivo meno attuale.', f: `${N(v.y, 1)} − ${N(v.x, 1)} = ${N(d, 2)} g/L` },
          { t: 'Litri', w: '1 hL = 100 L.', f: `${N(v.V, 0)} × 100 = ${N(L, 0)} L` },
          { t: 'Grammi', w: 'g/L × litri.', f: `${N(d, 2)} × ${N(L, 0)} = ${N(g, 0)} g` },
          { t: 'In kg', w: 'Dividi per 1000.', f: `${N(g, 0)} ÷ 1000 = ${N(kg, 3)}`, r: `≈ ${NU(kg, 'kg', 2)}` },
        ],
      };
    },
  },
  {
    id: 'calore', icon: '❄️', title: 'Raffreddare un tino', short: 'Q = m · c · ΔT e tempo', topic: 'ingegneria-cantina',
    fields: [
      { k: 'V', label: 'Volume di mosto', unit: 'hL', min: 5, max: 300, step: 1, def: 50, dec: 0 },
      { k: 'T1', label: 'Temperatura iniziale', unit: '°C', min: 15, max: 36, step: 1, def: 28, dec: 0 },
      { k: 'T2', label: 'Temperatura finale', unit: '°C', min: 10, max: 30, step: 1, def: 20, dec: 0 },
      { k: 'c', label: 'Calore specifico', unit: 'kJ/kg·K', min: 3.2, max: 4.2, step: 0.1, def: 3.8, dec: 1 },
      { k: 'P', label: 'Potenza dell\'impianto', unit: 'kW', min: 2, max: 60, step: 1, def: 10, dec: 0 },
    ],
    gen: () => ({ V: R.pick([20, 30, 50, 80]), T1: R.int(26, 32), T2: R.int(18, 22), c: 3.8, P: R.pick([5, 8, 10, 12, 15]) }),
    text: (v) => `Vuoi raffreddare ${NU(v.V, 'hL', 0)} di mosto (densità 1,08 kg/L, c = ${fmt(v.c, 1)} kJ/kg·K) da ${NU(v.T1, '°C', 0)} a ${NU(v.T2, '°C', 0)} con un impianto da ${NU(v.P, 'kW', 0)}. Quante ore servono (senza considerare il calore della fermentazione)?`,
    solve(v) {
      if (v.T2 >= v.T1) return { error: 'La temperatura finale deve essere più bassa di quella iniziale.' };
      const L = v.V * 100, m = L * 1.08, dT = v.T1 - v.T2, Q = m * v.c * dT, s = Q / v.P, h = s / 3600;
      return {
        answer: h, unit: 'ore', dec: 1,
        steps: [
          { t: 'Massa', w: 'Litri × densità (1,08 kg/L).', f: `${N(v.V, 0)} × 100 = ${N(L, 0)} L; ${N(L, 0)} × 1,08 = ${N(m, 0)} kg` },
          { t: 'Salto di temperatura', w: 'Iniziale meno finale.', f: `${N(v.T1, 0)} − ${N(v.T2, 0)} = ${N(dT, 0)} °C` },
          { t: 'Energia Q', w: 'Q = massa × calore specifico × ΔT.', f: `${N(m, 0)} × ${N(v.c, 1)} × ${N(dT, 0)} = ${N(Q, 0)} kJ` },
          { t: 'Secondi', w: '1 kW = 1 kJ/s: secondi = Q ÷ potenza.', f: `${N(Q, 0)} ÷ ${N(v.P, 0)} = ${N(s, 0)} s` },
          { t: 'Ore', w: '1 ora = 3600 s.', f: `${N(s, 0)} ÷ 3600 = ${N(h, 2)}`, r: `≈ ${NU(h, 'ore', 1)}` },
        ],
      };
    },
  },
  {
    id: 'co2', icon: '☠️', title: 'CO₂ prodotta da un tino', short: 'Perché serve ventilare', topic: 'fermentazione',
    fields: [
      { k: 'S', label: 'Zuccheri del mosto', unit: 'g/L', min: 150, max: 280, step: 1, def: 220, dec: 0 },
      { k: 'V', label: 'Volume del tino', unit: 'hL', min: 5, max: 300, step: 5, def: 100, dec: 0 },
    ],
    gen: () => ({ S: R.int(190, 250), V: R.pick([20, 50, 100, 150]) }),
    text: (v) => `Un tino contiene ${NU(v.V, 'hL', 0)} di mosto con ${NU(v.S, 'g/L', 0)} di zuccheri, fermentati completamente. Quanti m³ di CO₂ (a 20 °C) si liberano? (CO₂ ≈ 0,489 g per g di zucchero; 1 mol = 24,06 L)`,
    solve(v) {
      const gl = v.S * CO2_PER_SUGAR, L = v.V * 100, g = gl * L, mol = g / 44.01, m3 = (mol * MOLAR_VOL_CO2) / 1000;
      return {
        answer: m3, unit: 'm³', dec: 0,
        steps: [
          { t: 'Idea', w: 'Dall\'equazione: 180 g di zucchero → 88 g di CO₂ (88 ÷ 180 = 0,489).', f: 'CO₂ = zuccheri × 0,489' },
          { t: 'CO₂ per litro', w: 'Zuccheri × 0,489.', f: `${N(v.S, 0)} × 0,489 = ${N(gl, 1)} g/L` },
          { t: 'Litri', w: '1 hL = 100 L.', f: `${N(v.V, 0)} × 100 = ${N(L, 0)} L` },
          { t: 'Grammi totali', w: 'g/L × litri.', f: `${N(gl, 1)} × ${N(L, 0)} = ${N(g, 0)} g (${fmt(g / 1000, 0)} kg)` },
          { t: 'Moli', w: 'La massa molare della CO₂ è 44,01 g/mol.', f: `${N(g, 0)} ÷ 44,01 = ${N(mol, 0)} mol` },
          { t: 'Volume', w: '1 mol occupa 24,06 L. Poi da L a m³ (÷ 1000).', f: `${N(mol, 0)} × 24,06 ÷ 1000 = ${N(m3, 1)}`, r: `≈ ${NU(m3, 'm³', 0)}` },
        ],
        note: 'È molto più del volume di una cantina piccola: per questo servono ventilazione e rilevatori di CO₂.',
      };
    },
  },
];

export const byId = (id) => EXERCISES.find((e) => e.id === id);

// Controlla una risposta numerica: tolleranza relativa 3 % oppure mezzo "decimale" mostrato.
export function checkAnswer(user, correct, dec) {
  if (!Number.isFinite(user)) return false;
  const tol = Math.max(Math.abs(correct) * 0.03, 0.5 * Math.pow(10, -dec));
  return Math.abs(user - correct) <= tol;
}

// Accetta sia 12,5 che 12.5
export function parseNum(s) {
  const t = String(s).trim().replace(/\s/g, '').replace(',', '.');
  return t === '' ? NaN : Number(t);
}
