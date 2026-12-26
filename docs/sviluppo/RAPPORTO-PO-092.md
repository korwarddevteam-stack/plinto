# PO-092: la Piazza, quattro regole da provare

26 dicembre 2026. Il PO ha scelto **«La Piazza, dopo l'Arena»** per l'inizio di febbraio 2027:
100 livelli nuovi (301-400) con due regole nuove, aperti a chi ha superato i 300 di oggi.
**Niente è pubblicato**: qui c'è la prova da cui il PO sceglie due regole su quattro.

| Regola | Che cosa fa il giocatore |
| --- | --- |
| **Il mosaico** | Sotto la griglia c'è un disegno: dove sparisce un blocco compare la tessera. Si scopre tutto |
| **Le fontane** | Si riempiono le otto caselle intorno alla fontana: si accende, e quelle si svuotano |
| **I vecchi mattoni** | Il mattone va via in due colpi: il primo lo crepa, il secondo lo toglie |
| **I piccioni** | Ogni poche mosse ne arriva uno e occupa una casella; un pezzo appoggiato accanto lo fa volare via |

## Livelli della prova, misurati

`node prove/piazza/misura.mjs 100`: cento partite del giocatore artificiale per livello.

| | Facile | Medio | Difficile |
| --- | --- | --- | --- |
| Mosaico (301-303) | 95% | 80% | 84% |
| Fontane (304-306) | 97% | 93% | 68% |
| Mattoni (307-309) | 95% | 95% | 86% |
| Piccioni (310-312) | 96% | 84% | 86% |

Quota di livelli superati. Non dice se una regola diverte: quello lo dice il PO giocando.
Fontane 306 è il più duro: qui il giocatore artificiale a volte non finisce mai, e la causa non è stata cercata.

## Che cosa è stato provato

Tutti e dodici i livelli giocati e vinti in Chromium, ogni regola almeno una volta in 3D a 390x844; a 360x640
il 3D (mattoni) e la grafica leggera (mosaico, fontane, piccioni). Nessun errore di pagina.
**Non provato**: telefoni veri, telefono in orizzontale, inglese, gate intero.

## Che cosa manca dopo la scelta

- Togliere dal codice le due regole scartate; testi in italiano e inglese; aiuto.
- I 100 livelli col generatore, a difficoltà graduale, e la scena della Piazza.
- Gate, prova su telefoni veri, pubblicazione col sì del PO.

La prova sta in `prove/piazza/`; si rifà con `node prove/piazza/costruisci.mjs <uscita.html>`.
