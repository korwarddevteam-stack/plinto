# PO-092 e PO-093: la Piazza e PLINTO Expert

27 dicembre 2026. **Niente è pubblicato**: è tutto sul ramo, e il PO ha una prova giocabile.

- 26 dicembre: il PO sceglie «La Piazza, dopo l'Arena» per l'inizio di febbraio 2027 e prova quattro regole.
- 27 dicembre: «tutto tranne i piccioni». Restano mosaico, fontane e vecchi mattoni (regole in `docs/GAMEPLAY_RULES.md`).
- 27 dicembre: chi completa i primi 100 livelli è PLINTO Expert e apre Torre, Arena e Piazza (PO-093).

## I livelli 301-400

Generati da `tools/genera-livelli.mjs piazza`. Riuscite del giocatore artificiale, cento partite per livello:

| Capitolo | Livelli | Riuscite | Mosse in media |
| --- | --- | --- | --- |
| Lo sgombero | 10 | 97% | 25 |
| Il selciato | 14 | 92% | 25 |
| L'acquedotto | 16 | 87% | 18 |
| Le botteghe | 18 | 74% | 28 |
| I portici | 18 | 62% | 26 |
| Il campanile | 16 | 52% | 32 |
| L'inaugurazione | 8 | 46% | 35 |

Le novità si imparano una per volta nei primi tre capitoli e stanno insieme dal quarto.

## Difetti trovati e corretti strada facendo

- Il piccone toglieva un blocco senza scoprire la tessera, e se toglieva l'ultimo mattone il livello non finiva.
- Col telefono coricato, in grafica leggera, la riga della novità copriva l'obiettivo (capitava già nell'Arena).
- In 3D «33/33 450/450» usciva dalla carta dell'obiettivo; nella festa del Ponte «Condividi» finiva sotto i pulsanti.

## Che cosa è stato provato

- Vitest: 827 prove, l'unica rossa era una prova da aggiornare alla Piazza, corretta e rifatta da sola.
- Tutti gli scenari nel browser del gate, tranne quelli elencati sotto.
- `tools/collaudo-livelli.mjs` sui livelli 301-400, profili esperto, distratto e coricato: nessuna differenza fra schermo e motore.

**Non provato**: telefoni veri; gate intero in un giro solo; `geometria`, `livelli` (tutti i 400), `soak`.

## Che cosa manca

- Niente dal PO su livelli e testi: approvati il 27 dicembre («ok alla difficoltà», «si chiara»).
- Prima di pubblicare: gate intero, telefoni veri, impronta dei livelli in `tests/opere.test.js`, `PUBBLICATE.piazza` nel
  generatore, versione nuova, sì del PO.

## 28 dicembre 2026: di nuovo nel gioco, sul ramo, come 2.5.0

- Annullati i due commit che tenevano fuori la Piazza. I cento livelli sono bloccati da un'impronta in
  `tests/opere.test.js`; il generatore si rifiuta di riscriverli.
- Chi era già PLINTO Expert con la 2.4 vede l'annuncio della Piazza una volta sola (`npm run e2e-torre-aperta`).
- Con quattro opere la mappa coricata in inglese usciva di 19 px a 740x360: conteggio e barra stanno sulla stessa
  riga, e la prova guarda anche 568x320.
- Controllo completo su `3ce9ef0`, senza il carattere Inter come in CI: 44 su 44, 400 livelli vinti nel browser.
- Non provato: telefoni veri, CI.
- Quando si tocca `main`, l'uscita va fatta il 2 febbraio 2027 col sì del PO. Una correzione urgente prima di allora
  parte da `main`, non da questo ramo.
