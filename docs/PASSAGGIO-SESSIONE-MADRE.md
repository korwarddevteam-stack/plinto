# Passaggio della sessione madre (5 dicembre 2026)

Questo file è il passaggio di consegne dalla sessione madre di ottobre-dicembre 2026
alla sessione madre del Progetto «PLINTO» nell'app Claude. Leggilo per intero dopo
`CLAUDE.md` e prima di fare qualsiasi altra cosa. La storia completa delle decisioni è in
`docs/DECISIONI.md`; qui ci sono solo le regole di lavoro, lo stato e le procedure che
finora vivevano nella conversazione.

## 1. Ruoli e modo di lavorare

- Il proprietario è il **PO** (Product Owner). Gli si dà del tu, la chat è sempre in italiano.
- Tu sei la **sessione madre**. Non scrivi tu le funzionalità grosse: lanci una **sessione
  figlia** per ogni filone (sviluppo, collaudo, video...), con un compito scritto in modo
  che stia in piedi da solo (vedi § 6). La figlia propone 2-3 opzioni; la madre decide e
  registra; a lavoro finito la figlia si archivia.
- Al PO arrivano **solo le domande che cambiano il prodotto**, con almeno 3 opzioni e la
  consigliata per prima (strumento delle domande). Le scelte tecniche le decide la madre e
  le scrive in `docs/DECISIONI.md`.
- Ogni risposta al PO comincia con la riga:
  `Lotto in corso: … · Voci toccate: PO-… · Richieste nuove registrate: PO-…`
- Ogni richiesta del PO diventa una voce `PO-NNN` in `docs/BACKLOG.md` (l'ultima usata è
  **PO-046**). Le voci trovate dalla madre o dalle figlie si scrivono «(voce della madre)».

## 2. Regole che non si toccano

Parole del PO, da rispettare alla lettera:

- «Non inventare nulla: se qualcosa non è verificabile scrivi «Non posso confermarlo» e cita
  file:riga o la misura.»
- «Misura prima di correggere. Ogni correzione ha un interruttore per spegnerla e un
  controllo automatico verde con la correzione e rosso senza.» Il rosso/verde lo rifà
  sempre la madre, sulla build, prima di pubblicare (spegni l'interruttore con `sed`,
  lancia la prova, riaccendilo con `sed`; mai `git checkout` per ripristinarlo).
- «Niente force push. Committa e pubblica spesso: il container può riavviarsi.»
- «mandami notifica quando pubblichi in produzione» (notifica sul telefono).
- «Non committare mai `.env`».
- Nessun nome o identificativo di modello nei file del repository né nei messaggi di commit.
- Uccidi i processi per PID, mai `pkill -f`. Mai disattivare la verifica TLS.
- Non aprire PR se il PO non lo chiede.
- Non toccare le sessioni, i trigger e i repository di altri lavori del PO (carriere, CPM,
  Valmora, Delia, Korward, fantacalcio): «carrier manager non lo devi toccare».
- Lo schermo intero (immersiva) nell'app Android non torna: «Niente immersiva, mai più»
  (2 novembre). `DISPLAY_MODE` resta `default`.

## 3. Rilascio: la sequenza obbligatoria

1. **Gate tutto verde** sul commit da pubblicare. `npm run verifica` dura più delle 2 ore
   concesse a un comando in background: eseguilo **a pezzi**, cioè ogni comando di
   `tools/verifica-tutto.mjs` uno dopo l'altro, annotando l'uscita di ognuno, con
   `npm run livelli -- 1 100` e `npm run livelli -- 101 200` al posto di `livelli`.
   Script pronto in § 7. Ultima misura (4 novembre): 34 controlli in circa 32 minuti,
   più circa 8 minuti per ogni metà dei livelli.
2. **Rosso/verde** di ogni interruttore nuovo (vedi § 2).
3. Merge su `main` con `git merge --no-ff` (nessun force push), push.
4. Aspetta che **il sito serva il pacchetto nuovo** (`https://antoniovairo-rgb.github.io/Plinto/`,
   il file `assets/index-*.js` contiene la versione) **e** che la CI del merge sia verde
   («verifica» e «pubblica su Pages»). Solo allora la versione è «pubblicata».
   Errore già fatto una volta: segnare «pubblicata» prima che il sito si aggiornasse.
5. Aggiorna ROADMAP, BACKLOG, DECISIONI; notifica al PO («Pubblicato — PLINTO x.y.z ...»);
   lancia una figlia di **collaudo** sul sito pubblicato.
6. Le versioni solo sito tengono il `versionCode` Android (oggi **11916**), ma
   `versionName` in `android/app/build.gradle` deve essere uguale alla `version` di
   `package.json` (lo controlla `tests/android.test.js`).

## 4. Stato al 5 dicembre 2026

