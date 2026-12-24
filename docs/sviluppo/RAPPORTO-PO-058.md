# PO-058: una novità di gioco per ogni opera

Proposte e prova giocabile, 24 dicembre 2026. **Niente è nel gioco pubblicato**: si sviluppa la
proposta che sceglie il PO, dopo l'uscita della 2.0.0. Ramo di partenza: `0a0841c` (2.0.0).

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
- Giocato in Chromium il primo livello di ogni novità, 390x844 (il crollo anche a 360x640): vinti
  tutti, nessun errore. Fluidità su telefoni veri: Non posso confermarlo.
- `npm test`: 756 prove verdi, 12 nuove in `tests/novita.test.js`. Il gate non è stato eseguito.

## Se si sceglie, che cosa manca

Generatore e giocatore artificiale per le regole nuove, i 300 livelli, la grafica leggera (la
prova è solo in 3D), aiuto e presentazione dei livelli in italiano e inglese, lettori di schermo,
gate intero. L'esito della scelta va in `docs/governo/DECISIONI.md`.
