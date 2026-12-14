// Analisi del file dello studente, tutta nel browser (nessuna AI esterna, nessun upload).
// Metodo "estrattivo": sceglie le frasi più importanti del TUO testo, trova i termini chiave,
// costruisce flashcard e quiz a completamento e collega gli argomenti/esercizi dell'app.
// Funzione pura: niente DOM, quindi testabile con `npm test`.

const H = '\u0001';
const STOP = new Set(('a ad al allo alla alle agli ai anche ancora che chi ci come con contro cui da dal dallo dalla dalle dagli dai del dello della delle degli dei dentro di dove e ed era erano essere è' +
  ' fra fino già gli ha hanno ho i il in invece io la le lei lo loro lui ma me mi molto nei nel nella nelle negli nello noi non nostro o ogni ora per perché però piu più poco poi può quale quali quando quanto quella quelle' +
  ' quelli quello questa queste questi questo se sei si sia siamo sono sopra sotto su sua sue sui sul sulla sulle suo suoi tra tra tre tutti tutto un una uno vi voi essa esso essi esse ove dopo prima mentre anche oppure' +
  ' vengono viene venire fare fatto fanno far può possono deve devono avere ad ed ne nè né così quindi dunque infatti tuttavia inoltre ad esempio es ecc fig tab pag capitolo circa caso modo parte tipo seguente sempre cosa casi volta volte fase tempo base valore valori dati ogni stesso stessa altri altre altro possibile necessario necessaria grande grandi diversi diverse diverso nuovo prima primo secondo terzo').split(/\s+/));

const ABBR = /\b(es|ecc|fig|tab|pag|cap|ca|circa|vs|dr|prof|ing|sig|n|art|c\.d|cfr|p\.es|v)\./gi;

export const stem = (w) => (w.length > 5 ? w.replace(/[aeiou]{1,2}$/, '') : w);
export const tokens = (s) => (s.toLowerCase().match(/[a-zàèéìòóùç]+/g) || []);
const content = (s) => tokens(s).filter((w) => w.length >= 3 && !STOP.has(w));
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- 1. Pulizia e sezioni ----------
const isNumbered = (t) => /^(\d+(\.\d+){0,3}|[IVX]+|[A-Z])[.)]\s+\S/.test(t) && t.length <= 90;
const isCaps = (t) => { const L = t.replace(/[^A-Za-zÀ-ÿ]/g, ''); return L.length >= 4 && t.length <= 80 && L === L.toUpperCase(); };

