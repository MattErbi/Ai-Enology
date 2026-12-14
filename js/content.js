// Contenuti didattici. Struttura pensata per essere estesa facilmente:
// quando arriveranno i PDF del corso basta aggiungere/modificare oggetti qui
// (vedi docs/AGGIUNGERE-CONTENUTI.md).
// NB: contenuti di partenza di carattere generale, da verificare e allineare
// al materiale ufficiale dei docenti.

export const AREAS = [
  { id: 'viticoltura', label: 'Viticoltura', icon: '🌱' },
  { id: 'enologia', label: 'Enologia', icon: '🍷' },
  { id: 'ingegneria', label: 'Ingegneria di cantina', icon: '⚙️' },
];

export const TOPICS = [
  {
    id: 'ciclo-vite', area: 'viticoltura', icon: '🌿', title: 'Il ciclo annuale della vite',
    summary: 'Dal riposo invernale alla vendemmia: le tappe dell\'anno.',
    points: [
      { i: '❄️', t: 'Inverno: la vite riposa. Si fa la potatura.' },
      { i: '🌱', t: 'Primavera: germogliamento. Le gemme si aprono.' },
      { i: '🌸', t: 'Giugno circa: fioritura e allegagione. Il fiore diventa acino.' },
      { i: '🍇', t: 'Estate: invaiatura. L\'acino cambia colore e inizia a maturare.' },
      { i: '🧺', t: 'Fine estate: maturazione e vendemmia.' },
      { i: '🍂', t: 'Autunno: cadono le foglie e la pianta torna a riposare.' },
    ],
    details: '<p>Gli stadi del ciclo si chiamano <b>stadi fenologici</b>. Per descriverli con precisione si usano scale standard (per esempio la scala BBCH o quella di Baggiolini), che dànno un codice a ogni stadio.</p><p>I momenti sono approssimativi: dipendono da vitigno, clima, annata e altitudine. In Trentino la vendemmia va da fine agosto (basi spumante) a ottobre.</p>',
    glossary: [
      { t: 'Germogliamento', d: 'Le gemme si aprono e spuntano i primi germogli.' },
      { t: 'Allegagione', d: 'Il fiore fecondato diventa un piccolo acino.' },
      { t: 'Invaiatura', d: 'L\'acino cambia colore (rosso/viola o giallo) e si ammorbidisce.' },
      { t: 'Fenologia', d: 'Studio delle fasi di sviluppo della pianta durante l\'anno.' },
    ],
    viz: 'ciclo', model: 'grappolo', quiz: ['ciclo-1', 'ciclo-2', 'ciclo-3'],
  },
  {
    id: 'maturazione', area: 'viticoltura', icon: '🍇', title: 'La maturazione dell\'uva',
    summary: 'Come cambiano zuccheri, acidi e pH mentre l\'uva matura.',
    points: [
      { i: '📈', t: 'Gli zuccheri (glucosio e fruttosio) aumentano.' },
      { i: '📉', t: 'L\'acidità diminuisce, soprattutto l\'acido malico.' },
      { i: '🧪', t: 'Il pH sale (il succo diventa meno acido).' },
      { i: '🟣', t: 'Nelle uve rosse si formano gli antociani (il colore).' },
      { i: '🔬', t: 'Si misura con rifrattometro (°Brix) e titolazione (acidità).' },
    ],
    details: '<p>Si distinguono tre tipi di maturità: <b>tecnologica</b> (rapporto zuccheri/acidi), <b>fenolica</b> (tannini e antociani maturi) e <b>aromatica</b>. La data di vendemmia è un compromesso tra queste.</p><p>A maturità il glucosio e il fruttosio sono presenti in quantità circa uguali.</p>',
    glossary: [
      { t: '°Brix', d: 'Grammi di solidi solubili (soprattutto zuccheri) in 100 g di succo.' },
      { t: 'Antociani', d: 'Pigmenti rossi/viola della buccia.' },
      { t: 'Tannini', d: 'Molecole che danno astringenza (sensazione "asciugante").' },
    ],
    viz: 'maturazione', model: 'acino', exercise: 'brix', quiz: ['mat-1', 'mat-2', 'mat-3', 'an-1'],
  },
  {
    id: 'analisi-mosto', area: 'enologia', icon: '🔬', title: 'Misurare il mosto: zuccheri e densità',
    summary: '°Brix, densità, gradazione potenziale: cosa vogliono dire.',
    points: [
      { i: '🍯', t: 'Gli zuccheri si misurano in °Brix o in g/L.' },
      { i: '🔭', t: 'Il rifrattometro misura gli °Brix con una goccia di succo.' },
      { i: '⚖️', t: 'Il mostimetro (densimetro) misura la densità del mosto.' },
      { i: '🧮', t: 'Gradazione potenziale (% vol) = zuccheri (g/L) ÷ 16,83.' },
      { i: '👍', t: 'Regola veloce: % vol ≈ °Brix × 0,59 (solo una stima).' },
    ],
    details: '<p>La <b>gradazione alcolica potenziale</b> (o "naturale") è l\'alcol che si otterrebbe fermentando tutti gli zuccheri. In UE si usa il valore di 16,83 g/L di zuccheri per ogni 1 % vol.</p><p>Il valore reale cambia un po\' con il lievito e le condizioni (circa 16,5–17,2 g/L).</p>',
    glossary: [
      { t: 'Mosto', d: 'Succo d\'uva (spesso con bucce e vinaccioli) prima o durante la fermentazione.' },
      { t: 'TAP', d: 'Titolo alcolometrico potenziale: % vol ottenibile dagli zuccheri.' },
      { t: '% vol', d: 'Litri di alcol puro ogni 100 litri di vino.' },
    ],
    viz: 'fermentazione', exercise: 'tap', quiz: ['an-1', 'an-2', 'ferm-2'],
  },
  {
    id: 'fermentazione', area: 'enologia', icon: '🫧', title: 'La fermentazione alcolica',
    summary: 'I lieviti trasformano gli zuccheri in alcol e anidride carbonica.',
    points: [
      { i: '🍞', t: 'Il lievito principale è Saccharomyces cerevisiae.' },
      { i: '➡️', t: 'Zucchero → alcol (etanolo) + CO₂ + calore.' },
      { i: '⚖️', t: '180 g di glucosio → 92 g di alcol + 88 g di CO₂.' },
      { i: '🧊', t: 'Bianchi più freddi (circa 14–18 °C), rossi più caldi (circa 25–30 °C).' },
      { i: '☠️', t: 'La CO₂ è pericolosa nei locali chiusi: è più pesante dell\'aria.' },
    ],
    details: '<p>Equazione: <b>C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂</b>. In teoria si ottiene il 51 % del peso in alcol. Nella pratica una parte dello zucchero va in altri prodotti (glicerina, acidi, nuove cellule di lievito), e la resa reale è circa 47 %.</p><p>Il lievito ha bisogno di azoto assimilabile, vitamine e di una piccola quantità di ossigeno all\'inizio. Una fermentazione che si ferma si dice <b>arenata</b>.</p>',
    glossary: [
      { t: 'Etanolo', d: 'L\'alcol del vino, formula C₂H₅OH.' },
      { t: 'Fermentazione arenata', d: 'Si ferma prima di aver finito gli zuccheri.' },
      { t: 'Cappello', d: 'Strato di bucce spinto in alto dalla CO₂ nei rossi.' },
    ],
    viz: 'fermentazione', model: 'tino', exercise: 'co2', quiz: ['ferm-1', 'ferm-2', 'ferm-3', 'ferm-4', 'co2-1'],
  },
  {
    id: 'vinificazione', area: 'enologia', icon: '🍷', title: 'Vinificazione in bianco e in rosso',
    summary: 'Le due strade principali per fare il vino.',
    points: [
      { i: '🥂', t: 'Bianco: si preme l\'uva PRIMA, poi fermenta solo il succo.' },
      { i: '🍷', t: 'Rosso: il mosto fermenta insieme alle bucce (macerazione).' },
      { i: '🎨', t: 'Le bucce danno colore (antociani) e tannini.' },
      { i: '🌸', t: 'Rosato: bucce solo poche ore, poi si toglie il succo.' },
      { i: '🫧', t: 'Spumante: seconda fermentazione che produce le bollicine.' },
    ],
    details: '<p>Nel bianco la fermentazione è a temperatura più bassa per conservare gli aromi. Nel rosso si fanno <b>rimontaggi</b> o <b>follature</b> per bagnare il cappello ed estrarre colore e tannini.</p><p>La <b>svinatura</b> è la separazione del vino dalle bucce; la <b>torchiatura</b> spreme le vinacce.</p>',
    glossary: [
      { t: 'Diraspapigiatura', d: 'Si tolgono i raspi e si rompono gli acini.' },
      { t: 'Svinatura', d: 'Si separa il vino dalle bucce.' },
      { t: 'Vinacce', d: 'Bucce e vinaccioli che restano dopo la svinatura.' },
      { t: 'Rimontaggio', d: 'Il mosto è pompato sopra il cappello.' },
    ],
    viz: 'vinificazione', quiz: ['vin-1', 'vin-2', 'vin-3'],
  },
  {
    id: 'malolattica', area: 'enologia', icon: '🧈', title: 'La fermentazione malolattica',
    summary: 'L\'acido malico (aspro) diventa acido lattico (più morbido).',
    points: [
      { i: '🍏', t: 'Acido malico (aspro, come la mela verde).' },
      { i: '➡️', t: 'Batteri lattici lo trasformano in acido lattico + CO₂.' },
      { i: '🦠', t: 'Batterio principale: Oenococcus oeni.' },
      { i: '📉', t: 'L\'acidità totale scende, il pH sale un poco.' },
      { i: '🛡️', t: 'Il vino diventa più stabile e più morbido.' },
    ],
    details: '<p>Avviene di solito dopo la fermentazione alcolica, soprattutto nei rossi. Nei bianchi freschi spesso si evita (con SO₂ e temperatura bassa) per mantenere l\'acidità.</p><p>Può produrre diacetile, che dà un aroma di burro.</p>',
    glossary: [
      { t: 'Acido malico', d: 'Acido aspro, abbondante nell\'uva acerba.' },
      { t: 'Acido lattico', d: 'Acido più morbido, presente anche nello yogurt.' },
    ],
    quiz: ['mal-1', 'mal-2'],
  },
  {
    id: 'so2', area: 'enologia', icon: '🛡️', title: 'L\'anidride solforosa (SO₂)',
    summary: 'Il conservante del vino: antisettico e antiossidante.',
    points: [
      { i: '🛡️', t: 'Protegge dai microbi e dall\'ossidazione.' },
      { i: '🔓', t: 'SO₂ libera = la parte ancora attiva.' },
      { i: '🔒', t: 'SO₂ combinata = legata (per es. all\'acetaldeide), poco attiva.' },
      { i: '🧬', t: 'SO₂ molecolare = la parte che uccide i microbi.' },
      { i: '📉', t: 'Più il pH è basso, più SO₂ molecolare c\'è.' },
      { i: '🧂', t: 'Il metabisolfito di potassio contiene circa il 57 % di SO₂.' },
    ],
    details: '<p>Formula: <b>SO₂ molecolare = SO₂ libera ÷ (1 + 10^(pH − 1,81))</b>. Un obiettivo tipico di protezione è circa 0,5–0,8 mg/L di SO₂ molecolare (valore indicativo).</p><p>I limiti di legge per l\'SO₂ totale dipendono dal tipo di vino e dai regolamenti UE: controlla sempre il testo ufficiale.</p>',
    glossary: [
      { t: 'pKa', d: 'Valore di pH in cui un acido è metà dissociato. Per la SO₂ si usa 1,81.' },
      { t: 'Metabisolfito (K₂S₂O₅)', d: 'Sale che rilascia SO₂ quando è sciolto.' },
    ],
    viz: 'so2', exercise: 'so2mol', quiz: ['so2-1', 'so2-2', 'so2-3', 'so2-4'],
  },
  {
    id: 'acidita', area: 'enologia', icon: '🍋', title: 'Acidità e pH',
    summary: 'Acidità totale e pH non sono la stessa cosa.',
    points: [
      { i: '🧪', t: 'Acidità totale (titolabile): si misura in g/L come acido tartarico.' },
      { i: '📏', t: 'pH: quanto è "forte" l\'acidità. Nel vino è circa 3,0–3,8.' },
      { i: '🍇', t: 'Acidi dell\'uva: tartarico (il più forte) e malico.' },
      { i: '🧴', t: 'Acidità volatile = soprattutto acido acetico (aceto). È un difetto se alta.' },
      { i: '➕', t: 'Aggiungere 1 g/L di acido tartarico alza l\'acidità totale di circa 1 g/L.' },
    ],
    details: '<p>Il pH conta molto per la microbiologia e per l\'efficacia della SO₂. L\'acidità totale conta per il gusto (freschezza).</p><p>Le correzioni (acidificazione o disacidificazione) sono regolate da norme UE: l\'esercizio qui è didattico.</p>',
    glossary: [
      { t: 'Titolazione', d: 'Si aggiunge una base fino a neutralizzare l\'acido e si misura quanta ne serve.' },
      { t: 'Acidità volatile', d: 'Acidi che evaporano, soprattutto l\'acido acetico.' },
    ],
    viz: 'ph', exercise: 'acid', quiz: ['acid-1', 'acid-2'],
  },
  {
    id: 'microbiologia', area: 'enologia', icon: '🦠', title: 'Microrganismi del vino',
    summary: 'Amici e nemici: lieviti e batteri.',
    points: [
      { i: '🍞', t: 'Lieviti Saccharomyces: fanno la fermentazione alcolica.' },
      { i: '🌾', t: 'Lieviti non-Saccharomyces: all\'inizio, aggiungono aromi.' },
      { i: '🧈', t: 'Batteri lattici: fanno la malolattica.' },
      { i: '🥗', t: 'Batteri acetici (Acetobacter): trasformano l\'alcol in acido acetico.' },
      { i: '🐴', t: 'Brettanomyces: lievito difettoso, odore di "stalla" o cuoio.' },
    ],
    details: '<p>Sono controllati con temperatura, igiene, pH, alcol e SO₂. L\'inoculo di lieviti selezionati (<b>starter</b>) dà fermentazioni più prevedibili rispetto a quelle spontanee.</p>',
    glossary: [
      { t: 'Inoculo', d: 'Aggiunta di microrganismi selezionati.' },
      { t: 'Starter', d: 'Coltura di lievito pronta all\'uso.' },
    ],
    quiz: ['micro-1', 'micro-2'],
  },
  {
    id: 'stabilizzazione', area: 'enologia', icon: '🧊', title: 'Chiarifica e stabilizzazione',
    summary: 'Rendere il vino limpido e stabile in bottiglia.',
    points: [
      { i: '🥛', t: 'Chiarifica: si tolgono particelle e sostanze instabili.' },
      { i: '🧱', t: 'Bentonite: argilla che lega le proteine (instabilità proteica).' },
      { i: '💎', t: 'Stabilità tartarica: evita i cristalli di bitartrato di potassio.' },
      { i: '❄️', t: 'Il freddo fa precipitare i tartrati prima dell\'imbottigliamento.' },
      { i: '🧻', t: 'Filtrazione: separa lieviti, batteri e particelle.' },
    ],
    details: '<p>I cristalli tartarici sono innocui ma i consumatori li scambiano per vetro. La stabilizzazione si può fare con freddo, elettrodialisi, o con additivi come mannoproteine e acido metatartarico (secondo le norme).</p>',
    glossary: [
      { t: 'Bentonite', d: 'Argilla usata per eliminare le proteine.' },
      { t: 'Tartrati', d: 'Sali dell\'acido tartarico che possono cristallizzare.' },
    ],
    quiz: ['stab-1', 'stab-2'],
  },
  {
    id: 'affinamento', area: 'enologia', icon: '🛢️', title: 'Affinamento: acciaio, legno, bottiglia',
    summary: 'Dopo la fermentazione il vino matura.',
    points: [
      { i: '🧪', t: 'Acciaio: neutro, conserva freschezza e frutto.' },
      { i: '🛢️', t: 'Legno: cede aromi (vaniglia, spezie) e fa entrare un po\' di ossigeno.' },
      { i: '🪵', t: 'Barrique: botte bordolese da 225 L. Tonneau: circa 500 L.' },
      { i: '🫧', t: 'Micro-ossigenazione: piccole dosi controllate di ossigeno.' },
      { i: '🍾', t: 'Bottiglia: affinamento lento, senza ossigeno.' },
    ],
    details: '<p>Le botti piccole hanno più superficie rispetto al volume: cedono più legno e lasciano passare più ossigeno. Per questo si usano botti usate e botti grandi per vini delicati.</p>',
    glossary: [
      { t: 'Sur lie', d: 'Affinamento sulle fecce fini (lieviti morti).' },
      { t: 'Doga', d: 'Ogni asse di legno che forma la botte.' },
    ],
    model: 'botte', quiz: ['aff-1', 'aff-2'],
  },
  {
    id: 'ingegneria-cantina', area: 'ingegneria', icon: '⚙️', title: 'Ingegneria di cantina: calore e impianti',
    summary: 'Operazioni unitarie e controllo della temperatura.',
    points: [
      { i: '🔥', t: 'La fermentazione produce calore: va raffreddata.' },
      { i: '❄️', t: 'Si usano tini con camicia di raffreddamento o scambiatori.' },
      { i: '🧮', t: 'Calore da togliere: Q = m × c × ΔT.' },
      { i: '⏱️', t: 'Tempo = Q ÷ potenza dell\'impianto.' },
      { i: '🔧', t: 'Altre operazioni: pompaggio, pressatura, filtrazione, stoccaggio.' },
    ],
    details: '<p>Q è l\'energia in kJ, m la massa in kg, c il calore specifico (kJ/kg·K), ΔT la differenza di temperatura in K (o °C). Per il mosto il calore specifico è un po\' più basso di quello dell\'acqua (circa 3,6–3,9 kJ/kg·K): nei problemi viene dato.</p><p>La potenza (kW) è energia al secondo: 1 kW = 1 kJ/s.</p>',
    glossary: [
      { t: 'Operazione unitaria', d: 'Un passaggio base del processo (es. filtrare, scambiare calore).' },
      { t: 'Calore specifico', d: 'Energia per scaldare di 1 °C un kg di sostanza.' },
      { t: 'Camicia', d: 'Intercapedine in cui scorre acqua fredda attorno al tino.' },
    ],
    viz: 'calore', model: 'tino', exercise: 'calore', quiz: ['ing-1', 'ing-2'],
  },
  {
    id: 'blend', area: 'enologia', icon: '🧑‍🔬', title: 'Tagli e miscele (quadrato di Pearson)',
    summary: 'Come mescolare due vini per ottenere una certa gradazione.',
    points: [
      { i: '🥃', t: 'Hai un vino A (poco alcol) e un vino B (tanto alcol).' },
      { i: '🎯', t: 'Vuoi una gradazione obiettivo tra le due.' },
      { i: '✖️', t: 'Quadrato di Pearson: sottrai in diagonale.' },
      { i: '🍰', t: 'Le differenze sono le "parti" da mescolare.' },
    ],
    details: '<p>Parti di A = (B − obiettivo). Parti di B = (obiettivo − A). Il totale delle parti è B − A. Funziona per qualsiasi grandezza che si media in proporzione al volume (alcol, zuccheri, acidità).</p>',
    glossary: [{ t: 'Taglio', d: 'Miscela di due o più vini.' }],
    exercise: 'taglio', quiz: ['blend-1'],
  },
];

