# CONSEGNE — procedura di rilascio

Come una versione di PLINTO arriva ai giocatori. Vale per il **treno di rilascio**, l'unico
thread che assegna i numeri di giro e di voce, unisce i rami e pubblica. I giri non
scrivono in `docs/governo/`: segnalano «Voce nuova: …» nel loro rapporto e il treno la
registra. Fonti: `docs/PASSAGGIO-SESSIONE-MADRE.md` (§ 3 e § 7, spostati qui il 5 dicembre
2026), il messaggio del PO del 5 dicembre 2026 (`BACKLOG.md`, PO-048) e `CLAUDE.md`,
«Rilasciare una versione». Se questo file e il codice non concordano, vince il codice:
correggi questo file.

## 1. Il ritmo

- **Rilasci senza sosta**: appena un giro finisce, il treno lo unisce, rilascia e avvia il
  giro successivo, senza chiedere conferma al PO, salvo le decisioni che spettano a lui
  (quelle che cambiano il prodotto). In corsa ci sono **4 giri** finché c'è backlog.
- **Rilasci a mano.** Nessun tag e nessun automatismo pubblica sullo store: l'AAB lo carica
  il PO dalla Play Console. Oggi i flussi di `.github/workflows/` partono solo da un push
  su `main` (e `pages.yml` anche a mano): nessuno parte da un tag, nessuno tocca il Play
  Store.
- Nessuna domanda al PO fra le 23 e le 7 (ora di Roma): si lavora e gli si lascia un
  riepilogo al mattino.

## 2. La sequenza obbligatoria

1. **Unione del giro** sul ramo `rilascio/x.y.z` (mai direttamente su `main`: ogni push su
   `main` pubblica il sito). Prima controlla che il giro sia «finito»: commit col rapporto
   sul ramo (`MANDATO-GIRO.md`, § 4).
2. **Versione.** La precedente si legge da `ULTIMO-RILASCIO.json`. Alza `version` in
   `package.json` **e** `versionName` in `android/app/build.gradle` (li confronta
   `tests/android.test.js`). Le versioni solo sito tengono il `versionCode` (oggi 11918);
   si alza solo se il PO carica un AAB. Voce in `docs/CHANGELOG.md`: cosa, perché, cosa è
   stato misurato; riga in `docs/ROADMAP.md`.
3. **Catena completa dei controlli** sul commit da pubblicare: `npm run verifica`, oppure i
   suoi comandi uno per uno con l'uscita di ciascuno annotata (script al § 4, perché il
   gate intero supera le 2 ore concesse a un comando in background). Regole:
   - al massimo **2-3 comandi in parallelo**. Quali possono girare insieme senza
     disturbarsi (porte dei server di prova, CPU) non è ancora misurato: finché non lo è,
     si tiene la fila unica dello script;
   - **un rosso si rifà una volta sola**; se è ancora rosso è un rosso vero e si dichiara,
     con il log;
   - con anche un solo rosso vero **non si pubblica**.
   Prima del gate spegni ogni `vite` rimasto acceso (per PID, mai `pkill -f`).
4. **Rosso/verde degli interruttori nuovi**, sulla build: spegni l'interruttore con `sed`,
   lancia il guardiano (deve diventare rosso), riaccendilo con `sed` (mai `git checkout`
   per ripristinarlo), rilancialo (verde). Uscite annotate in `DECISIONI.md`.
5. **Merge su `main`** con `git merge --no-ff`, push. Mai force push. Prima di dire
   «fatto» verifica che il commit sia davvero su `main` (`git fetch origin main` e
   confronto degli hash).
