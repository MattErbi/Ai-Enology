import { TOPICS, AREAS, MODELS, SOURCES } from './content.js';
import { EXERCISES, byId, checkAnswer, parseNum, fmt } from './exercises.js';
import { QUIZ } from './quiz.js';
import { mountViz } from './viz.js';
import { initA11y, speak, stopSpeak, canSpeak, settings, onSettings } from './a11y.js';

const view = document.getElementById('view');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const topic = (id) => TOPICS.find((t) => t.id === id);
const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// ---------- Progressi (solo sul dispositivo) ----------
const PKEY = 'aie.progress';
const progress = JSON.parse(localStorage.getItem(PKEY) || '{"ex":{},"quiz":{"ok":0,"tot":0},"seen":{}}');
const saveP = () => localStorage.setItem(PKEY, JSON.stringify(progress));

let cleanup = null;
const setCleanup = (fn) => { cleanup = fn; };

// ---------- Router ----------
const routes = [
  [/^\/?$/, home],
  [/^\/argomenti$/, topicsList],
  [/^\/argomento\/([\w-]+)$/, topicPage],
  [/^\/esercizi$/, exercisesList],
  [/^\/esercizi\/([\w-]+)$/, exercisePage],
  [/^\/3d$/, modelsList],
  [/^\/3d\/([\w-]+)$/, modelPage],
  [/^\/quiz(?:\/([\w-]+))?$/, quizPage],
  [/^\/info$/, infoPage],
  [/^\/mio$/, myList],
  [/^\/mio\/([\w-]+)$/, myDoc],
];

async function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  stopSpeak();
  const path = location.hash.replace(/^#/, '') || '/';
  let fn = null, args = [];
  for (const [re, f] of routes) { const m = path.match(re); if (m) { fn = f; args = m.slice(1); break; } }
  const section = path.split('/')[1] || 'home';
  const nav = { '': 'home', argomenti: 'argomenti', argomento: 'argomenti', esercizi: 'esercizi', '3d': '3d', quiz: 'quiz', info: 'info', mio: 'mio' }[section] || 'home';
  $$('.tabs a').forEach((a) => (a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  try { await (fn || notFound)(...args); } catch (e) { console.error(e); view.innerHTML = `<div class="card"><h1>Ops, qualcosa non va</h1><p>${e.message}</p><a class="btn" href="#/">Torna alla home</a></div>`; }
  view.focus({ preventScroll: true });
  scrollTo(0, 0);
  document.title = (view.querySelector('h1')?.textContent || 'Ai-Enology') + ' · Ai-Enology';
}
addEventListener('hashchange', route);

function notFound() { view.innerHTML = '<h1>Pagina non trovata</h1><a class="btn primary" href="#/">Torna alla home</a>'; }

// ---------- Home ----------
function home() {
  const exDone = Object.values(progress.ex).reduce((s, x) => s + x.ok, 0);
  const seen = Object.keys(progress.seen).length;
  view.innerHTML = `
    <section class="hero">
      <h1>Studia enologia, un passo alla volta 🍇</h1>
      <p>Spiegazioni brevi, immagini, modelli 3D ed esercizi in cui i calcoli ti aiuta a fare l'app. Pensata per studenti di Viticoltura ed Enologia, anche con dislessia o discalculia.</p>
      <div class="row"><a class="btn primary" href="#/mio">📄 Carica il tuo file</a><a class="btn" href="#/argomenti">📖 Argomenti pronti</a><a class="btn" href="#/esercizi">🧮 Esercizi</a></div>
    </section>
    <h2>Come ti aiuta</h2>
    <div class="grid">
      <a class="card" href="#/mio"><span class="big">📄</span><h3>Parti dal tuo file</h3><p>Carica un PDF o una dispensa: l'app crea riassunto, mappa, flashcard e quiz dal TUO materiale.</p></a>
      <div class="card"><span class="big">✂️</span><h3>Poche parole</h3><p>Ogni argomento ha 4–6 punti chiave con un'icona. I dettagli sono nascosti: li apri solo se vuoi.</p></div>
      <div class="card"><span class="big">🔊</span><h3>Ascolta</h3><p>Il pulsante "Ascolta" legge ad alta voce spiegazioni e passaggi.</p></div>
      <div class="card"><span class="big">🧊</span><h3>Vedi in 3D</h3><p>Ruota grappolo, acino, tino e botte con il dito o il mouse.</p></div>
      <div class="card"><span class="big">🧮</span><h3>Calcoli senza ansia</h3><p>Ogni esercizio mostra idea, formula e numeri colorati, un passaggio alla volta. Il calcolo lo fa l'app.</p></div>
    </div>
    <h2>I tuoi progressi</h2>
    <div class="progress">
      <div class="card"><strong>${seen}/${TOPICS.length}</strong>argomenti visti</div>
      <div class="card"><strong>${exDone}</strong>esercizi giusti</div>
      <div class="card"><strong>${progress.quiz.ok}/${progress.quiz.tot}</strong>risposte quiz giuste</div>
    </div>
    <p class="note" style="margin-top:1rem">📚 I contenuti attuali sono una base di partenza di carattere generale. Il materiale ufficiale del corso (PDF, dispense) verrà aggiunto presto.</p>`;
}

// ---------- Elenco argomenti ----------
function topicsList() {
  let filter = 'tutti';
  const draw = () => {
    const list = TOPICS.filter((t) => filter === 'tutti' || t.area === filter);
    $('#tl').innerHTML = list.map((t) => `<a class="card" href="#/argomento/${t.id}"><span class="big" aria-hidden="true">${t.icon}</span><h3>${t.title}</h3><p>${t.summary}</p><span class="tag">${AREAS.find((a) => a.id === t.area).label}</span> ${progress.seen[t.id] ? '<span class="tag">✔ visto</span>' : ''}</a>`).join('');
    $$('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
  };
  view.innerHTML = `<h1>Argomenti</h1><div class="row" role="group" aria-label="Filtra per area"><button class="chip" data-f="tutti">Tutti</button>${AREAS.map((a) => `<button class="chip" data-f="${a.id}">${a.icon} ${a.label}</button>`).join('')}</div><div class="grid" id="tl" style="margin-top:1rem"></div>`;
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; draw(); }));
  draw();
}