function toLines(raw) {
  return raw.replace(/\r/g, '').replace(/-\n(?=[a-zà-ÿ])/g, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
}

export function buildSections(raw) {
  let lines = toLines(raw);
  lines = lines.filter((l) => !/^(pagina\s+)?\d{1,4}$/i.test(l) && !/^\u0001?\d{1,4}$/.test(l));
  const marked = lines.filter((l) => l.startsWith(H)).length;
  const secs = []; let cur = { title: '', body: [] };
  const push = () => { if (cur.body.join(' ').trim() || cur.title) secs.push(cur); };
  let prev = '';
  for (let l of lines) {
    let heading = false;
    if (l.startsWith(H)) { heading = true; l = l.slice(1).trim(); }
    else if (/^#{1,4}\s+/.test(l)) { heading = true; l = l.replace(/^#+\s+/, ''); }
    else if (marked < 2 && l && !/[.;,:]$/.test(l) && l.split(' ').length <= 12 && (isNumbered(l) || isCaps(l))) heading = true;
    if (heading && l) { push(); cur = { title: l.replace(/^(\d+(\.\d+)*|[IVX]+)[.)]?\s+/, ''), body: [] }; prev = ''; continue; }
    if (!l) { cur.body.push(''); prev = ''; continue; }
    // ricompone le righe spezzate dal PDF
    if (prev && cur.body.length && !/[.!?:;]$/.test(prev) && cur.body[cur.body.length - 1] !== '') cur.body[cur.body.length - 1] += ' ' + l;
    else if (prev && /^[a-zà-ÿ(]/.test(l) && cur.body.length && cur.body[cur.body.length - 1] !== '') cur.body[cur.body.length - 1] += ' ' + l;
    else cur.body.push(l);
    prev = l;
  }
  push();
  let out = secs.map((s) => ({ title: s.title, text: s.body.filter(Boolean).join('\n') })).filter((s) => s.text.length > 0);
  // Se non ci sono titoli utili: blocchi da circa 1500 caratteri.
  if (out.length < 2 || out.every((s) => !s.title)) {
    const paras = out.flatMap((s) => s.text.split('\n')); out = []; let buf = [];
    for (const p of paras) { buf.push(p); if (buf.join(' ').length > 1500) { out.push({ title: '', text: buf.join('\n') }); buf = []; } }
    if (buf.length) out.push({ title: '', text: buf.join('\n') });
  }
  // Unisce sezioni minuscole con la precedente.
  const merged = [];
  for (const s of out) {
    const last = merged[merged.length - 1];
    if (last && s.text.length < 220) { last.text += '\n' + (s.title ? s.title + '. ' : '') + s.text; }
    else merged.push({ ...s });
  }
  return merged.slice(0, 80);
}

export function splitSentences(text) {
  const t = text.replace(/\n+/g, ' ').replace(/[•▪●◦·]\s*/g, '. ').replace(ABBR, (m) => m.replace('.', '․'));
  return t.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý0-9"«(\-–])/).map((s) => s.replace(/․/g, '.').trim()).filter((s) => s.length > 2);
}

// ---------- 2. Statistiche e frasi importanti ----------
function shorten(s, max = 170) {
  s = s.replace(/^[-–•\d.)\s]+(?=[A-ZÀ-Ý])/, '').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max); const k = Math.max(cut.lastIndexOf(','), cut.lastIndexOf(';'), cut.lastIndexOf(' ('));
  return (k > 70 ? cut.slice(0, k) : cut.slice(0, cut.lastIndexOf(' '))).trim() + '…';
}
const DEF = /(?<![\wÀ-ÿ])(è|sono|si definisce|si chiama|si chiamano|indica|indicano|rappresenta|consiste|detto|detta|ovvero|cioè|viene definito|prende il nome)(?![\wÀ-ÿ])/i;
const NUMUNIT = /(\d+(?:[.,]\d+)?)\s?(g\/L|mg\/L|g\/hL|mg\/kg|kg\/hL|kg|hL|°\s?C|°\s?Brix|°Babo|% ?vol|%|kJ\/kg|kJ|kW|mL|mg|giorni|ore|mesi|anni|m³|m3|L|g)(?![A-Za-z])/;

