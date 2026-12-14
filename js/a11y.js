// Preferenze di lettura, lettura ad alta voce, righello. Tutto salvato in locale.
const KEY = 'aie.settings';
const DEFAULTS = { theme: 'crema', font: 'verdana', size: 112.5, lh: 1.7, ls: 0.03, ws: 0.12, motion: 'on', ruler: false, short: false, rate: 1 };
export let settings = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || '{}')) };
const root = document.documentElement;
const listeners = new Set();
export const onSettings = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

function save() { localStorage.setItem(KEY, JSON.stringify(settings)); }
function apply() {
  root.dataset.theme = settings.theme;
  if (settings.font === 'verdana') delete root.dataset.font; else root.dataset.font = settings.font;
  root.dataset.motion = settings.motion === 'off' ? 'off' : 'on';
  root.style.setProperty('--fs', settings.size + '%');
  root.style.setProperty('--lh', settings.lh);
  root.style.setProperty('--ls', settings.ls + 'em');
  root.style.setProperty('--ws', settings.ws + 'em');
  document.getElementById('ruler').classList.toggle('on', !!settings.ruler);
  document.querySelector('meta[name=theme-color]').content = { scuro: '#1d1b1a', contrasto: '#000000' }[settings.theme] || '#7b2d3b';
  listeners.forEach((f) => f(settings));
}

export function initA11y() {
  const dlg = document.getElementById('a11y');
  const $ = (id) => document.getElementById(id);
  const ranges = [['r-size', 'size', (v) => v + '%'], ['r-lh', 'lh', (v) => v], ['r-ls', 'ls', (v) => v + ' em'], ['r-ws', 'ws', (v) => v + ' em'], ['r-rate', 'rate', (v) => '×' + v]];
  const sync = () => {
    dlg.querySelectorAll('[data-group]').forEach((g) => g.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(settings[g.dataset.group] === c.dataset.v))));
    ranges.forEach(([id, k, f]) => { $(id).value = settings[k]; $('o-' + id.slice(2)).textContent = f(settings[k]); });
    $('t-ruler').setAttribute('aria-pressed', String(!!settings.ruler));
    $('t-motion').setAttribute('aria-pressed', String(settings.motion === 'off'));
    $('t-short').setAttribute('aria-pressed', String(!!settings.short));
  };
  dlg.querySelectorAll('[data-group]').forEach((g) => g.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    settings[g.dataset.group] = c.dataset.v; save(); apply(); sync();
  }));
  ranges.forEach(([id, k, f]) => $(id).addEventListener('input', () => { settings[k] = +$(id).value; $('o-' + id.slice(2)).textContent = f(settings[k]); save(); apply(); }));
  $('t-ruler').addEventListener('click', () => { settings.ruler = !settings.ruler; save(); apply(); sync(); });
  $('t-motion').addEventListener('click', () => { settings.motion = settings.motion === 'off' ? 'on' : 'off'; save(); apply(); sync(); });
  $('t-short').addEventListener('click', () => { settings.short = !settings.short; save(); apply(); sync(); });
  $('a11y-reset').addEventListener('click', () => { settings = { ...DEFAULTS }; save(); apply(); sync(); });
  $('btn-a11y').addEventListener('click', () => { sync(); dlg.showModal(); });
  $('a11y-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // Righello di lettura: segue dito/mouse.
  const ruler = $('ruler');
  const move = (y) => { if (settings.ruler) ruler.style.top = Math.max(0, y - 20) + 'px'; };
  addEventListener('pointermove', (e) => move(e.clientY), { passive: true });
  addEventListener('touchmove', (e) => move(e.touches[0].clientY), { passive: true });
  apply();
}

// ---------- Lettura ad alta voce ----------
let current = null;
export const canSpeak = () => 'speechSynthesis' in window;
export function stopSpeak() { if (canSpeak()) speechSynthesis.cancel(); current = null; document.querySelectorAll('[data-speak][aria-pressed="true"]').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.textContent = b.dataset.label; }); }
export function speak(text, btn) {
  if (!canSpeak()) return;
  const was = btn && current === btn;
  stopSpeak();
  if (was) return;
  const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, ' '));
  u.lang = 'it-IT'; u.rate = settings.rate;
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith('it'));
  if (v) u.voice = v;
  u.onend = u.onerror = () => { if (current === btn) stopSpeak(); };
  current = btn;
  if (btn) { btn.dataset.label = btn.dataset.label || btn.textContent; btn.setAttribute('aria-pressed', 'true'); btn.textContent = '⏹ Ferma'; }
  speechSynthesis.speak(u);
}