// ---------- Pagina argomento ----------
function topicPage(id) {
  const t = topic(id); if (!t) return notFound();
  progress.seen[id] = true; saveP();
  const area = AREAS.find((a) => a.id === t.area);
  const speakText = `${t.title}. ${t.summary}. ` + t.points.map((p) => p.t).join('. ');
  view.innerHTML = `
    <p class="crumb"><a href="#/argomenti">Argomenti</a> › ${area.label}</p>
    <h1>${t.icon} ${t.title}</h1>
    <p>${t.summary}</p>
    ${canSpeak() ? `<button class="btn listen" data-speak id="sp">🔊 Ascolta</button>` : ''}
    <h2>In breve</h2>
    <ul class="points">${t.points.map((p) => `<li><span class="pi" aria-hidden="true">${p.i}</span><span>${p.t}</span></li>`).join('')}</ul>
    ${t.viz ? `<h2>Guarda</h2><div class="viz" id="viz"></div>` : ''}
    <details class="more" ${settings.short ? '' : 'open'} id="more"><summary>Più dettagli</summary>${t.details}</details>
    ${t.glossary ? `<h2>Parole chiave</h2><div class="gloss">${t.glossary.map((g) => `<details><summary>${g.t}</summary><p>${g.d}</p></details>`).join('')}</div>` : ''}
    <h2>Vai avanti</h2>
    <div class="row">
      ${t.model ? `<a class="btn" href="#/3d/${t.model}">🧊 Vedi in 3D</a>` : ''}
      ${t.exercise ? `<a class="btn" href="#/esercizi/${t.exercise}">🧮 Esercizio</a>` : ''}
      ${t.quiz ? `<a class="btn" href="#/quiz/${t.id}">✅ Quiz su questo argomento</a>` : ''}
    </div>`;
  if (t.viz) mountViz(t.viz, $('#viz'));
  const sp = $('#sp'); if (sp) sp.addEventListener('click', () => speak(speakText, sp));
  const off = onSettings((s) => { const d = $('#more'); if (d) d.open = !s.short; });
  setCleanup(off);
}

