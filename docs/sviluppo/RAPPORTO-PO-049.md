# PO-049 — L'Arena (201-300): preparazione che vale per qualunque regola

22 dicembre 2026. Base: `main` a `cf18fe8` (1.22.2). La regola di gioco non è ancora scelta:
qui non c'è nessuna meccanica e nessun livello nuovo. Per il giocatore non cambia niente.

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
