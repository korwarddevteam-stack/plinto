# PO-051: «spingi tanto sulla grafica!»

Richiesta del PO del 24 dicembre 2026, precisata lo stesso giorno: «tutto il gioco intendo».

## Che cosa vede il giocatore

- **Tre mondi.** Ponte di notte sul fiume, Torre al crepuscolo sulla città, Arena al tramonto.
  Cambiano fondi, pannelli, caselle superate e barra dell'avanzamento.
- **L'opera si costruisce.** Dieci parti, una ogni dieci livelli, e nella parte in corso un
  pezzetto a ogni livello. Il resto è tratteggiato in ottone, con Plinto al lavoro sopra.
  Si vede nella home, in cima alla mappa, a livello vinto e, intera, nella festa finale.
- I sei colori dei blocchi, la griglia e la cornice d'ottone non cambiano.

Prima e dopo: `po051/home.jpg`, `po051/mappa.jpg`, `po051/partita.jpg`.

Dove non c'è spazio la scena in primo piano non si mostra: home sotto i 720 px di altezza,
livello vinto sotto i 780, festa finale sotto i 761. Restano i colori e il paesaggio dietro.

## Come è fatto

`src/ui/Scena.jsx` (disegni SVG nel codice, nessun file e nessuna dipendenza),
`src/ui/Telaio.jsx` (la radice di ogni schermata), `src/styles/mondi.css`.
Interruttore: `SCENE_DELLE_OPERE`.

## Difetti trovati e corretti

- **Scritte piccole nel riquadro dell'obiettivo a 2,8:1** (serve 4,5:1): misurate con la tinta
  d'ottone che c'è dalla 1.21.0. Il fondo è tornato scuro.
- **Griglia tagliata a telefono coricato, 640x360** (collaudo 1.23.0): usciva di 17 px nei
  livelli 259 e 283, e la frase con due obiettivi era tagliata nel 200 in inglese.
  Interruttore `CORICATO_SENZA_TAGLI`.
- **PO-050**, invito a recensire sotto la barra: `npm run recensione` rosso di 10 px su `main`
  (con Inter), verde qui.

## Rosso e verde

| Controllo | Con la correzione | Senza |
| --- | --- | --- |
| `npm run e2e-scene` (nuovo, nel gate) | verde | `SCENE_DELLE_OPERE` spento: «la home non ha la scena» |
| `npm run e2e-scene`, contrasto sui pixel | verde | fondale a opacità 0,75: 126 testi sotto soglia |
| `npm run impaginazione` (casi nuovi, 640x360) | verde | `CORICATO_SENZA_TAGLI` spento: griglia fuori di 17 px |
| `npm run recensione` | verde | `main`: fuori di 10 px |

Fluidità, 120 mosse, stessa macchina: mediana 16,7 ms e p95 16,7 ms prima e dopo, zero
fotogrammi sopra i 50 ms. Nodi nella pagina a inizio prova: da 182 a 278.

## Uscite dei controlli

Verdi: test, build, contrasti, e2e, e2e-trionfo, e2e-torre-aperta, e2e-arena, e2e-po041,
e2e-ripresa, e2e-po008, e2e-salvataggio, e2e-sicurezza, e2e-attrezzi, e2e-scenografie, guida,
annulla, incitamenti, archivio, condivisione, recensione, correzioni, anteprima, indietro,
impaginazione, home-spiegazione, geometria, precisione, prova-pages, installazione,
prova-desktop, comunicazioni, e2e-scene, soak (120 e 150 mosse, non le 400 del gate).
`e2e-schermi` a pezzi: tablet, PC, coricati, testo al 200%, lanci. I 300 livelli, giocati nell'app
con la grafica nuova, si vincono tutti.

Rosso: `e2e-quadri`, fine del livello a 320x700 che scorre di 2 px. È il rosso già noto con il
carattere Inter di questo container (RAPPORTO-PO-049, collaudo 1.23.0); rifatto con Roboto e con
Liberation Sans, è verde.

Un giro di `e2e-schermi` fatto mentre modificavo i file ha dato un rosso a 800x360; rifatto a
file fermi, i formati coricati sono verdi.

## Dopo la CI della 1.23.0

La CI della 1.23.0 (run 51460933668, `36784d2`) è rossa in 1 controllo su 36: `e2e-arena`, «mancano
43 livelli» tagliato a 360x800 con il testo al 200%. Il runner non ha Inter e usa Liberation Sans.
Con lo stesso carattere qui il rosso si ripete uguale, e ne esce un altro in `e2e-scene`: il
consiglio dell'Arena a 4,44:1. Corretti entrambi; aggiunto a `e2e-arena` il caso 320x700 al 200%.
I controlli nel browser sono stati rifatti con Liberation Sans, tranne i 300 livelli, giocati prima
di queste due correzioni di solo stile: li rifà la CI.

## Non girato

Telefoni veri (colori e fluidità su
schermi e processori reali: Non posso confermarlo).
