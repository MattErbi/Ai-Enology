// Test dei calcoli degli esercizi (nessuna dipendenza). Esegui: npm test
import assert from 'node:assert/strict';
import { EXERCISES, byId, checkAnswer, parseNum } from '../js/exercises.js';

const close = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);
const S = (id, v) => byId(id).solve(v);

close(S('tap', { S: 204 }).answer, 12.12, 0.01);
close(S('brix', { B: 22 }).answer, 12.94, 0.01);
close(S('zucchero', { V: 20, a: 10.5, b: 11.5 }).answer, 34, 0.01);          // 1×17×2000 g = 34 kg
close(S('so2mol', { free: 30, pH: 3.4 }).answer, 0.752, 0.01);
close(S('so2dose', { V: 10, add: 20 }).answer, 35.09, 0.01);                 // 20 g / 0.57
close(S('taglio', { a: 10, b: 14, t: 12, V: 40 }).answer, 20, 0.001);
close(S('acid', { V: 20, x: 5, y: 6 }).answer, 2, 0.001);
close(S('calore', { V: 50, T1: 28, T2: 20, c: 3.8, P: 10 }).answer, 4.56, 0.01);
close(S('co2', { S: 220, V: 100 }).answer, 588, 3);

assert.ok(S('taglio', { a: 10, b: 14, t: 15, V: 40 }).error, 'taglio fuori intervallo → errore');
assert.ok(S('calore', { V: 5, T1: 20, T2: 25, c: 3.8, P: 5 }).error);

assert.equal(parseNum('12,5'), 12.5);
assert.ok(Number.isNaN(parseNum('')));
assert.ok(checkAnswer(12.1, 12.12, 1));
assert.ok(!checkAnswer(15, 12.12, 1));

// Ogni generatore produce problemi risolvibili, con passaggi non vuoti.
for (const ex of EXERCISES) for (let i = 0; i < 300; i++) {
  const v = ex.gen(), sol = ex.solve(v);
  assert.ok(!sol.error, `${ex.id}: gen non valido ${JSON.stringify(v)}`);
  assert.ok(Number.isFinite(sol.answer) && sol.steps.length >= 2, ex.id);
}

// Analisi del file dello studente
import fs from 'node:fs';
import { analyze, search, splitSentences } from '../js/analyze.js';
const an = analyze(fs.readFileSync(new URL('./sample-dispensa.txt', import.meta.url), 'utf8'), { title: 'T' });
assert.equal(an.sections.length, 3);
assert.ok(an.summary.length >= 4 && an.terms.length >= 8 && an.cards.length >= 8 && an.quiz.length >= 6);
assert.ok(an.terms.some((t) => /azoto assimilabile/.test(t.term)));
for (const q of an.quiz) { assert.ok(q.q.includes('_____')); assert.equal(new Set(q.o).size, q.o.length, 'opzioni duplicate'); assert.equal(q.a, 0); }
assert.ok(search(an, 'quanto zucchero per un grado di alcol', 3).some((r) => r.se.includes('16,83')));
assert.equal(splitSentences('Vedi es. il mosto. Poi fermenta a 20 °C. Fine.').length, 3);
console.log('OK: tutti i test superati');
