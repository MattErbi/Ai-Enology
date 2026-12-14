# Come aggiungere contenuti

Tutto il materiale didattico sta in file JavaScript semplici, senza database.

| Cosa | File | Note |
|---|---|---|
| Argomenti (punti chiave, dettagli, glossario) | `js/content.js` → `TOPICS` | `points` = frasi brevi con icona; `details` = HTML facoltativo |
| Modelli 3D: elenco e parti | `js/content.js` → `MODELS` | gli `id` delle parti devono coincidere con quelli in `src3d/models3d.js` |
| Domande quiz | `js/quiz.js` | `a` = indice risposta giusta; `topic` = id argomento |
| Esercizi | `js/exercises.js` → `EXERCISES` | ogni tipo ha `gen` (problema casuale), `text`, `solve` (passaggi) |
| Grafici interattivi | `js/viz.js` → `WIDGETS` | collega con `viz: 'nome'` nell'argomento |

## Da PDF a contenuti
1. Metti il PDF in `materiali/` (es. `materiali/chimica-enologica.pdf`).
2. Per ogni capitolo scrivi 4–6 frasi brevi (una idea per frase) in un nuovo argomento.
3. Per ogni formula del corso crea un esercizio in `exercises.js` copiando un esempio simile (es. `so2mol`).
4. Aggiungi 3–5 domande al quiz.
5. `npm test`, poi aumenta `VERSION` in `sw.js` per aggiornare la cache dei dispositivi.

Regole di stile: frasi sotto le 15 parole, un concetto per frase, numeri sempre con unità, formule prima a parole e poi con i numeri.
