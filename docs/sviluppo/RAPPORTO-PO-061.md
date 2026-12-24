# PO-061: la stessa grafica in tutte le schermate

24 dicembre 2026. Il PO: «La grafica deve essere omogenea in tutte le schermate», con la
fotografia della finestra «Attrezzi del cantiere», bianca e con le icone sottili. Non pubblicato.

## Che cosa mancava

La 2.0.0 aveva portato lo stile Cantiere nella partita, nella home e nella mappa. Fotografate 47
schermate, erano rimaste col disegno di prima: attrezzi, menu, domande e avvisi, impostazioni,
aiuto, guida, info, sostieni, statistiche, profilo, archivio, elenco dei livelli, presentazione del
livello, livello vinto e perso, partita libera finita, festa finale.

## Che cosa è cambiato

- Quattro pezzi soli, descritti in `docs/DESIGN_SYSTEM.md`: foglio, lama, pulsante, segno.
- Attrezzi e menu hanno disegni a colori; i gettoni si vedono come monete, pieni e vuoti.
- Plinto porta il casco anche fuori dalla partita e nella città.
- I blocchi disegnati in piano (aiuto, guida) hanno i simboli del cantiere.
- Trovato guardando i telefoni piccoli e corretto, anche nella grafica leggera: nella guida, quando
  il passo non ci stava, la cima spariva e non ci si arrivava nemmeno scorrendo.
- La grafica leggera per il resto è com'era.

## Interruttore e controllo

- Si spegne togliendo l'importazione di `cantiere-pagine.css` in `src/main.jsx`.
- `npm run e2e-omogenea`, nel gate: 52 schermate. Con lo stile zero problemi; senza, su due soli
  giri dei dieci, 44.
- Guardato a mano anche a 320x700, in italiano e in inglese (`PLINTO_MISURA`, `PLINTO_LINGUA`).
- Su telefoni veri: non posso confermarlo, va provato dal PO.