export function analyze(raw, { title = 'Il mio file', knowledge = [] } = {}) {
  const secs = buildSections(raw);
  const S = Math.max(1, secs.length);
  const stemTf = new Map(), stemDf = new Map(), surf = new Map();
  const sections = secs.map((s, i) => {
    const sents = splitSentences(s.text).filter((x) => x.split(' ').length >= 4);
    const seen = new Set();
    for (const se of sents) for (const w of content(se)) {
      const k = stem(w); stemTf.set(k, (stemTf.get(k) || 0) + 1); seen.add(k);
      const m = surf.get(k) || new Map(); m.set(w, (m.get(w) || 0) + 1); surf.set(k, m);
    }
    seen.forEach((k) => stemDf.set(k, (stemDf.get(k) || 0) + 1));
    return { id: i, title: s.title, text: s.text, sents };
  });
  const surfaceOf = (k) => { const m = surf.get(k); return m ? [...m.entries()].sort((a, b) => b[1] - a[1])[0][0] : k; };
  const w = (k) => (stemTf.get(k) || 0) * Math.log(1 + S / (stemDf.get(k) || 1));

  // punteggio frasi
  const scored = [];
  sections.forEach((sec) => sec.sents.forEach((se, j) => {
    const toks = content(se); if (!toks.length) return;
    const uniq = [...new Set(toks.map(stem))];
    let sc = uniq.reduce((a, k) => a + w(k), 0) / Math.sqrt(toks.length + 4);
    if (DEF.test(se)) sc *= 1.25; if (NUMUNIT.test(se)) sc *= 1.15; if (j === 0) sc *= 1.1;
    if (se.length > 260) sc *= 0.6; if (se.length < 40) sc *= 0.5; if (/\?$/.test(se)) sc *= 0.5;
    scored.push({ sec: sec.id, j, se, sc });
  }));
  const bySec = (id) => scored.filter((x) => x.sec === id);

  sections.forEach((sec) => {
    const top = bySec(sec.id).sort((a, b) => b.sc - a.sc).slice(0, sec.sents.length > 14 ? 5 : 4).sort((a, b) => a.j - b.j);
    sec.points = top.map((x) => shorten(x.se));
    if (!sec.title) {
      const ks = Object.entries(Object.fromEntries(content(sec.text).map(stem).map((k) => [k, w(k)]))).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => cap1(surfaceOf(k)));
      sec.title = ks.length ? ks.join(' e ') : 'Parte ' + (sec.id + 1);
    }
  });

  // riassunto globale: max 2 frasi per sezione
  const cnt = {}; const summary = scored.slice().sort((a, b) => b.sc - a.sc).filter((x) => (cnt[x.sec] = (cnt[x.sec] || 0) + 1) <= 2).slice(0, 8)
    .sort((a, b) => a.sec - b.sec || a.j - b.j).map((x) => shorten(x.se, 190));

  // termini chiave: unigrammi e bigrammi frequenti
  const cand = new Map();
  const add = (key, surface, score) => { const c = cand.get(key) || { surface: new Map(), score: 0, n: 0 }; c.n++; c.score += score; c.surface.set(surface, (c.surface.get(surface) || 0) + 1); cand.set(key, c); };
  sections.forEach((sec) => sec.sents.forEach((se) => {
    const words = tokens(se);
    for (let i = 0; i < words.length; i++) {
      const a = words[i]; if (a.length < 5 || STOP.has(a)) continue;
      add(stem(a), a, w(stem(a)) / Math.max(1, stemTf.get(stem(a)) || 1));
      const b = words[i + 1]; if (b && b.length >= 4 && !STOP.has(b)) add(stem(a) + ' ' + stem(b), a + ' ' + b, 0.6 * (w(stem(a)) + w(stem(b))) / Math.max(1, stemTf.get(stem(a)) || 1));
    }
  }));
  let terms = [...cand.entries()].filter(([k, c]) => c.n >= 2 && (k.includes(' ') ? c.n >= 2 : (stemDf.get(k) || 0) >= 1))
    .map(([k, c]) => ({ key: k, term: [...c.surface.entries()].sort((a, b) => b[1] - a[1])[0][0], count: c.n, score: c.score * (k.includes(' ') ? 1.3 : 1) * Math.log(1 + c.n) }))
    .sort((a, b) => b.score - a.score);
  const top = terms.slice(0, 60), kept = [];
  for (const t of top) {
    if (kept.length >= 28) break;
    // scarta la parola singola se quasi sempre compare dentro un'espressione più lunga (es. "solforosa" → "anidride solforosa")
    if (!t.key.includes(' ') && top.some((q) => q.key.includes(' ') && q.key.split(' ').includes(t.key) && q.count >= 0.6 * t.count)) continue;
    kept.push(t);
  }
  terms = kept;

  // definizioni
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const allSents = scored;
  terms.forEach((t) => {
    const re = new RegExp('\\b' + esc(t.term).replace(/ /g, '\\s+'), 'i');
    const hits = allSents.filter((x) => re.test(x.se));
    const d = hits.find((x) => new RegExp('^\\W*(?:(?:il|lo|la|l\'|i|gli|le|un|uno|una)\\s*)?' + esc(t.term) + '\\b.{0,40}' + DEF.source, 'i').test(x.se)) || hits.find((x) => DEF.test(x.se) && re.test(x.se.slice(0, 80))) || hits.sort((a, b) => b.sc - a.sc)[0];
    t.def = d ? shorten(d.se, 200) : ''; t.sec = d ? d.sec : 0;
  });
  terms = terms.filter((t) => t.def);

  // dati numerici
  const numbers = [];
  allSents.forEach((x) => { const m = x.se.match(NUMUNIT); if (m && x.se.length < 230) numbers.push({ sec: x.sec, se: x.se, value: m[1], unit: m[2], full: m[0] }); });

  // flashcard
  const cards = terms.slice(0, 30).map((t) => ({ front: cap1(t.term), back: t.def, sec: t.sec }));

  // quiz a completamento
  const quiz = []; const termList = terms.map((t) => t.term);
  const rnd = (n) => Math.floor(Math.random() * n);
  const pickDist = (correct, sentence, sec) => {
    const pool = terms.filter((t) => t.term !== correct && stem(t.term.split(' ')[0]) !== stem(correct.split(' ')[0]) && !new RegExp('\\b' + esc(t.term) + '\\b', 'i').test(sentence));
    pool.sort((a, b) => (a.sec === sec ? -1 : 0) - (b.sec === sec ? -1 : 0) || Math.random() - 0.5);
    return pool.slice(0, 3).map((t) => t.term);
  };
  const usedSent = new Set();
  sections.forEach((sec) => {
    const pool = bySec(sec.id).filter((x) => x.se.length >= 50 && x.se.length <= 210 && !usedSent.has(x.se)).sort((a, b) => b.sc - a.sc);
    let made = 0;
    for (const x of pool) {
      if (made >= 2) break;
      const t = terms.filter((q) => new RegExp('\\b' + esc(q.term) + '\\b', 'i').test(x.se)).sort((a, b) => b.term.length - a.term.length)[0];
      if (!t) continue;
      const d = pickDist(t.term, x.se, sec.id); if (d.length < 3) continue;
      const re = new RegExp('\\b' + esc(t.term).replace(/ /g, '\\s+') + '\\b', 'i');
      const ans = (x.se.match(re) || [t.term])[0];
      quiz.push({ id: 'u' + quiz.length, sec: sec.id, q: 'Completa la frase: ' + x.se.replace(re, '_____'), o: [ans.toLowerCase(), ...d], a: 0, why: 'Dal tuo file: «' + x.se + '»', kind: 'term' });
      usedSent.add(x.se); made++;
    }
  });
  numbers.filter((n) => n.se.length >= 40).slice(0, 12).forEach((n) => {
    const v = parseFloat(n.value.replace(',', '.')); if (!Number.isFinite(v) || v === 0) return;
    const dec = (n.value.split(/[.,]/)[1] || '').length, f = (x) => x.toLocaleString('it-IT', { maximumFractionDigits: Math.max(dec, 1), minimumFractionDigits: dec });
    const alts = [...new Set([v * 2, v / 2, v + (v >= 10 ? 10 : 1), v * 10, v / 10].map((x) => +x.toFixed(Math.max(dec, 1))))].filter((x) => x !== v && x > 0).slice(0, 3);
    if (alts.length < 3) return;
    const re = new RegExp(esc(n.value) + '\\s?' + esc(n.unit).replace(/\s/g, '\\s?'));
    quiz.push({ id: 'u' + quiz.length, sec: n.sec, q: 'Quale valore completa la frase? ' + n.se.replace(re, '_____ ' + n.unit.replace(/\s/g, '')), o: [f(v) + ' ' + n.unit.replace(/\s/g, ''), ...alts.map((x) => f(x) + ' ' + n.unit.replace(/\s/g, ''))], a: 0, why: 'Dal tuo file: «' + n.se + '»', kind: 'num' });
  });

  // collegamenti agli argomenti dell'app
  const docStems = new Map([...stemTf.entries()]);
  const links = knowledge.map((t) => {
    const txt = [t.title, t.summary, ...(t.points || []).map((p) => p.t), ...(t.glossary || []).map((g) => g.t + ' ' + g.d)].join(' ');
    const ks = new Set(content(txt).map(stem)); let sc = 0; const hit = [];
    ks.forEach((k) => { const n = docStems.get(k); if (n) { sc += Math.log(1 + n) * Math.log(1 + S / (stemDf.get(k) || 1)); if (n >= 2) hit.push(surfaceOf(k)); } });
    return { id: t.id, score: sc / Math.sqrt(ks.size + 5), hit: hit.slice(0, 5) };
  }).filter((l) => l.score > 0.55).sort((a, b) => b.score - a.score).slice(0, 5);

  const words = raw.replace(/\u0001/g, '').split(/\s+/).filter(Boolean).length;
  return {
    v: 1, title, created: Date.now(), stats: { words, sections: sections.length, terms: terms.length, quiz: quiz.length },
    summary, terms, numbers: numbers.slice(0, 30), cards, quiz, links,
    sections: sections.map((s) => ({ id: s.id, title: s.title, points: s.points, text: s.text, kws: terms.filter((t) => t.sec === s.id).slice(0, 4).map((t) => t.term) })),
  };
}

// ---------- 3. Ricerca nel file ----------
export function search(an, query, limit = 6) {
  const qs = [...new Set(content(query).map(stem))]; if (!qs.length) return [];
  const df = new Map(); const rows = [];
  an.sections.forEach((s) => splitSentences(s.text).forEach((se) => { const st = new Set(content(se).map(stem)); rows.push({ s, se, st }); st.forEach((k) => df.set(k, (df.get(k) || 0) + 1)); }));
  const N = rows.length || 1;
  return rows.map((r) => ({ ...r, sc: qs.reduce((a, k) => a + (r.st.has(k) ? Math.log(1 + N / (df.get(k) || 1)) : 0), 0) }))
    .filter((r) => r.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, limit).map((r) => ({ sec: r.s.id, secTitle: r.s.title, se: r.se, sc: r.sc }));
}
