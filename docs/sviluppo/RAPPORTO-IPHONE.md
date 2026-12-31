# PLINTO su iPhone: prova al simulatore

30-31 dicembre 2026, sito pubblicato (2.4.1), Safari di iOS 26.5 nel simulatore di Apple
(runner macOS di GitHub), telefoni iPhone SE (3a gen.), 17 e 17 Pro Max. Un giro breve anche
su iPhone 17 con iOS 27 (TestMu AI, simulatore). Nessun iPhone vero. Il gioco non e' stato toccato.

Come si rifa': `tools/iphone/prova.mjs` con `.github/workflows/prova-iphone.yml` (solo su questo
ramo, parte a ogni push che li cambia). Schermate ed esiti in `docs/sviluppo/iphone/<telefono>/`.

## Funziona
- Avvio, guida, livelli, mappa, elenco e tutte le schermate del menu: nessun testo tagliato o
  fuori schermo, nessuno scorrimento laterale.
- Trascinamento con tocchi di sistema: livello 25, 4 mosse su 4 sui tre telefoni. Al livello 1
  le due mosse valide sono state prese; la terza non era valida per un errore dello script (usava
  la griglia vuota del motore e non quella gia' riempita del primo avvio). Il livello 1 non e'
  quindi stato giocato fino alla vittoria.
- Partita a meta', Safari chiuso e riaperto: stessa griglia, stesse mosse rimaste (tre telefoni).
- Senza rete (17 e 17 Pro Max): si apre sia in Safari sia dall'icona, service worker 2.4.1 attivo.
- Aggiunta alla schermata Home: riuscita, icona nuova giusta, si apre a schermo intero.
- L'audio risulta attivo dopo essere usciti e rientrati. Che si senta davvero non e' verificabile.

## Difetti
1. **PO-107: l'app dall'icona riparte da zero.** Con 24 livelli superati in Safari, aperta
   dall'icona mostra la guida del primo avvio: non trova i progressi di Safari. Chi segue il consiglio
   «Installa sul telefono» crede di averli persi. Restano in Safari, e si possono portare con
   Impostazioni > Salvataggio, ma nessuno lo dice.
   Conta anche per un altro motivo, letto e non provato qui: Safari cancella i dati di un sito dopo
   sette giorni d'uso di Safari senza toccare quel sito; l'app sulla schermata Home ha un conteggio suo
   (https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/).
2. **PO-108: istruzioni sbagliate.** `installa.apple` dice «Tocca il pulsante Condividi in
   basso». In iOS 26 la strada misurata e': «…» > Condividi > Visualizza altro > Aggiungi alla
   schermata Home.
3. **PO-109: la home scorre.** 141 px su iPhone SE, 50 su iPhone 17, 0 sul Pro Max. Su iPhone
   c'e' in piu' il pulsante «Installa sul telefono», che su Android non compare.
4. **PO-110: «Vibrazione» non fa niente.** `navigator.vibrate` non esiste in Safari, ma
   l'interruttore si vede ed e' acceso.
5. **PO-111: fascia scura in basso** nell'app aperta dall'icona: lo sfondo non arriva al bordo.

## Da non dare per certo
- All'avvio del 3D lo schermo o la griglia sono rimasti vuoti per qualche secondo (iPhone 17, SE e
  iOS 27), poi si e' passati piu' volte alla grafica leggera. I simulatori disegnavano lentissimi:
  potrebbe essere solo quello. Serve un iPhone vero.
- Coricato: il simulatore ha rifiutato la rotazione, non provato.
- Fluidita', batteria, calore, suono: non misurabili qui.

## Correzioni (31 dicembre 2026, richieste dal proprietario: «risolvi tutto quello che riesci»)

Sul ramo `claude/project-thread-p8zvu2`, non pubblicate. Foto in `docs/sviluppo/iphone-correzioni/`.

| Difetto | Correzione | Interruttore | Prima -> dopo |
|---|---|---|---|
| 1 (PO-107). L'app riparte da zero | «Copia i progressi» nella pagina «Installa»; nell'app, al primo avvio, «Ho gia' giocato nel browser» e «Incolla i progressi» (`InstallaApple.jsx`). Unisce, non cancella | `RIPRENDI_DAL_BROWSER` | nessuna strada indicata -> 24 livelli ritrovati (e2e) |
| 2 (PO-108). Istruzioni | tre passi, validi con e senza «...» | stessa pagina | «Condividi in basso» -> strada misurata |
| 3 (PO-109). La home scorre | «Installa l'app» sesta voce del menu (`VoceInstallaApple`); sotto i 630 px via il motto e meno respiri | `VOCE_INSTALLA_APPLE` e la regola `max-height: 630px` in `cantiere.css` | SE 141 -> 0 px (Safari del simulatore) |
| 4 (PO-110). «Vibrazione» | non si mostra senza `navigator.vibrate` | `VIBRAZIONE_SOLO_SE_ESISTE` | acceso a vuoto -> assente |
| 5 (PO-111). Fascia scura | altezza `100vh` nell'app su iOS (`app.css`) | la regola stessa | 894 px su 956 -> 956 |

Guardiano: `npm run e2e-iphone`, nel gate. Con le correzioni spente: 20 problemi (home a +76 px, cinque voci,
progressi e istruzioni irraggiungibili, «Vibrazione» presente). Con le correzioni: verde. La fascia la guarda
`tests/css.test.js`, perche' Chromium non puo' riprodurla.

**Passare i progressi da soli, scartato.** L'app non ritrova ne' `localStorage` ne' la cache di Safari (misurato). Un cookie
e' arrivato in una corsa si' e in una no, quindi non ci si puo' contare; e un cookie parte verso il server a ogni richiesta, e PLINTO promette che niente lascia il
telefono.

Gate a pezzi: unitari verdi e tutti i controlli nel browser verdi. **Non girato:** `livelli` (i livelli giocati nell'app),
che e' lungo: lo gira la CI su `main`. Non provati: iPhone vero, coricato, fluidita', suono.