// ---------- Esercizi ----------
function exercisesList() {
  view.innerHTML = `<h1>Esercizi</h1><p>Scegli un tipo di problema. Troverai un <b>allenamento</b> con problemi casuali e un <b>calcolatore guidato</b> dove inserisci i tuoi numeri e vedi tutti i passaggi.</p>
    <div class="grid">${EXERCISES.map((e) => {
      const p = progress.ex[e.id]; return `<a class="card" href="#/esercizi/${e.id}"><span class="big" aria-hidden="true">${e.icon}</span><h3>${e.title}</h3><p>${e.short}</p>${p ? `<span class="tag">✔ ${p.ok} giusti su ${p.tot}</span>` : ''}</a>`;
    }).join('')}</div>`;
}

function stepsHtml(steps) {
  return `<ol class="steps">${steps.map((s, i) => `<li class="step" data-i="${i}"><h4>${s.t}</h4><p>${s.w}</p><div class="formula">${s.f}</div>${s.r ? `<p class="result">${s.r}</p>` : ''}</li>`).join('')}</ol>`;
}
const stepsSpeak = (sol) => sol.steps.map((s, i) => `Passaggio ${i + 1}. ${s.t}. ${strip(s.w)}. ${strip(s.f)}. ${s.r ? strip(s.r) : ''}`).join(' ');

