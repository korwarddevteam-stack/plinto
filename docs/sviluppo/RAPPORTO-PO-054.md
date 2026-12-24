# PO-054: la nuova era di PLINTO

Valutazione del 24 dicembre 2026. Nessun file del gioco è cambiato.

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
