# Ai-Enology 🍇

Web app di studio per studenti di **Viticoltura ed Enologia** (Università di Trento), con attenzione a chi ha **dislessia, discalculia** o preferisce metodi non basati sulla lettura tradizionale.

**Il tuo file al centro:** carica un PDF, Word, PowerPoint o testo e l'app crea riassunto, mappa, flashcard, quiz e ricerca dal tuo materiale, direttamente nel browser (nessun upload).

**Contenuti:** spiegazioni brevi con icone · raffigurazioni interattive · 7 modelli 3D con etichette (grappolo, acino in sezione, vite potata, tino, pressa, botte, bottiglia di spumante) · 9 tipi di esercizi con soluzione passo-passo e calcolatore guidato · quiz · lettura ad alta voce.

**Installabile** come web app (PWA) su iPhone e Mac, funziona offline. Nessun account, nessun dato inviato: i progressi restano sul dispositivo.

## Accessibilità
Pannello "🔧 Lettura": 5 temi colore, 4 caratteri, grandezza e spaziature di testo, righello di lettura, meno animazioni, modalità "solo l'essenziale", velocità della voce. Interlinea 1,7, spaziatura lettere/parole ampia, testo a sinistra, niente nero puro su bianco puro. Numeri colorati e calcoli scomposti in passaggi (discalculia).

## Sviluppo
```bash
npm install
npm run build      # ricompila vendor/models3d.js (3D) e vendor/docparse.js (lettura file) da src3d/ e src/
npm test           # test dei calcoli degli esercizi
npm start          # http://localhost:8080
```
Nessun framework: HTML + ES modules. `vendor/*` è versionato, quindi per pubblicare non serve compilare.

## Pubblicazione (GitHub Pages)
Il workflow `.github/workflows/pages.yml` pubblica il sito a ogni push su `main`.
Una sola volta: **Settings → Pages → Source: GitHub Actions**. L'indirizzo sarà `https://<utente>.github.io/ai-enology/`.

## Aggiungere materiali del corso
Vedi [docs/AGGIUNGERE-CONTENUTI.md](docs/AGGIUNGERE-CONTENUTI.md). I PDF vanno nella cartella `materiali/`.

> Strumento non ufficiale e non affiliato all'Università di Trento. I contenuti attuali sono generali e vanno allineati al materiale dei docenti.