function exercisePage(id) {
  const ex = byId(id); if (!ex) return notFound();
  let mode = 'allena', cur = null, revealed = false, vals = {};
  ex.fields.forEach((f) => (vals[f.k] = f.def));
  const tp = topic(ex.topic);

  view.innerHTML = `<p class="crumb"><a href="#/esercizi">Esercizi</a></p><h1>${ex.icon} ${ex.title}</h1>
    ${tp ? `<p><a href="#/argomento/${tp.id}">📖 Rileggi la spiegazione: ${tp.title}</a></p>` : ''}
    <div class="tabsmall" role="group" aria-label="Modalità"><button class="chip" data-m="allena">🎯 Allenati</button><button class="chip" data-m="calc">🧮 Calcolatore guidato</button></div>
    <div id="body"></div>`;
  const body = $('#body');
  const setMode = (m) => { mode = m; $$('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); m === 'allena' ? drawTrain() : drawCalc(); };
  $$('[data-m]').forEach((b) => b.addEventListener('click', () => { stopSpeak(); setMode(b.dataset.m); }));

  function solutionBlock(sol, withListen = true) {
    if (sol.error) return `<div class="note warn">${sol.error}</div>`;
    return `${sol.visual || ''}${withListen && canSpeak() ? `<button class="btn small listen" data-speak id="sp">🔊 Ascolta i passaggi</button>` : ''}
      <div class="row" style="margin:.4rem 0"><button class="btn small" id="next">Mostra il prossimo passaggio</button><button class="btn small ghost" id="all">Mostra tutto</button></div>
      <div id="steps">${stepsHtml(sol.steps)}</div>
      <p class="answer" id="final">Risposta: <span class="num">${fmt(sol.answer, sol.dec)}</span> ${sol.unit}</p>${sol.note ? `<p class="note">${sol.note}</p>` : ''}`;
  }
  function bindSteps(sol, startAll) {
    const steps = $$('.step', body); let shown = startAll ? steps.length : 0;
    const upd = () => { steps.forEach((s, i) => (s.hidden = i >= shown)); const f = $('#final'); if (f) f.hidden = shown < steps.length; const n = $('#next'); if (n) { n.disabled = shown >= steps.length; n.textContent = shown === 0 ? 'Mostra il primo passaggio' : 'Mostra il prossimo passaggio'; } };
    $('#next')?.addEventListener('click', () => { shown++; upd(); });
    $('#all')?.addEventListener('click', () => { shown = steps.length; upd(); });
    const sp = $('#sp'); sp?.addEventListener('click', () => speak(stepsSpeak(sol) + ` Risposta: ${fmt(sol.answer, sol.dec)} ${sol.unit}.`, sp));
    upd();
  }

  function drawTrain() {
    if (!cur) cur = ex.gen();
    const sol = ex.solve(cur);
    body.innerHTML = `<div class="card"><p id="q" style="font-size:1.1rem">${ex.text(cur)}</p>
      ${canSpeak() ? '<button class="btn small listen" data-speak id="spq">🔊 Leggi il testo</button>' : ''}
      <form id="f" class="row" autocomplete="off"><label for="ans" class="sr-only">La tua risposta</label><input id="ans" type="text" inputmode="decimal" placeholder="Risposta" aria-describedby="fb"> <span>${sol.unit || ''}</span><button class="btn primary">Controlla</button></form>
      <div id="fb" aria-live="polite"></div>
      <div class="row"><button class="btn small ghost" id="show">👀 Mostra i passaggi</button><button class="btn small ghost" id="new">🔄 Nuovo problema</button></div></div><div id="sol" style="margin-top:1rem"></div>`;
    $('#spq')?.addEventListener('click', () => speak(strip(ex.text(cur)), $('#spq')));
    const showSol = () => { $('#sol').innerHTML = `<h2>Soluzione passo-passo</h2>` + solutionBlock(sol); if (!sol.error) bindSteps(sol, false); };
    $('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      if (sol.error) return;
      const u = parseNum($('#ans').value);
      if (Number.isNaN(u)) { $('#fb').innerHTML = '<div class="feedback no">Scrivi un numero (va bene anche la virgola).</div>'; return; }
      const ok = checkAnswer(u, sol.answer, sol.dec);
      const p = (progress.ex[ex.id] ||= { ok: 0, tot: 0 }); p.tot++; if (ok) p.ok++; saveP();
      $('#fb').innerHTML = ok ? `<div class="feedback ok">✔ Giusto! ${fmt(sol.answer, sol.dec)} ${sol.unit}</div>` : `<div class="feedback no">Non ancora. Nessun problema: guarda i passaggi e riprova. (Risposta corretta: ${fmt(sol.answer, sol.dec)} ${sol.unit})</div>`;
      showSol();
    });
    $('#show').addEventListener('click', showSol);
    $('#new').addEventListener('click', () => { stopSpeak(); cur = ex.gen(); drawTrain(); });
    if (sol.error) { cur = null; drawTrain(); }
  }

  function drawCalc() {
    body.innerHTML = `<p>Inserisci i tuoi numeri. L'app fa i calcoli e ti mostra ogni passaggio.</p><div class="fields">${ex.fields.map((f) => `
      <div class="field"><label for="v-${f.k}">${f.label}</label><div class="line"><input type="number" id="v-${f.k}" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.step}" value="${vals[f.k]}"> <span>${f.unit}</span></div>
      <input type="range" aria-label="${f.label} (cursore)" id="r-${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${vals[f.k]}"></div>`).join('')}</div>
      <h2>Soluzione</h2><div id="sol"></div>`;
    const redraw = () => { const sol = ex.solve(vals); $('#sol').innerHTML = solutionBlock(sol); if (!sol.error) bindSteps(sol, true); };
    ex.fields.forEach((f) => {
      const n = $('#v-' + f.k), r = $('#r-' + f.k);
      const set = (x) => { const v = parseNum(x); if (Number.isFinite(v)) { vals[f.k] = v; redraw(); } };
      n.addEventListener('input', () => { r.value = n.value; set(n.value); });
      r.addEventListener('input', () => { n.value = r.value; set(r.value); });
    });
    redraw();
  }
  setMode('allena');
  setCleanup(() => stopSpeak());
}

// ---------- 3D ----------
function modelsList() {
  view.innerHTML = `<h1>Modelli 3D</h1><p>Trascina per ruotare, pizzica (o usa la rotella) per ingrandire. Sotto ogni modello c'è la lista delle parti: toccala per evidenziare.</p>
    <div class="grid">${MODELS.map((m) => `<a class="card" href="#/3d/${m.id}"><span class="big" aria-hidden="true">${m.icon}</span><h3>${m.title}</h3><p>${m.summary}</p></a>`).join('')}</div>`;
}

