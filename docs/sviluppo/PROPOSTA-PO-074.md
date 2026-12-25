# PO-074 — Livelli a onde: proposta con dieci livelli misurati

25 dicembre 2026. **I trecento livelli del gioco non sono cambiati**: questi dieci sono solo un esempio.

## Il difetto

Oggi la difficoltà sale in linea retta: nel Ponte il giocatore artificiale vince il 100% delle volte al
livello 1 e il 50% al 100. Due livelli vicini si assomigliano sempre, e quando un livello è difficile è
quasi sempre anche lungo (fino a 40 mosse), quindi una sconfitta costa molto.

## La proposta

Ogni cinque livelli, un'onda: **normale, normale, più teso, duro, riposo**. La quota di vittorie chiesta è
92, 85, 75, 55 e 98%. **Nessun livello supera le 25 mosse**, quelli duri compresi.

## I livelli 41-50, oggi e a onde

| Livello | Oggi | Mosse oggi | A onde | Mosse a onde | Vittorie chieste | Vittorie misurate |
|---|---|---|---|---|---|---|
| 41 | 3 carri | 13 | 3 carri | 16 | 92% | 98 su 100 |
| 42 | 7 gruppi | 19 | 7 gruppi | 23 | 85% | 85 su 100 |
| 43 | 2 carri, 5 gruppi | 40 | 1 carro, 3 gruppi | 25 | 75% | 76 su 100 |
| 44 | 2 Intrecci | 36 | 2 Intrecci | 23 | 55% | 53 su 100 |
| 45 | 3 carri | 14 | 3 carri | 22 | 98% | 98 su 100 |
| 46 | 400 punti | 24 | 400 punti | 13 | 92% | 95 su 100 |
| 47 | 2 carri, 2 colonne | 36 | 2 carri, 2 colonne | 13 | 85% | 85 su 100 |
| 48 | 4 carri | 20 | 4 carri | 21 | 75% | 82 su 100 |
| 49 | 8 gruppi | 19 | 8 gruppi | 21 | 55% | 60 su 100 |
| 50 | 2 carri, 5 gruppi | 40 | 1 carro, 2 gruppi | 25 | 98% | 92 su 100 |

Mosse in tutto: da 261 a 202. Le mosse sono il tetto del livello, non quante se ne usano. In alcuni livelli
cambia anche la griglia di partenza, perciò il tetto da solo non dice quale dei due è più facile.

Come: `tools/genera-livelli.mjs` con la quota presa dall'onda e il tetto a 25, 160 partite del giocatore
artificiale per scegliere il tetto e altre 100, diverse, per la verifica.

## Che cosa la misura non dice

- Il giocatore artificiale non si annoia e non si arrabbia: **che le onde siano più divertenti non è
  dimostrato**. Serve farle giocare a 3-5 persone, con le due versioni a confronto.
- Il 50, che doveva essere di riposo, si vince 92 volte su 100 e non 98: con 25 mosse e un carro più dei
  gruppi va scelto un obiettivo più semplice.

## Che cosa costa accettarla

- I livelli già usciti cambierebbero. I progressi restano, perché si salvano per numero, ma il record di
  mosse di chi li ha già vinti si riferirebbe a un livello diverso. È già successo con la 2.1.0.
- Si può fare solo dal punto in cui nessuno è arrivato, ma quel punto non lo conosciamo: il gioco non
  raccoglie dati.
- Un'opera si rigenera e si controlla in qualche ora di calcolo.

Pronti da parte anche i livelli 1, 2, 5 e 7 con la griglia quasi piena, da 10, 10, 10 e 17 mosse: chiudono
la prima riga in poche mosse. Oggi quel compito lo fa la prova della 2.2.0 (PO-072).
