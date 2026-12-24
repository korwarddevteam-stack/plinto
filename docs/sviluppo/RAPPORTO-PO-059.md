# PO-059: una novità di gioco per ogni opera

24 dicembre 2026. Il PO ha scelto **«A+B»**: tutte e due le novità in ogni opera. I 300 livelli
sono rifatti sul ramo; **niente è pubblicato**: aspetta la prova del PO, poi il gate intero.

Richiesta: «Qualche specificità nuova per ogni opera? Così giustifica realmente la perdita delle
partite / salvataggi precedenti». Lettura della figlia: regole di gioco, non solo aspetto.

## Le proposte

| | Ponte | Torre | Arena | Livelli | Progressi |
| --- | --- | --- | --- | --- | --- |
| **A. Ogni opera si gioca in un modo diverso** (consigliata) | **Il carro**: unisci le due sponde con blocchi che si toccano; il carro passa e la strada sparisce | **Il crollo**: quando chiudi qualcosa tutti i blocchi cadono, e cadendo possono chiudere altro | **Gli spettatori**: costruisci i gradini e fai sedere chi sta sui blocchi | 300 da rifare | si possono tenere, o ripartire da 1 |
| **B. Il cantiere si ribella** | **Il fiume sale** ogni poche mosse e scende quando chiudi | **Il vento** sposta tutti i blocchi di una casella | **La sabbia** riempie due caselle vuote | 300 da ritarare | si possono tenere, o ripartire da 1 |
| **C. La squadra del cantiere** | Il carpentiere riempie i buchi di una riga | La gruista sposta un blocco | Lo scalpellino spezza una casella e quelle intorno | griglie di oggi, mosse da ritarare | si tengono |

- A cambia l'obiettivo e il modo di pensare di ogni opera. B lascia l'obiettivo e aggiunge un
  avversario. C aggiunge un aiuto, vicino agli attrezzi che ci sono già: è la meno nuova.
- L'Arena resta senza massi (scelta del PO del 22-23 dicembre); i massi restano nella Torre.
- Partita libera e Sfida del giorno non cambiano: i record restano confrontabili.
- I progressi sono salvati per numero di livello, quindi tecnicamente restano anche rifacendo i
  livelli. In quel caso i record di mosse parlano di livelli diversi, e chi è già nella Torre non
  incontra la novità del Ponte se non torna indietro. Azzerare è una scelta del PO, a parte.

## La prova

`prove/novita/`: 18 livelli (tre per novità, A e B) con il motore e la grafica 3D veri. C è solo
descritta. Si costruisce con `node prove/novita/costruisci.mjs <file.html>`.

- Regole: `src/core/novita.js`, funzioni pure; `placePiece` le chiama solo se il livello ha
  `novita`. Nessun livello pubblicato ce l'ha. `rngState` non si tocca.
- `lastMove.film` elenca i passi in ordine (cade, chiude, cade...) e `tavolo.js` li mostra.

## Misure

Giocatore artificiale, 60 partite per livello (`node prove/novita/misura.mjs 60`). Riuscite entro
le mosse concesse, livelli 1, 2 e 3 di ogni novità:

| Novità | 1 | 2 | 3 | Mosse in cui succede |
| --- | --- | --- | --- | --- |
| Il carro | 100% | 95% | 72% | 17-24% |
| Il crollo | 78% | 82% | 60% | 31-33% |
| Gli spettatori | 88% | 43% | 38% | 19-25% |
| Il fiume | 98% | 90% | 92% | 39-65% |
| Il vento | 93% | 62% | 88% | 23-49% |
| La sabbia | 77% | 75% | 45% | 24-32% |

- Sono livelli di prova, non tarati: la salita non è regolare (vento e fiume, terzo livello).
- Tutti si possono vincere. Che siano divertenti: Non posso confermarlo, lo dice chi li prova.
- Giocato in Chromium il primo livello di ogni novità, 390x844 (il crollo a 360x640): vinti
  tutti, nessun errore. Fluidità su telefoni veri: Non posso confermarlo.
- `npm test`: 756 prove verdi, 11 nuove in `tests/novita.test.js`. Il gate non è stato eseguito.

## Dopo la scelta: i 300 livelli

`tools/genera-livelli.mjs` (uno per tutte e tre le opere, al posto dei due di prima). Nel primo e
secondo capitolo c'è la prima novità, nel terzo la seconda da sola, dal quarto anche insieme.
Il tetto di mosse di ogni livello è il più piccolo che dà al giocatore artificiale la quota di
riuscite chiesta (40 partite); qui sotto la verifica con altre 20 partite per livello:

| Capitolo | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ponte | 98% | 94% | 86% | 76% | 67% | 59% | 53% |
| Torre | 99% | 92% | 84% | 71% | 62% | 57% | 55% |
| Arena | 98% | 90% | 81% | 70% | 57% | 49% | 51% |

- Venti partite per livello sono poche per giudicarne uno solo: il 283 ne vince 4 su 20 con una
  quota chiesta del 54%. Le medie per capitolo sono la misura che conta.
- Dove c'è acqua non si chiude niente: contandola come piena, il fiume regalava una riga a ogni salita.
- `mazzo` in un livello è un altro ordine dei pezzi. Serve all'Arena: con l'ordine di prima trenta
  livelli chiedevano meno dei precedenti, e tre erano impossibili.
- Una partita lasciata a metà su un livello rifatto non si riprende (`firma` in `useQuadro.js`).

Controlli eseguiti: `npm test` (765 verdi); nel browser `e2e-novita` (un livello per opera vinto in
3D e nella grafica leggera, casella per casella come il motore), `e2e-arena`, `e2e-quadri`,
`e2e-trionfo`, `e2e-torre-aperta`, `e2e-po008`, `e2e-po041`, `e2e-ripresa`, `annulla`, `correzioni`,
`impaginazione`, `anteprima`, `precisione`. **Non eseguiti**: il gate intero, i 300 livelli giocati
nel browser, i telefoni veri. I controlli nuovi non sono ancora stati fatti fallire di proposito.

Prova per il PO: `/mnt/project-files/novita/prova-livelli.py` su una copia del repo.

## Che cosa manca

La scelta sui progressi, il parere del PO sui livelli, poi `PUBBLICATE` a `true` nel generatore,
versione, changelog e gate.