async function modelPage(id) {
  const m = MODELS.find((x) => x.id === id); if (!m) return notFound();
  const tp = topic(m.topic);
  view.innerHTML = `<p class="crumb"><a href="#/3d">Modelli 3D</a></p><h1>${m.icon} ${m.title}</h1>
    <div class="stage" id="stage" role="img" aria-label="Modello 3D: ${m.title}. Parti: ${m.parts.map((p) => p.name).join(', ')}."><span class="hint">Trascina per ruotare · pizzica per zoom</span></div>
    <div class="row" style="margin:.6rem 0"><button class="btn small" id="rot" aria-pressed="false">🔄 Rotazione automatica</button><button class="btn small ghost" id="reset">↺ Vista iniziale</button>
      ${m.options.map((o) => `<button class="btn small" data-opt="${o.id}" aria-pressed="${o.def}">${o.label}</button>`).join('')}</div>
    <div class="card partinfo" id="pinfo" aria-live="polite"><b>Tocca una parte</b> nella lista o sul modello per leggere cosa fa.</div>
    <div class="parts" role="group" aria-label="Parti del modello">${m.parts.map((p) => `<button class="part" data-p="${p.id}" aria-pressed="false"><span class="pi" aria-hidden="true">${p.i}</span>${p.name}</button>`).join('')}</div>
    ${tp ? `<p style="margin-top:1rem"><a class="btn" href="#/argomento/${tp.id}">📖 Spiegazione: ${tp.title}</a></p>` : ''}`;
  const stage = $('#stage');
  let ctl;
  try {
    const mod = await import('../vendor/models3d.js');
    ctl = mod.mountModel(id, stage, { autoRotate: false, reduceMotion: settings.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches, onPick: select });
  } catch (e) {
    console.error(e);
    stage.innerHTML = '<p style="padding:1rem">Il 3D non è disponibile su questo dispositivo. Usa la lista delle parti qui sotto: contiene le stesse informazioni.</p>';
  }
  function select(pid) {
    $$('.part').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === pid)));
    const p = m.parts.find((x) => x.id === pid);
    $('#pinfo').innerHTML = p ? `<b>${p.i} ${p.name}</b><p>${p.desc}</p>` : '<b>Tocca una parte</b> nella lista o sul modello.';
    ctl?.select(pid);
  }
  $$('.part').forEach((b) => b.addEventListener('click', () => select(b.dataset.p)));
  $('#rot').addEventListener('click', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); ctl?.setAutoRotate(on); });
  $('#reset').addEventListener('click', () => ctl?.reset());
  $$('[data-opt]').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); ctl?.setOption(b.dataset.opt, on); }));
  $$('[data-opt]').forEach((b) => ctl?.setOption(b.dataset.opt, b.getAttribute('aria-pressed') === 'true'));
  setCleanup(() => ctl?.dispose());
}

