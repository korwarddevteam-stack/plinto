# PO-058: una novità di gioco per ogni opera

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
riuscite chiesta; qui sotto la verifica con altre 100 partite per livello:

| Capitolo | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ponte | 99% | 93% | 88% | 77% | 67% | 57% | 52% |
| Torre | 99% | 94% | 83% | 75% | 68% | 58% | 49% |
| Arena | 96% | 91% | 84% | 74% | 64% | 54% | 47% |

**La difficoltà equilibrata** («Sulla difficoltà vedi tu, rendila equilibrata», 24 dicembre 2026).
I livelli della prima prova, rimisurati con 100 partite ciascuno, erano graduali in media ma non
uno per uno. Adesso la taratura usa 160 partite invece di 40, e 400 dove la verifica non torna:

| | Prima | Adesso |
| --- | --- | --- |
| Distanza tipica dalla riuscita voluta | 7,4 punti | 4,2 |
| Livelli fuori di oltre 15 punti | 16 | 2 |
| Salti di oltre 15 punti fra livelli vicini | 35 | 4 |

- I due fuori misura sono il 172 e il 198. Rimisurati con 400 partite danno 73% (chiesto 63%) e
  42% (chiesto 49%): una mossa in più o in meno li sposterebbe ancora di più.
- 22 livelli su 300 chiedono un po' meno di quanto voleva la ricetta (5, 4 e 13 per opera): con
  l'obiettivo pieno nessuna griglia arrivava alla riuscita voluta.
- La misura è di un giocatore artificiale. Che a una persona sembrino equilibrati: Non posso
  confermarlo, lo dice chi li prova.
- Dove c'è acqua non si chiude niente: contandola come piena, il fiume regalava una riga a ogni salita.
- `mazzo` in un livello è un altro ordine dei pezzi. Con un ordine solo, trenta livelli
  dell'Arena chiedevano meno dei precedenti e tre erano impossibili.
- Una partita lasciata a metà su un livello rifatto non si riprende (`firma` in `useQuadro.js`).

Controlli eseguiti: `npm test` (765 verdi); nel browser `e2e-novita` (un livello per opera vinto in
3D e nella grafica leggera, casella per casella come il motore), `e2e-arena`, `e2e-quadri`,
`e2e-trionfo`, `e2e-torre-aperta`, `e2e-po008`, `e2e-po041`, `e2e-ripresa`, `annulla`, `correzioni`,
`impaginazione`, `anteprima`, `precisione`, `recensione` e `caccia-bug`; i 300 livelli
sono stati giocati e vinti nel browser (`npm run livelli`). `e2e-novita` è stato fatto fallire di
proposito in cinque modi: due non li trovava, ed è stato corretto. **Non eseguiti**: il gate intero
e i telefoni veri.

Prova per il PO: `/mnt/project-files/novita/prova-livelli.py` su una copia del repo.

## Istruzioni più semplici (dopo la 2.1.0, per la 2.1.1)

Il PO, il 24 dicembre, aprendo il livello 3 della 2.1.0: «non c'ho capito una mazza, più semplice e
chiare le indicazioni». C'erano tre riquadri di testo, circa sessanta parole, e nessuna figura.

- Ogni cosa da sapere è **una figura che si muove e una frase sola** (`src/ui/Esempio.jsx`): carro,
  fiume, crollo, vento, spettatori, sabbia, e anche «chiudi una riga» e i gradini.
- Il consiglio («Come fare») compare solo dopo un tentativo andato male.
- Con le animazioni spente l'esempio resta fermo sul fotogramma che dice di più.
- Coi caratteri al doppio la frase scende sotto la figura; col telefono coricato i pulsanti si affiancano.
- `tests/esempio.test.js` controlla che le scene rispettino le regole che raccontano; `e2e-novita` N5
  guarda la presentazione vera. Fatti fallire di proposito tutti e due. N5 ha trovato un difetto
  vero: animazioni e consiglio erano passati alla schermata di fine livello invece che a questa.
- `e2e-trionfo` cercava «i massi» al 101, che non ne ha più: contava la classe del crollo. Ora guarda il crollo.

Verdi: `npm test` (772), `e2e-novita`, `e2e-quadri`, `e2e-trionfo`, `e2e-arena`, `e2e-omogenea`,
`impaginazione`, `comunicazioni`. **Non eseguiti qui**: gate intero, telefoni veri.

## Che cosa manca

La scelta del PO sui progressi, il suo sì alle istruzioni nuove, poi versione, changelog e gate.
