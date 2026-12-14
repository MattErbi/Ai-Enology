// "Il mio file": carichi un PDF/DOCX/PPTX/TXT e l'app costruisce riassunto, mappa,
// flashcard, quiz e collegamenti attorno al tuo materiale. Tutto resta sul dispositivo.
import { analyze, search } from './analyze.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);

// ---------- Archivio locale (IndexedDB) ----------
const db = () => new Promise((res, rej) => {
  const r = indexedDB.open('aie-docs', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('docs', mode); const out = fn(t.objectStore('docs')); t.oncomplete = () => res(out.result); t.onerror = () => rej(t.error); }); };
export const listDocs = () => tx('readonly', (s) => s.getAll()).then((a) => a.sort((x, y) => y.created - x.created));
export const getDoc = (id) => tx('readonly', (s) => s.get(id));
export const saveDoc = (d) => tx('readwrite', (s) => s.put(d));
export const deleteDoc = (id) => tx('readwrite', (s) => s.delete(id));

const prog = (id) => JSON.parse(localStorage.getItem('aie.mio.' + id) || '{"known":[],"quiz":{"ok":0,"tot":0}}');
const saveProg = (id, p) => localStorage.setItem('aie.mio.' + id, JSON.stringify(p));

// ---------- Elenco e caricamento ----------
export async function renderList(ctx) {
  const { view, $, TOPICS } = ctx;
  const docs = await listDocs().catch(() => []);
  view.innerHTML = `<h1>📄 Il mio file</h1>
    <p>Carica il materiale che devi studiare: l'app lo legge e <b>costruisce lo studio attorno a quel file</b> (riassunto, mappa, flashcard, quiz, ricerca e collegamenti a esercizi e 3D).</p>
    <div class="card dropzone" id="dz" tabindex="0" role="button" aria-label="Scegli un file da caricare">
      <span class="big" aria-hidden="true">📥</span>
      <h2 style="margin:.2rem 0">Scegli o trascina un file</h2>
      <p>PDF, Word (.docx), PowerPoint (.pptx), testo (.txt, .md, .html)</p>
      <input type="file" id="fi" accept=".pdf,.docx,.pptx,.txt,.md,.markdown,.html,.htm,application/pdf" hidden>
      <button class="btn primary" id="pick" type="button">📂 Scegli file</button>
    </div>
    <div id="status" aria-live="polite"></div>
    <details class="more"><summary>✍️ Oppure incolla un testo</summary>
      <label for="paste" class="sr-only">Testo da studiare</label>
      <textarea id="paste" rows="6" placeholder="Incolla qui appunti o un capitolo…"></textarea>
      <div class="row"><input type="text" id="ptitle" placeholder="Titolo (facoltativo)" aria-label="Titolo"><button class="btn" id="pgo" type="button">Crea il percorso di studio</button></div>
    </details>
    <div class="row"><button class="btn small ghost" id="demo" type="button">🧪 Prova con un esempio</button></div>
    <p class="note">🔒 Il file <b>non viene inviato a nessuno</b>: viene letto sul tuo dispositivo e solo il risultato resta salvato qui. Funziona offline. L'app <b>non inventa nulla</b>: sceglie le frasi più importanti <i>del tuo testo</i>. I PDF scansionati (immagini) non contengono testo leggibile.</p>
    <h2>I tuoi file</h2>
    <div class="grid" id="docs">${docs.length ? docs.map((d) => `<div class="card"><h3>${esc(d.title)}</h3><p>${d.stats.words.toLocaleString('it-IT')} parole · ${d.stats.sections} sezioni · ${d.stats.quiz} domande</p><div class="row"><a class="btn small primary" href="#/mio/${d.id}">Studia</a><button class="btn small ghost" data-del="${d.id}" aria-label="Elimina ${esc(d.title)}">🗑 Elimina</button></div></div>`).join('') : '<p>Nessun file ancora. Carica il primo!</p>'}</div>`;

  const status = (h) => ($('#status').innerHTML = h);
  const finish = async (raw, title) => {
    if (raw.replace(/[\s\u0001]/g, '').length < 200) throw new Error('Non trovo abbastanza testo. Se è un PDF scansionato, serve una versione con testo selezionabile.');
    status('<p class="note">🧠 Sto analizzando il testo…</p>');
    await new Promise((r) => setTimeout(r, 30));
    const an = analyze(raw, { title, knowledge: TOPICS });
    an.id = Date.now().toString(36); await saveDoc(an);
    location.hash = '#/mio/' + an.id;
  };
  const handle = async (file) => {
    try {
      status('<p class="note">📖 Leggo il file… <span id="pp"></span></p>');
      const { readFile } = await import('../vendor/docparse.js');
      const raw = await readFile(file, (n, t) => { const e = $('#pp'); if (e) e.textContent = `pagina ${n} di ${t}`; });
      await finish(raw, file.name.replace(/\.[^.]+$/, ''));
    } catch (e) { console.error(e); status(`<p class="note warn">⚠️ ${esc(e.message || e)}</p>`); }
  };
  const fi = $('#fi'), dz = $('#dz');
  $('#pick').addEventListener('click', (e) => { e.stopPropagation(); fi.click(); });
  dz.addEventListener('click', () => fi.click());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } });
  fi.addEventListener('change', () => fi.files[0] && handle(fi.files[0]));
  ['dragover', 'dragenter'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.style.borderColor = 'var(--accent)'; }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, () => { dz.style.borderColor = ''; }));
  dz.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handle(f); });
  $('#pgo').addEventListener('click', () => finish($('#paste').value.replace(/^#{1,4}\s*/gm, (m) => m), $('#ptitle').value.trim() || 'Appunti').catch((e) => status(`<p class="note warn">⚠️ ${esc(e.message)}</p>`)));
  $('#demo').addEventListener('click', async () => {
    try { const t = await (await fetch('demo/dispensa-esempio.txt')).text(); const { readFile } = await import('../vendor/docparse.js'); await finish(await readFile(new File([t], 'esempio.md', { type: 'text/markdown' })), 'Dispensa di esempio'); }
    catch (e) { status(`<p class="note warn">⚠️ ${esc(e.message)}</p>`); }
  });
  view.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => { if (confirm('Eliminare questo file dall\'app?')) { await deleteDoc(b.dataset.del); localStorage.removeItem('aie.mio.' + b.dataset.del); renderList(ctx); } }));
}

