# PO-049 — L'Arena (201-300): preparazione che vale per qualunque regola

22 dicembre 2026. Base: `main` a `cf18fe8` (1.22.2). Questa prima parte precede la scelta della
regola; il prototipo dei gradini è in fondo. Per chi gioca oggi non cambia niente.

## Trovato e corretto

**La Torre non era protetta dalla riscrittura.** `tools/genera-quadri.mjs` la segnava
`pubblicata: false` anche dopo l'uscita (1.22.0): `QUADRI_OPERA=torre node
tools/genera-quadri.mjs` avrebbe riscritto cento livelli già giocati. Adesso è `true`.
- Lanciato lo strumento: si ferma con «L'opera "torre" e' gia' pubblicata».
- `tests/opere.test.js` controlla la protezione e l'impronta dei cento livelli della Torre.
  Rimesso `false`: 1 rosso, 19 verdi. Con `true`: 20 verdi.

## Predisposto per una terza opera

- **Avviso «è aperta»** (`App.jsx`, interruttore `AVVISO_TORRE` invariato): quale opera
  annunciare lo decide `operaDaAnnunciare` (`progressi.js`), non più il nome «torre». La
  chiave salvata sui telefoni resta `avvisoTorre`: chi l'ha già visto non lo rivede. I testi
  stanno in `avvisoOpera.testi.<opera>`; quello della Torre è identico a prima.
- **Guida e regole**: ogni opera ha il suo segnaposto nella frase (`conLivelliDelleOpere`).
- **Schede della mappa** (`app.css`): larghezza minima tolta e nome che può andare a capo.
- **Test**: non danno più per scontato che le opere siano due.

## Prova con un'opera finta

In una copia fuori dal repository, cento livelli della Torre rinumerati 201-300.
- La mappa mostra tre schede e l'avviso compare a Torre finita.
- Schede a 320, 360 e 412 px, italiano e inglese. Prima, col testo delle schede raddoppiato,
  la terza usciva dalla fila di 64 px a 320 e di 24 a 360; dopo sta dentro. Al 200% resta uno
  sbordo del testo dentro la scheda fino a 8 px, a 320 px. A 320 px e testo normale il
  lucchetto va a capo sotto «L'Arena».
- Vitest: 706 verdi e 3 rossi, tutti attesi: due vogliono «300 livelli» nell'anteprima dei
  collegamenti (`index.html`), uno rifiuta i nomi doppi della copia finta.

## Da fare quando la regola è scelta

- `src/config/opere/arena.js` generato, riga in `ELENCO` (`src/config/quadri.js`), atti e
  motivi in `tools/genera-quadri.mjs` (`pubblicata: true` solo nel rilascio che la pubblica).
- Testi it/en: nome, sette atti, avviso, festa, opera chiusa, frase della guida, aiuto.
- `index.html` e `tools/immagine-store.mjs:153`: da 200 a 300 livelli.

## Controlli eseguiti sul ramo

Vitest 51 file, 709 prove verdi. `e2e-torre-aperta`, `guida`, `e2e-trionfo` e `npm run build`:
uscita 0.

## Non girato

- Il gate intero (`npm run verifica`, circa 2 h 25 min): va fatto prima di un rilascio.
- CI: non verificata su questo ramo. Telefoni veri: nessuno.
- Le tre schede non hanno una prova nel gate: senza una terza opera non c'è cosa misurare.
  Va aggiunta insieme all'Arena.

# Seconda parte: il prototipo dei gradini

Regola scelta dal PO: «Un gradino sopra l'altro». Schermate: `po049/gradini.png`.

- **Motore**: valore `GRADINO` in `src/core/grid.js`; `righeDaPosare` dice quali righe
  diventano pietra. Vale solo se il livello chiede l'obiettivo `gradini` (`haGradinata`).
- **A schermo**: riga di turno tratteggiata, segno diverso per le caselle che diventano pietra
  e non spariscono, pietra chiara (il masso è grigio), regola detta prima di ogni livello.
- **Prove**: `tests/gradini.test.js` (12 casi) e la gradinata dentro `tools/caccia-bug.mjs`.
  Il caso del salvataggio era rosso alla prima corsa: la partita ripresa perdeva la regola.

## Quanti gradini regge la griglia

Giocatore artificiale che mira ai gradini, 36 partite, griglia vuota, tetto di 90 mosse:

| Gradini | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Quadranti come sempre | 36 | 35 | 2 | 1 | 1 | 0 | 0 | 0 |
| Quadrante con gradino mai chiuso | 36 | 36 | 36 | 36 | 34 | 31 | 15 | 0 |

Il blocco al terzo: con due righe di pietra a un quadrante in fondo mancano tre caselle, che
sparivano appena messe. Da qui l'eccezione sui quadranti.

## I dieci livelli di prova

Generati da due file di prova, tolti il 23 dicembre: li sostituiscono i cento livelli (terza parte). Riuscite su 20 partite diverse da quelle della taratura:

| Livello | 201 | 202 | 203 | 204 | 205 | 206 | 207 | 208 | 209 | 210 |
|---|---|---|---|---|---|---|---|---|---|---|
| Gradini | 1 | 2 | 2 | 3 | 3 | 4 | 4 | 4 | 5 | 5 |
| Mosse | 19 | 25 | 19 | 19 | 34 | 29 | 27 | 26 | 23 | 31 |
| Riuscite | 20 | 19 | 17 | 16 | 15 | 14 | 18 | 18 | 14 | 11 |

207 e 208 vengono più facili del 206: la curva va lisciata nel generatore dei 100. Il giocatore
artificiale non è una persona: quanto siano belli o difficili lo dice la prova del PO.

## Controlli e cosa manca

- Vitest 722 prove verdi, `e2e-torre-aperta` verde, build riuscita. Nella versione di prova due
  livelli giocati nel browser trascinando i pezzi, a 390x844: 205 vinto, 210 perso a 4 gradini
  su 5, nessun errore di pagina.
- Non girati: gate intero, telefoni veri, orizzontale e testo al 200% con i gradini.
- Da fare con i 100: generatore, nomi dei capitoli (da confermare), aiuto, controllo nel gate.
- Confermato dal PO il 23 dicembre: si parte facile e poi si sale; niente massi.

# Terza parte: i cento livelli (23 dicembre 2026)

Richiesta del PO: «si mi diverte, sempre 100 livelli con difficoltà graduale».

`tools/genera-arena.mjs` scrive `src/config/opere/arena.js`. La ricetta decide i gradini; il
tetto di mosse è il più piccolo che dà al giocatore artificiale la quota di riuscite del
livello, che scende in linea retta dal 100% del 201 al 45% del 300. Quaranta partite per
tarare, altre venti per verificare. Media delle verifiche per capitolo:

| Capitolo | Sotterranei | Piano | Podio | Gradinate | Arcate | Uscite | Velario |
|---|---|---|---|---|---|---|---|
| Livelli | 201-210 | 211-224 | 225-240 | 241-258 | 259-276 | 277-292 | 293-300 |
| Gradini | 1-2 | 2-3 | 3-4 | 3-5 | 4-5 | 4-5 | 5-6 |
| Riuscite | 100% | 90% | 81% | 74% | 64% | 53% | 51% |

Rigenerato da zero una seconda volta: file identico, byte per byte.

Il singolo livello oscilla intorno alla linea: con venti partite la misura è grossolana. Il
giocatore artificiale non è una persona. Due livelli (205 e 268) non riuscivano su nessuna
griglia con i gradini della ricetta: il generatore ne chiede uno in meno.

I nomi dei capitoli sono una proposta, non confermata dal PO.

## Controlli

- Tutti i cento livelli giocati e vinti nell'app col browser (`npm run livelli`, 201-300).
- Nuovo controllo nel gate, `npm run e2e-arena`: avviso, tre schede in 8 formati e 2 lingue
  (anche testo raddoppiato), quattro livelli vinti col mouse in verticale e in orizzontale, aiuto.
- Verdi: `e2e-trionfo` (la festa finale adesso è dell'Arena), `e2e-torre-aperta`,
  `e2e-po008`, `e2e-po041`, `guida`, `comunicazioni`, `npm run build`. Vitest: 734 prove verdi.
- `tests/progressione.test.js` ha trovato il 207 con 5 mosse: ora il minimo è 8.
- Non girati: gate intero, telefoni veri, CI.

## Prima di pubblicare

Ok del PO sui livelli, gate intero, `PUBBLICATA = true` nel generatore e impronta dei cento
livelli in `tests/opere.test.js`, versione e changelog, schede e immagini degli store.