- **Produzione**: sito alla **1.22.2** (merge `bd3ac96`, pubblicata il 4 novembre, collaudata).
  `main` è a `69fa363` più questo file.
- **Play Store**: in produzione la **11915** (1.21.25), approvata il 2 novembre. L'app apre il
  sito, quindi il gioco nuovo (Torre compresa) arriva a tutti senza AAB nuovo. La **11916**
  (cambia solo `versionCode`/`versionName`) è facoltativa: serve per «Novità» e numero di
  versione. Il PO non l'ha ancora caricata. Note pronte in `android/NOTE-DI-RILASCIO.md`.
- **Scheda dello Store**: testi in `android/SCHEDA-PLAY-STORE.md` (verificati sul codice il
  5 novembre), schermate rifatte sulla 1.22.2 in `store/` (`04fde88`), video con la Torre in
  apertura in caricamento su YouTube da parte del PO il 5 novembre (PO-045): che sia stato
  pubblicato e collegato alla scheda non è confermato. Il 5 novembre il PO stava compilando
  la dichiarazione dello stato commerciante come «non commerciante» (scadenza febbraio 2027):
  che l'abbia salvata non è confermato, chiediglielo.
- **CI**: le ultime due esecuzioni su `main` (11 novembre, `23ef886` e `69fa363`, commit di soli
  registri) sono rosse per un guasto di rete di GitHub: `Temporary failure resolving
  'security.ubuntu.com'` al passo «Browser per le prove» / «La build funziona da una
  sottocartella», prima di qualsiasi prova. Il rilancio unico concesso è già stato speso.
  Il sito non ne è toccato. **Controlla che la CI torni verde col prossimo commit**; se il
  guasto si ripete, è la voce da aprire (scelta 1 del PO: per ora solo tenerlo d'occhio).
- **Nessuna figlia al lavoro, nessun controllo programmato attivo.**

### Voci aperte, in ordine di priorità proposto

| Voce | Cosa | Stato |
|---|---|---|
| PO-044 | Accessibilità: D1 tappa con il fuoco sotto le schede fisse della mappa (`.pl-opere-fila` sticky, `src/styles/app.css:2266-2277`); O2 `aria-describedby` nella domanda di PO-043 (`ConfermaDoppia.jsx`); D2 con Tab il fuoco esce dalle finestre `aria-modal` (misurato sull'avviso della Torre il 7 novembre; da misurare anche su `ConfermaDoppia`) | decisa dalla madre, aspetta l'ok del PO per partire |
| PO-046 | Chiave doppia in `src/ui/Plancia.jsx:135` (`key={svuotata}` contro le caselle `key={i}`): avviso di React quando la griglia si svuota a una mossa fra 0 e 80 | aperta, da fare insieme a PO-044 |
| PO-034 | Fuoco e scelta del pezzo dopo gli attrezzi con la tastiera | aperta |
| PO-016, PO-018 | Fine livello su finestre basse da PC; «dal 11» nella fascia dell'atto | aperte |
| PO-020, PO-021 | Grafica di «Nuova partita libera» e «Da giocare» | in attesa della prova del PO sul telefono |
| PO-022, PO-033 | Prove instabili in CI rese diagnostiche | si osservano le corse |
| PO-035 | Telefono coricato fino a 620 px e testo al 200% | aperta |
| PO-003 | Quarta opera, La Piazza: dopo l'Arena | progetto scritto (`docs/OPERA-QUARTA.md`, ramo `opera-quarta`) |

Code minori: «più» minuscolo all'inizio di frase negli annunci (lasciato così finora);
il commento in `android/app/src/main/AndroidManifest.xml` dice ancora che l'immersiva
«torna in un pacchetto successivo» (va corretto alla prossima modifica di `android/`);
`CLAUDE.md` dice «28 file Vitest», sono 51 (704 test); `e2e-torre-aperta` contro
`vite preview` (non contro il sito) mai indagato; riallineare `opera-arena` a `main`
(`docs/USCITA-TORRE.md:92`).

### Decisioni recenti da conoscere

- **Modelli** (11 novembre): madre, gate, registri e correzioni già decise sul modello
  standard; il primo collaudo di una versione importante va a una figlia con il modello più
  capace, a prova. Se non trova più rilievi misurabili, si torna al modello standard.
- **Pacchetti esterni**: `affaan-m/everything-claude-code` valutato il 7 novembre e scartato
  (non installarlo).
- **Supabase e Netlify**: collegati all'account del PO ma **PLINTO non li usa**: nessun
  riferimento in `src/`, `package.json` o `.github/`. PLINTO è un sito statico su GitHub
  Pages (`.github/workflows/pages.yml`), con i progressi salvati nel telefono.

## 5. Ambiente: cose imparate a spese nostre

- Il repository si raggiunge dalla sessione con il clone normale. Il messaggio
  «This repository moved... Plinto.git» al push è solo un avviso: il push riesce lo stesso.
  Verifica sempre con `git fetch origin main` e il confronto degli hash.
- GitHub dalla sessione: `gh api` REST (le CI: `repos/antoniovairo-rgb/Plinto/actions/runs`,
  i log di un lavoro: `actions/jobs/<id>/logs`, rilancio: `actions/runs/<id>/rerun-failed-jobs`).
- Il container si riavvia e può perdere i cloni e i comandi in background: committa e fai
  push spesso; dopo un riavvio controlla lo stato vero (sito, CI, rami) prima di continuare.
- Playwright del progetto non trova il browser scaricato da sé: le prove usano
  `/opt/pw-browsers/chromium` (lo cercano da sole). Gli script scritti a mano devono passare
  `executablePath: '/opt/pw-browsers/chromium'`.
- In alcuni container Chromium dà `ERR_CERT_AUTHORITY_INVALID` sul sito pubblicato per il
  certificato del proxy: in quel caso le prove puntate al sito non si possono fare da lì.
  Non disattivare la verifica TLS: dillo e usa la build locale.
- Due rossi di impaginazione (`e2e-quadri` 2 px a 320x700, `recensione` 10 px a 360x640) sono
  comparsi solo nel container di una figlia, anche sulla versione già pubblicata, e verdi
  nel container della madre: dipendono dall'ambiente (probabilmente i font), non dal codice.
- Il video dello store (`npm run video`) esce in WebM; YouTube lo ha accettato. La
  conversione in MP4 richiederebbe installare un ffmpeg completo, negato dai permessi.
- Mai cambiare ramo in una cartella mentre un gate ci sta girando dentro.

## 6. Come si scrive il compito di una figlia

Il compito deve stare in piedi da solo: la figlia parte dal repository, non da questa chat.
Dentro ci vanno sempre:
- chi è (figlia della sessione madre di PLINTO), lingua italiana;
- i file da leggere prima (rapporti, voci di BACKLOG, righe di DECISIONI);
- che cosa fare, sul ramo indicato, e che cosa **non** fare (niente force push, niente PR,
  niente pubblicazione, `src/` non si tocca nei collaudi);
- la regola dell'interruttore e del rosso/verde con le uscite misurate;
- il gate a pezzi, se tocca il codice;
- il rapporto da scrivere in `docs/sviluppo/` (RAPPORTO-PO-NNN.md o COLLAUDO-x.y.z.md), con
  le scelte rimaste aperte in 2-3 opzioni, la consigliata per prima;
- il testo «Non inventare: se qualcosa non è verificabile scrivi «Non posso confermarlo»»;
- le righe finali dei commit indicate dalla sessione (attribuzione), senza nomi di modello;
- processi per PID, mai `pkill -f`; mai committare `.env`.

Classificazione dei rilievi nei collaudi: **E** errore che blocca o perde dati, **D** difetto
visibile, **O** osservazione.

## 7. Script del gate a pezzi

Da lanciare in background dalla cartella del clone, sul commit da pubblicare. Scrive
`riepilogo.txt` con l'uscita e la durata di ogni comando e `FINE` alla fine.

```bash
#!/bin/bash
cd "$(dirname "$0")"   # oppure: cd <cartella del clone>
OUT=./gate-uscite; mkdir -p "$OUT"; : > "$OUT/riepilogo.txt"
echo "commit $(git rev-parse --short HEAD)" >> "$OUT/riepilogo.txt"
for s in versione-servita test contrasti build comunicazioni e2e e2e-quadri e2e-trionfo \
  e2e-torre-aperta e2e-po041 e2e-ripresa e2e-po008 e2e-salvataggio e2e-sicurezza \
  e2e-attrezzi e2e-scenografie guida annulla incitamenti archivio condivisione recensione \
  correzioni anteprima indietro impaginazione home-spiegazione geometria precisione \
  prova-pages installazione prova-desktop e2e-schermi soak; do
  t0=$(date +%s)
  if [ "$s" = test ]; then npm test > "$OUT/$s.log" 2>&1; else npm run "$s" > "$OUT/$s.log" 2>&1; fi
  echo "$s uscita=$? $(( $(date +%s)-t0 ))s" >> "$OUT/riepilogo.txt"
done
for r in "1 100" "101 200"; do
  t0=$(date +%s); npm run livelli -- $r > "$OUT/livelli-${r// /-}.log" 2>&1
  echo "livelli $r uscita=$? $(( $(date +%s)-t0 ))s" >> "$OUT/riepilogo.txt"
done
echo FINE >> "$OUT/riepilogo.txt"
```

Prima di usarlo, confronta l'elenco con quello di `tools/verifica-tutto.mjs`: se nel gate è
stato aggiunto un comando, aggiungilo qui. La cartella `gate-uscite/` non va committata.