// ---------- Pagina del documento ----------
export async function renderDoc(ctx, id) {
  const { view, $, $$, speak, stopSpeak, canSpeak, TOPICS, MODELS, setCleanup } = ctx;
  const an = await getDoc(id);
  if (!an) { view.innerHTML = '<h1>File non trovato</h1><a class="btn primary" href="#/mio">Torna ai tuoi file</a>'; return; }
  const P = prog(id);
  let tab = sessionStorage.getItem('aie.tab') || 'riassunto';
  let detail = localStorage.getItem('aie.detail') || 'normale';
  const tabs = [['riassunto', '📝 Riassunto'], ['sezioni', '📚 Sezioni'], ['mappa', '🗺️ Mappa'], ['flash', '🃏 Flashcard'], ['quiz', '✅ Quiz'], ['cerca', '🔎 Cerca'], ['collega', '🔗 Collega']];
  view.innerHTML = `<p class="crumb"><a href="#/mio">Il mio file</a></p><h1 id="dt">${esc(an.title)}</h1>
    <p class="tag">${an.stats.words.toLocaleString('it-IT')} parole</p> <p style="margin:.4rem 0">Il tuo percorso: <b>1</b> leggi il riassunto → <b>2</b> guarda la mappa → <b>3</b> flashcard → <b>4</b> quiz.</p>
    <div class="tabsmall" role="tablist" aria-label="Strumenti di studio">${tabs.map(([k, l]) => `<button class="chip" role="tab" data-t="${k}">${l}</button>`).join('')}</div>
    <div id="pane" role="tabpanel"></div>`;
  const pane = $('#pane');
  const listen = (txt, idn) => (canSpeak() ? `<button class="btn small listen" data-speak id="${idn}" data-text="${esc(txt)}">🔊 Ascolta</button>` : '');
  const bindListen = () => $$('[data-text]', pane).forEach((b) => b.addEventListener('click', () => speak(b.dataset.text, b)));
  const hl = (text) => { let t = esc(text); an.terms.slice(0, 20).forEach((k) => { t = t.replace(new RegExp('(?<![\\wÀ-ÿ])(' + reEsc(esc(k.term)) + ')(?![\\wÀ-ÿ])', 'gi'), '<mark>$1</mark>'); }); return t; };
  const n = (arr) => (detail === 'essenziale' ? arr.slice(0, 2) : arr);

  const views = {
    riassunto() {
      const all = an.summary.join(' ');
      pane.innerHTML = `<h2>In breve</h2>${listen(an.title + '. ' + all, 'sp1')}<ul class="points">${an.summary.map((s) => `<li><span class="pi" aria-hidden="true">📌</span><span>${esc(s)}</span></li>`).join('')}</ul>
        <h2>Parole chiave</h2><div class="gloss">${an.terms.slice(0, 14).map((t) => `<details><summary>${esc(t.term)}</summary><p>${esc(t.def)}</p></details>`).join('')}</div>
        ${an.numbers.length ? `<h2>Numeri da ricordare</h2><div class="row">${an.numbers.slice(0, 10).map((x) => `<span class="chip" title="${esc(x.se)}"><span class="num">${esc(x.value)}</span> ${esc(x.unit)}</span>`).join('')}</div><p class="caption" style="font-size:.85rem;color:var(--muted)">Tocca "Sezioni" per vedere dove compaiono.</p>` : ''}
        <div class="row" style="margin-top:1rem"><button class="btn small" id="dl">⬇️ Scarica il riassunto (.md)</button></div>`;
      $('#dl').addEventListener('click', () => {
        const md = `# ${an.title}\n\n## In breve\n${an.summary.map((s) => '- ' + s).join('\n')}\n\n` + an.sections.map((s) => `## ${s.title}\n${s.points.map((p) => '- ' + p).join('\n')}`).join('\n\n') + `\n\n## Parole chiave\n${an.terms.map((t) => `- **${t.term}**: ${t.def}`).join('\n')}\n`;
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = an.title.replace(/[^\w\- ]+/g, '') + '-riassunto.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
    },
    sezioni() {
      pane.innerHTML = `<div class="row" role="group" aria-label="Livello di dettaglio"><span>Dettaglio:</span>${[['essenziale', 'Essenziale'], ['normale', 'Normale'], ['completo', 'Completo']].map(([k, l]) => `<button class="chip" data-d="${k}" aria-pressed="${detail === k}">${l}</button>`).join('')}</div>
        ${an.sections.map((s) => `<section class="card" style="margin:.8rem 0" id="s${s.id}"><h2 style="margin-top:0">${esc(s.title)}</h2>${listen(s.title + '. ' + n(s.points).join(' '), 'sp-s' + s.id)}
          <ul class="points">${n(s.points).map((p) => `<li><span class="pi" aria-hidden="true">▸</span><span>${hl(p)}</span></li>`).join('')}</ul>
          ${detail === 'completo' ? `<details class="more" open><summary>Testo originale</summary><p>${hl(s.text).replace(/\n/g, '<br>')}</p></details>` : ''}</section>`).join('')}`;
      $$('[data-d]', pane).forEach((b) => b.addEventListener('click', () => { detail = b.dataset.d; localStorage.setItem('aie.detail', detail); views.sezioni(); }));
      bindListen();
    },
    mappa() {
      const colors = ['#7b2d3b', '#3f6b4f', '#b9791f', '#2f6f9f', '#7a4f9a', '#a8402b', '#2f7a7a', '#6b6b2f'];
      pane.innerHTML = `<div class="mm"><div class="mm-root">${esc(an.title)}</div><div class="mm-branches">${an.sections.map((s, i) => `<a class="mm-b" href="#" data-go="${s.id}" style="--c:${colors[i % colors.length]}"><b>${esc(s.title)}</b><span class="mm-k">${(s.kws.length ? s.kws : s.points.slice(0, 1)).map((k) => `<i>${esc(k.length > 40 ? k.slice(0, 38) + '…' : k)}</i>`).join('')}</span></a>`).join('')}</div></div>
        <p class="caption" style="color:var(--muted);font-size:.88rem">Tocca un ramo per andare alla sezione.</p>`;
      $$('[data-go]', pane).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show('sezioni'); setTimeout(() => $('#s' + a.dataset.go)?.scrollIntoView({ block: 'start' }), 50); }));
    },
    flash() {
      let queue = shuffle(an.cards.map((c, i) => ({ ...c, i })).filter((c) => !P.known.includes(c.i))); if (!queue.length) queue = shuffle(an.cards.map((c, i) => ({ ...c, i })));
      let flipped = false;
      const draw = () => {
        const left = an.cards.length - P.known.length;
        if (!an.cards.length) { pane.innerHTML = '<p>Il testo non contiene abbastanza definizioni per creare flashcard.</p>'; return; }
        const c = queue[0];
        pane.innerHTML = `<p>Le sai? <span class="tag">${P.known.length} sapute · ${Math.max(0, left)} da ripassare</span></p>
          <button class="flash card" id="fc" aria-live="polite">${flipped ? `<small>Definizione</small><span>${esc(c.back)}</span>` : `<small>Parola</small><strong>${esc(c.front)}</strong>`}</button>
          <div class="row" style="margin-top:.8rem"><button class="btn" id="fl">${flipped ? '↩️ Mostra la parola' : '👀 Mostra la definizione'}</button>${canSpeak() ? `<button class="btn small listen" data-speak id="spf" data-text="${esc(c.front + '. ' + c.back)}">🔊 Ascolta</button>` : ''}</div>
          ${flipped ? `<div class="row" style="margin-top:.8rem"><button class="btn primary" id="ok">✔ Lo so</button><button class="btn" id="no">🔁 Da ripassare</button></div>` : ''}`;
        $('#fc').addEventListener('click', () => { flipped = !flipped; draw(); }); $('#fl').addEventListener('click', () => { flipped = !flipped; draw(); });
        $('#ok')?.addEventListener('click', () => { if (!P.known.includes(c.i)) P.known.push(c.i); saveProg(id, P); queue.shift(); if (!queue.length) queue = shuffle(an.cards.map((x, i) => ({ ...x, i })).filter((x) => !P.known.includes(x.i))); flipped = false; if (!queue.length) { pane.innerHTML = '<h2>Le sai tutte! 🎉</h2><button class="btn" id="rs">Ricomincia</button>'; $('#rs').addEventListener('click', () => { P.known = []; saveProg(id, P); views.flash(); }); return; } draw(); });
        $('#no')?.addEventListener('click', () => { queue.push(queue.shift()); flipped = false; draw(); });
        bindListen();
      };
      draw();
    },
    quiz() {
      const qs = shuffle(an.quiz).slice(0, 8);
      if (!qs.length) { pane.innerHTML = '<p>Il testo è troppo breve o poco ripetitivo per creare domande. Prova con un capitolo più lungo.</p>'; return; }
      let i = 0, score = 0; const marks = [];
      const draw = () => {
        if (i >= qs.length) { P.quiz.ok += score; P.quiz.tot += qs.length; saveProg(id, P); pane.innerHTML = `<h2>Fatto! 🎉</h2><p class="answer">Risposte giuste: <span class="num">${score}</span> su <span class="num">${qs.length}</span></p><button class="btn primary" id="again">🔁 Altre domande</button>`; $('#again').addEventListener('click', () => views.quiz()); return; }
        const q = qs[i], order = shuffle(q.o.map((t, k) => ({ t, k })));
        pane.innerHTML = `<p>Domanda ${i + 1} di ${qs.length}</p><div class="dots" aria-hidden="true">${qs.map((_, k) => `<i class="${marks[k] || (k === i ? 'cur' : '')}"></i>`).join('')}</div><p class="quiz-q" id="qq">${esc(q.q)}</p>${listen(q.q.replace(/_____/g, 'spazio vuoto'), 'spq')}
          <div class="opts" role="group" aria-labelledby="qq">${order.map((o) => `<button class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
        bindListen();
        $$('.opt', pane).forEach((b) => b.addEventListener('click', () => {
          stopSpeak(); const ok = +b.dataset.k === q.a;
          $$('.opt', pane).forEach((x) => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
          if (ok) score++; marks[i] = ok ? 'ok' : 'no';
          $('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? '✔ Giusto!' : 'Quasi: la risposta giusta è evidenziata.'}</div><p>${esc(q.why)}</p><button class="btn primary" id="go">${i + 1 >= qs.length ? 'Vedi il risultato' : 'Avanti ➜'}</button>`;
          $('#go').focus(); $('#go').addEventListener('click', () => { i++; draw(); });
        }));
      };
      draw();
    },
    cerca() {
      pane.innerHTML = `<form id="sf" class="row" role="search"><label for="q" class="sr-only">Cerca nel tuo file</label><input type="text" id="q" style="width:min(100%,22rem)" placeholder="Es. quanto zucchero serve per 1 grado?"><button class="btn primary">🔎 Cerca</button></form><div id="res" aria-live="polite"></div>
        <p class="caption" style="color:var(--muted);font-size:.88rem">La ricerca trova le frasi del tuo file più vicine alla domanda. Non genera risposte nuove.</p>`;
      $('#sf').addEventListener('submit', (e) => { e.preventDefault(); const r = search(an, $('#q').value);
        $('#res').innerHTML = r.length ? r.map((x) => `<div class="card" style="margin:.6rem 0"><span class="tag">${esc(x.secTitle)}</span><p style="color:var(--text)">${hl(x.se)}</p>${listen(x.se, 'sp' + Math.random().toString(36).slice(2, 6))}</div>`).join('') : '<p>Nessun risultato. Prova con altre parole.</p>'; bindListen(); });
    },
    collega() {
      const items = an.links.map((l) => ({ ...l, t: TOPICS.find((x) => x.id === l.id) })).filter((l) => l.t);
      pane.innerHTML = items.length ? `<p>Dal tuo file ho riconosciuto questi argomenti dell'app. Usali per vedere, provare e ripassare:</p>${items.map((l) => { const m = l.t.model && MODELS.find((x) => x.id === l.t.model); return `<div class="card" style="margin:.8rem 0"><h3>${l.t.icon} ${esc(l.t.title)}</h3><p>Parole in comune: ${l.hit.map(esc).join(', ') || '—'}</p><div class="row"><a class="btn small" href="#/argomento/${l.t.id}">📖 Spiegazione</a>${l.t.exercise ? `<a class="btn small" href="#/esercizi/${l.t.exercise}">🧮 Esercizio</a>` : ''}${m ? `<a class="btn small" href="#/3d/${m.id}">🧊 ${esc(m.title)}</a>` : ''}${l.t.quiz ? `<a class="btn small" href="#/quiz/${l.t.id}">✅ Quiz</a>` : ''}</div></div>`; }).join('')}` : '<p>Non ho trovato argomenti dell\'app collegati a questo file: per ora strumenti come riassunto, flashcard e quiz usano solo il tuo testo.</p>';
    },
  };
  const show = (k) => { stopSpeak(); tab = k; sessionStorage.setItem('aie.tab', k); $$('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === k))); views[k](); if (k === 'riassunto') bindListen(); };
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => show(b.dataset.t)));
  show(views[tab] ? tab : 'riassunto');
  setCleanup(() => stopSpeak());
}