6. **Pubblicazione e verifica online** (dal 15 dicembre 2026 il sito è su Cloudflare Pages,
   progetto `plinto`; github.io non esiste più). Da `main` aggiornato: `npm run build`, poi
   `npx wrangler pages deploy dist --project-name plinto --branch main` col token
   `CLOUDFLARE_API_TOKEN` dell'ambiente (mai scriverlo). La versione è «pubblicata» solo quando
   `https://plinto-ccl.pages.dev/` serve il pacchetto nuovo (il file `assets/index-*.js`
   contiene la versione) **e** la CI «verifica» del merge è verde. Il deploy si verifica con
   l'API di Cloudflare (ultimo deployment di produzione: stato `success` e commit giusto) e,
   se il sito non si raggiunge dal container, lo si dice. Errore già fatto una volta: segnare
   «pubblicata» prima che il sito si aggiornasse.
7. **Registri**: aggiorna `ULTIMO-RILASCIO.json` (versione, data, commit, bundle, come è stato
   verificato), `BACKLOG.md`, `DECISIONI.md`, `docs/ROADMAP.md`.
8. **Notifica al PO** che dica **cosa vede il giocatore** (non l'elenco dei commit), poi
   lancia un giro di **collaudo** sul sito pubblicato (il primo collaudo di una versione
   importante con il modello più capace, a prova: `DECISIONI.md`, 11 novembre 2026).

Mai «fatto» senza una misura; le stime si dicono come stime.

## 3. Sicurezza

- Repository **pubblico** (korwarddevteam-stack/plinto, dal 24/12/2026, PO-052): chiunque legge file, storia e log della CI. Niente credenziali, niente email personali, niente `.env`, nessun nome
  o identificativo di modello nei file e nei commit.
- Se un controllo automatico blocca un commit o un push, non lo si aggira riformulando il
  comando: si chiede al PO di scrivere «fai il commit e il push» nel thread.
- Non si aprono PR se il PO non lo chiede.

## 4. Script del gate a pezzi

Da lanciare in background dalla cartella del clone, sul commit da pubblicare. Scrive
`riepilogo.txt` con l'uscita e la durata di ogni comando e `FINE` alla fine. Ultima misura
(4 novembre 2026): 34 controlli in circa 32 minuti, più circa 8 minuti per ogni metà dei
livelli.

```bash
#!/bin/bash
cd "$(dirname "$0")"   # oppure: cd <cartella del clone>
OUT=./gate-uscite; mkdir -p "$OUT"; : > "$OUT/riepilogo.txt"
echo "commit $(git rev-parse --short HEAD)" >> "$OUT/riepilogo.txt"
for s in versione-servita test contrasti build comunicazioni e2e e2e-quadri e2e-trionfo \
  e2e-torre-aperta e2e-arena e2e-novita e2e-finale e2e-sfida-mosse e2e-duello e2e-po041 e2e-ripresa e2e-po008 e2e-salvataggio e2e-sicurezza \
  e2e-attrezzi e2e-scenografie e2e-scene e2e-omogenea e2e-tre guida annulla incitamenti archivio condivisione recensione \
  correzioni anteprima indietro impaginazione home-spiegazione e2e-iphone e2e-sigla geometria precisione \
  prova-pages installazione prova-desktop e2e-schermi soak; do
  t0=$(date +%s)
  if [ "$s" = test ]; then npm test > "$OUT/$s.log" 2>&1; else npm run "$s" > "$OUT/$s.log" 2>&1; fi
  echo "$s uscita=$? $(( $(date +%s)-t0 ))s" >> "$OUT/riepilogo.txt"
done
for r in "1 100" "101 200" "201 300"; do
  t0=$(date +%s); npm run livelli -- $r > "$OUT/livelli-${r// /-}.log" 2>&1
  echo "livelli $r uscita=$? $(( $(date +%s)-t0 ))s" >> "$OUT/riepilogo.txt"
done
echo FINE >> "$OUT/riepilogo.txt"
```

Prima di usarlo, confronta l'elenco con quello di `tools/verifica-tutto.mjs`: se nel gate è
stato aggiunto un comando, aggiungilo qui. La cartella `gate-uscite/` non va committata.
