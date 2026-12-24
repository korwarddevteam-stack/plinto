# PO-054: la nuova era di PLINTO

Valutazione e sviluppo del 24 dicembre 2026. Il PO ha scelto «Subito tutto in 3D». Non pubblicato.

## I salvataggi e il cambio di indirizzo

- I progressi stanno in `localStorage` (`src/persistence/storage.js`), che il browser tiene
  separato per indirizzo: su `plinto-ccl.pages.dev` chi giocava su `github.io` riparte da zero,
  ma i suoi dati restano sul telefono, sotto il vecchio indirizzo.
- Il 24 dicembre alle 10:48 UTC `https://antoniovairo-rgb.github.io/Plinto/` risponde di nuovo
  (HTTP 200, gioco 1.22.2). Non posso confermare che resti aperto.
- Prova con Chromium sui due siti veri: 57 livelli seminati sul vecchio, «Copia il testo»,
  incollati sul nuovo, «Unisci ai miei»: 57 livelli sul nuovo. Il codice di oggi basta.
- Chi ha già aperto il vecchio sito lo riapre anche senza rete (service worker): provato con la
  rete staccata. Si può esportare anche se il sito tornasse giù.
- Recupero automatico, non provato: una pagina sul vecchio indirizzo che passa i progressi al
  nuovo con un collegamento. Serve poter pubblicare dal vecchio account GitHub.

## Le prove

Pagina privata con tre scene Three.js 0.160; le due con la griglia usano il motore vero.

| Prova | Che cosa cambia | Progressi |
| --- | --- | --- |
| La città | La mappa diventa una città in 3D che cresce a ogni livello | restano |
| Tutto in 3D | Anche la griglia è in rilievo, davanti all'opera | restano |
| Il mosaico | Si vince scoprendo il disegno sotto la griglia; i massi si rompono | restano se vale solo per la Piazza; da azzerare se si rifanno i 300 livelli |

## Misure

- Three.js 0.160 completo: 167 kB compressi; il gioco 1.24.0 ne ha 131,5 di JavaScript. È una
  dipendenza nuova: oggi sono ammesse solo `react` e `react-dom`, quindi va decisa.
- Il mosaico su tutte le 81 caselle, 12 partite di un giocatore automatico semplice: 7 finite,
  in 52-154 mosse. Troppo lungo per un livello: servono disegni più piccoli.
- Fluidità su telefoni veri: Non posso confermarlo. Qui non c'è scheda grafica; la pagina mostra
  le immagini al secondo del telefono che la apre.

## Il gioco in 3D (dopo la scelta)

- Interruttore: `TRE_DIMENSIONI` in `src/ui/tre/supporto.js`. Spento, il gioco è la 1.24.0.
- `palcoscenico.js`: una tela sola che passa da una schermata all'altra; disegna solo quando
  qualcosa si muove; se è lento cala i pixel, poi le ombre, poi passa alla grafica leggera.
- `tavolo.js`: legge dove stanno le caselle vere e ci disegna sotto i blocchi. La camera è
  decentrata, quindi il piano della griglia non si deforma.
- `citta.js`: Ponte, Torre e Arena in un posto solo, costruiti coi progressi salvati; una casa
  ogni tre livelli. È la mappa, lo sfondo della home e della fine del livello.
- Aiuto aggiornato («Il percorso»), italiano e inglese. Regole e livelli non toccati.

### Controlli

- `npm test`: 741 prove passate, più le 3 nuove di `tests/tre.test.js`.
- `npm run e2e-tre` (nuovo, nel gate): verde. Rosso con `TRE_DIMENSIONI` spento; rosso con i
  blocchi spostati di mezza casella (60 problemi); rosso senza i fondi dei testi (15 problemi).
- Verdi, sulla grafica leggera e senza il carattere Inter: scene, impaginazione, precisione,
  contrasti, trionfo, quadri, partita, recensione, ripresa, po008, salvataggio, attrezzi,
  scenografie, home-spiegazione, torre-aperta, arena, po041, geometria, sicurezza,
  installazione, schermi (tablet, PC, coricato).
- La build di produzione con la sua politica di sicurezza fa girare il 3D.

### Da sapere

- Un browser senza scheda grafica prende la grafica leggera, quindi il gate prova soprattutto
  quella; il 3D lo prova solo `e2e-tre`.
- In Chromium senza scheda `failIfMajorPerformanceCaveat` non basta: si guarda anche il nome
  della scheda.
- Fluidità e batteria su telefoni veri: Non posso confermarlo.
- Il gate completo non è stato eseguito. Mancano numero di versione e voce nel changelog: si
  fanno al rilascio, dopo il parere del PO.
- Unita la 1.24.1 di main. Rifatti senza Inter: test (744), tre, scene, trionfo, arena,
  impaginazione, torre-aperta, quadri, contrasti: verdi. `e2e-arena` è stato rosso una volta
  (la home non è comparsa in 30 s) con quattro prove insieme subito dopo `npm ci`; poi verde
  due volte. Causa probabile, non dimostrata: il server di sviluppo che scopre `three` tardi.
  Ora è dichiarato in `vite.config.js`.

## Seconda prova: tre stili, scelto «Cantiere» (24 dicembre 2026)

Il PO sulla prima prova: «Va fluido, ma non vedo una nuova era. La grafica dei pezzi in coda non
è molto carina». Riferimento di gusto confermato da lui: Royal Match, solo come livello di qualità:
disegni e personaggi restano di PLINTO. Ha provato tre stili sulla stessa partita (Cantiere, Plinti,
Gemme; il codice degli altri due è nel commit 411f17a) e ha scelto **Cantiere**.

- `src/ui/tre/tavolo.js`: blocchi lucidi con un simbolo in rilievo per colore, prossimi tre pezzi
  a colori su un carretto, scie d'oro lungo righe e colonne chiuse, Plinto vivo in alto.
- `src/ui/Testata.jsx`: nei livelli obiettivo e mosse; in libera e sfida Record e punti. Plinto è
  anche il pulsante del menu.
- `src/styles/cantiere.css`: i colori e le carte in tutte le schermate, solo con la grafica 3D. La
  grafica leggera resta quella della 1.24.1.
- Le tre opere sono tutte di giorno: cambiano la luce e l'opera, non più notte e tramonto.
- Batteria: con le animazioni accese Plinto si muove 1,1 s ogni 3,2 e per il resto non si disegna
  (misurato: 27-30 quarti di secondo fermi su 36). Senza animazioni, zero disegni.
- Testi: contrasto misurato su 29 schermate a 390x844, nessuno sotto la soglia dopo le correzioni
  tranne «Le regole» 3,8:1 letto mentre passa sotto la testata scorrendo. Le scritte col contorno
  si misurano contro il contorno (`tools/contrasto-pixel.mjs`).
- `npm run e2e-tre` verde; rosso con Plinto sempre in moto e obiettivi doppi grandi (2 problemi),
  blocchi spostati di mezza casella (97), carte trasparenti (67).
- Verdi anche: test (746), e2e, quadri, scene, trionfo, arena, attrezzi, salvataggio, contrasti,
  impaginazione. Gate intero
  sul commit 0a0841c: 40 comandi su 40 verdi, compresi i 300 livelli giocati nell'app.
- Simboli da cantiere sui blocchi, su richiesta del PO: cono, martello, ingranaggio, casco, mattoni,
  chiave inglese.