export const MODELS = [
  {
    id: 'grappolo', icon: '🍇', title: 'Grappolo d\'uva',
    summary: 'Raspo, peduncolo e acini.',
    options: [{ id: 'bianca', label: 'Uva bianca', def: false }],
    parts: [
      { id: 'acini', i: '🍇', name: 'Acini', desc: 'Sono i frutti. Contengono la polpa con zuccheri e acidi.' },
      { id: 'raspo', i: '🌿', name: 'Raspo (rachide)', desc: 'È lo "scheletro" del grappolo. Ricco di tannini aspri: di solito si toglie con la diraspatura.' },
      { id: 'peduncolo', i: '🪵', name: 'Peduncolo', desc: 'Il gambo che attacca il grappolo al tralcio.' },
    ],
    topic: 'ciclo-vite',
  },
  {
    id: 'acino', icon: '🔪', title: 'Acino in sezione',
    summary: 'Buccia, polpa e vinaccioli.',
    options: [],
    parts: [
      { id: 'buccia', i: '🟣', name: 'Buccia', desc: 'Contiene antociani (colore), tannini e molti aromi.' },
      { id: 'polpa', i: '🟢', name: 'Polpa', desc: 'Contiene il succo: acqua, zuccheri, acidi.' },
      { id: 'vinaccioli', i: '🟤', name: 'Vinaccioli', desc: 'I semi. Contengono tannini e oli. Se si frantumano danno amaro.' },
      { id: 'pennello', i: '🪢', name: 'Pennello', desc: 'Punto in cui l\'acino si attacca al pedicello: porta acqua e nutrienti.' },
    ],
    topic: 'maturazione',
  },
  {
    id: 'tino', icon: '🛢️', title: 'Tino di fermentazione',
    summary: 'Cappello, mosto, camicia di raffreddamento, CO₂.',
    options: [
      { id: 'trasparente', label: 'Parete trasparente', def: true },
      { id: 'bolle', label: 'Bolle di CO₂', def: true },
    ],
    parts: [
      { id: 'cappello', i: '🟫', name: 'Cappello di vinacce', desc: 'Le bucce spinte in alto dalla CO₂. Va bagnato con rimontaggi o follature.' },
      { id: 'mosto', i: '🍷', name: 'Mosto in fermentazione', desc: 'Il liquido dove i lieviti trasformano gli zuccheri in alcol.' },
      { id: 'camicia', i: '❄️', name: 'Camicia di raffreddamento', desc: 'Intercapedine con acqua fredda: toglie il calore della fermentazione.' },
      { id: 'valvola', i: '🔘', name: 'Valvola / sfiato', desc: 'Fa uscire la CO₂ (e mai entrare aria in modo incontrollato).' },
      { id: 'tubo', i: '➰', name: 'Tubo di rimontaggio', desc: 'Pesca il mosto dal basso e lo porta sopra il cappello.' },
    ],
    topic: 'fermentazione',
  },
  {
    id: 'botte', icon: '🪵', title: 'Botte (barrique)',
    summary: 'Doghe, cerchi, fondo e cocchiume.',
    options: [],
    parts: [
      { id: 'doghe', i: '🪵', name: 'Doghe', desc: 'Le assi curve di rovere. Il legno è "tostato" sul fuoco per dare aromi.' },
      { id: 'cerchi', i: '⭕', name: 'Cerchi', desc: 'Anelli di metallo che tengono unite le doghe.' },
      { id: 'fondo', i: '🔵', name: 'Fondo', desc: 'Il disco piatto alle due estremità della botte.' },
      { id: 'cocchiume', i: '🔩', name: 'Cocchiume', desc: 'Il foro sul fianco per riempire e travasare, chiuso con un tappo.' },
    ],
    topic: 'affinamento',
  },
];

export const SOURCES = [
  { t: 'Regolamento didattico del corso di laurea in Viticoltura ed Enologia (UniTrento)', u: 'https://corsi.unitn.it/viticoltura-ed-enologia' },
  { t: 'AWRI — Conversione zuccheri/alcol (16,83 g/L per 1 % vol)', u: 'https://www.awri.com.au/wp-content/uploads/2018/04/s1809.pdf' },
  { t: 'BDA / Dyslexia Scotland — formati di testo adatti alla dislessia', u: 'https://dyslexiascotland.org.uk/dyslexia-friendly-typed-formats' },
  { t: 'Smashing Magazine — Dyslexia-friendly mode per siti web', u: 'https://smashingmagazine.com/2021/11/dyslexia-friendly-mode-website' },
];