// ---------- Quiz ----------
function quizPage(topicId) {
  const pool = topicId ? QUIZ.filter((q) => q.topic === topicId) : QUIZ;
  if (!topicId) {
    view.innerHTML = `<h1>Quiz</h1><p>Domande a risposta multipla. Nessun tempo, nessun voto: serve per esercitarti.</p>
      <div class="row"><a class="btn primary" href="#/quiz/tutti">🎲 Quiz misto (8 domande)</a></div><h2>Per argomento</h2>
      <div class="grid">${TOPICS.filter((t) => QUIZ.some((q) => q.topic === t.id)).map((t) => `<a class="card" href="#/quiz/${t.id}"><span class="big" aria-hidden="true">${t.icon}</span><h3>${t.title}</h3><p>${QUIZ.filter((q) => q.topic === t.id).length} domande</p></a>`).join('')}</div>`;
    return;
  }
  const all = topicId === 'tutti';
  let qs = (all ? QUIZ : pool).slice().sort(() => Math.random() - 0.5).slice(0, all ? 8 : 10);
  if (!qs.length) return notFound();
  let i = 0, score = 0; const marks = [];
  const draw = () => {
    if (i >= qs.length) {
      view.innerHTML = `<h1>Fatto! 🎉</h1><p class="answer">Hai risposto bene a <span class="num">${score}</span> domande su <span class="num">${qs.length}</span>.</p><p>${score === qs.length ? 'Perfetto!' : 'Rivedi gli argomenti dove hai sbagliato e riprova quando vuoi.'}</p><div class="row"><button class="btn primary" id="again">🔁 Ancora</button><a class="btn" href="#/quiz">Tutti i quiz</a></div>`;
      $('#again').addEventListener('click', () => quizPage(topicId));
      return;
    }
    const q = qs[i];
    const order = q.o.map((t, k) => ({ t, k })).sort(() => Math.random() - 0.5);
    view.innerHTML = `<p class="crumb"><a href="#/quiz">Quiz</a> · domanda ${i + 1} di ${qs.length}</p><div class="dots" aria-hidden="true">${qs.map((_, k) => `<i class="${marks[k] || (k === i ? 'cur' : '')}"></i>`).join('')}</div>
      <p class="quiz-q" id="qq">${q.q}</p>${canSpeak() ? '<button class="btn small listen" data-speak id="spq">🔊 Leggi</button>' : ''}
      <div class="opts" role="group" aria-labelledby="qq">${order.map((o) => `<button class="opt" data-k="${o.k}">${o.t}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
    $('#spq')?.addEventListener('click', () => speak(q.q + '. ' + order.map((o, n) => `Risposta ${n + 1}: ${o.t}`).join('. '), $('#spq')));
    $$('.opt').forEach((b) => b.addEventListener('click', () => {
      stopSpeak();
      const k = +b.dataset.k, ok = k === q.a;
      $$('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      progress.quiz.tot++; if (ok) { progress.quiz.ok++; score++; } saveP(); marks[i] = ok ? 'ok' : 'no';
      $('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? '✔ Giusto!' : 'Quasi: la risposta giusta è evidenziata.'}</div><p>${q.why}</p><button class="btn primary" id="go">${i + 1 >= qs.length ? 'Vedi il risultato' : 'Avanti ➜'}</button>`;
      $('#go').focus(); $('#go').addEventListener('click', () => { i++; draw(); });
    }));
  };
  draw();
  setCleanup(() => stopSpeak());
}

// ---------- Info e installazione ----------
function infoPage() {
  view.innerHTML = `<h1>Info e installazione</h1>
    <h2>📲 Installa l'app</h2>
    <div class="grid">
      <div class="card"><h3>iPhone / iPad</h3><ol><li>Apri questo sito con <b>Safari</b>.</li><li>Tocca il pulsante <b>Condividi</b> (quadrato con freccia).</li><li>Scegli <b>Aggiungi alla schermata Home</b>.</li></ol></div>
      <div class="card"><h3>Mac</h3><ol><li><b>Safari</b> (macOS Sonoma o successivo): menu <b>File → Aggiungi al Dock</b>.</li><li><b>Chrome</b>: icona di installazione nella barra degli indirizzi, oppure menu ⋮ → <b>Installa Ai-Enology</b>.</li></ol></div>
      <div class="card"><h3>Offline</h3><p>Dopo la prima visita l'app funziona anche senza internet (esercizi, quiz e 3D inclusi).</p></div>
    </div>
    <h2>🔒 Privacy</h2><p>Nessun account. I tuoi progressi e le impostazioni di lettura restano solo sul tuo dispositivo.</p>
    <h2>♿ Accessibilità</h2><p>Il pulsante <b>🔧 Lettura</b> in alto cambia colori, carattere, spazi, righello e voce.</p>
    <h2>⚠️ Avvertenze</h2><p class="note warn">Strumento di studio non ufficiale. Le soglie e i valori sono indicativi. Per limiti di legge e pratiche di cantina fai sempre riferimento al materiale del corso e alla normativa vigente.</p>
    <h2>📚 Fonti</h2><ul>${SOURCES.map((s) => `<li><a href="${s.u}" rel="noopener">${s.t}</a></li>`).join('')}</ul>
    <h2>💻 Codice</h2><p>Il progetto è open source: <a href="https://github.com/matterbi/ai-enology" rel="noopener">github.com/matterbi/ai-enology</a>. Puoi segnalare errori con una "issue".</p>`;
}

// ---------- Il mio file ----------
const myCtx = () => ({ view, $, $$, speak, stopSpeak, canSpeak, TOPICS, MODELS, setCleanup });
async function myList() { const m = await import('./mydocs.js'); return m.renderList(myCtx()); }
async function myDoc(id) { const m = await import('./mydocs.js'); return m.renderDoc(myCtx(), id); }

// ---------- Avvio ----------
initA11y();
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
