# ROADMAP

Una riga per ogni rilascio, scritta prima di pubblicare. Le versioni fino alla 1.21.7 sono
nel `docs/CHANGELOG.md`; da qui in avanti si scrive anche questa riga.

| Versione | Data | Contenuto | Voci | Stato |
|----------|------|-----------|------|-------|
| 1.21.7 | 2026-10-15 | Correzioni del collaudo della 1.21.6 (B1-B5, B8-B10) | PO-004 | pubblicata (`4050d98`; prova corretta in `afc52a1`) |
| 1.21.8 | 2026-10-17 | B6, B7 (record separati), B11, C1, C2; pacchetto Android 11905 (icona, schermo intero, Recensisci) | PO-004, PO-006 | pubblicata (`a14a25b`); AAB 11905 caricato dal PO, in revisione |
| 1.21.9 | 2026-10-17 | La partita o il livello non ripartono da 0 (PO-008); D1-D3 del collaudo della 1.21.8 | PO-008, PO-004 | pubblicata (`b4be52c`); collaudata |
| 1.21.10 | 2026-10-18 | D4 (media dei punteggi in Statistiche); conferma prima di perdere una partita a metà (E1, E2, sfida dall'archivio); riga di spiegazione delle modalità in home | PO-004, PO-008, PO-009 | pubblicata (`e126983`); collaudata |
| 1.21.11 | 2026-10-18 | F1 (la home scorre con una partita libera in corso), F2 (card della Sfida: «Riprendi» e «Da giocare» insieme), F3 (testi che dicono la sfida identica per tutti); card in corso: nome fisso + «Riprendi ›» (PO-010) | PO-004, PO-010 | pubblicata (`8e89542`, dopo un ritiro: vedi DECISIONI); collaudata |
| 1.21.12 | 2026-10-18 | Conferma prima di una nuova partita libera (H1); fine livello a 320x700 (H2) | PO-008, PO-004 | pubblicata (`f0d659a`); collaudata |
| 1.21.13 | 2026-10-18 | Pillola «Riprendi ›» allineata (PO-011) | PO-011 | pubblicata (`4d65c5b`); collaudata |
| 1.21.14 | 2026-10-18 | I1 (libera iniziata da una sfida); pulsante «Livello N» (PO-013) | PO-004, PO-013 | pubblicata (`dfec9a5`); collaudata |
| 1.21.15 | 2026-10-18 | Fine del livello su PC e tablet bassi (D1, P1); controllo automatico di tablet e PC | PO-014 | pubblicata (`e8dc0e8`); collaudata (nessun difetto nuovo) |
| 1.21.16 | 2026-10-19 | Fine del livello col gettone, mappa ridotta (E1); sconfitta non compatta (O1) | PO-015 | pubblicata (`8fa1d3e`); collaudata (nessun difetto nuovo) |
| 1.21.17 | 2026-10-19 | Tasto Indietro dopo una ricarica (PO-019); pacchetto Android 11907 per il test chiuso | PO-019, PO-017 | pubblicata (`b7bdf3b`); AAB 11907 da caricare nel test chiuso |
| 1.21.18 | 2026-10-20 | «Nuova» dentro la card della libera (PO-020); pillola «Gioca ›» nella card della sfida (PO-021) | PO-020, PO-021 | pubblicata (`40f906f`); collaudo in corso |
| 1.21.19 | 2026-10-21 | Pillole della home della stessa misura (riscontro del PO) | PO-020, PO-021 | pubblicata (`171cd6d`) |
| 1.21.20 | 2026-10-21 | Accessibilità: fuoco dopo una domanda chiusa, colonna di «Nuova» fino al bordo, nome della sfida da fare | PO-023 | pubblicata (`b5fce01`); collaudata (nessun difetto nuovo) |
| 1.21.21 | 2026-10-21 | Menu della partita come le domande; angoli della card libera che rispondono al tocco | PO-024, PO-025 | pubblicata (`d4cfba4`); collaudata (D1 già presente → PO-026) |
| 1.21.22 | 2026-10-21 | La tastiera tace sotto il menu e le domande; fuoco su «Menu» dopo «Riprendi la partita» | PO-026 | pubblicata (`2d9e4ca`); collaudata (difetti già presenti → PO-028, PO-029, PO-030) |
| 1.21.23 | 2026-10-21 | Invio preme i pulsanti fuori dal vassoio; tastiera muta e fuoco nel pannello degli attrezzi; scelta azzerata cambiando partita | PO-027, PO-028, PO-029 | pubblicata (`3f9798f`); collaudata (difetto già presente → PO-032) |
| 1.21.24 | 2026-10-21 | Gli attrezzi con la tastiera (piccone, mensola, carriola, scambio); prove più fedeli | PO-030, PO-031, PO-032, PO-033 | pubblicata (`d290480`); collaudata (O1 al PO, O2 → PO-034) |
| 1.21.25 | 2026-10-26 | Si gioca in orizzontale; caratteri grandi; pacchetto 11915 «gioco» a schermo normale | PO-035, PO-017 | pubblicata (`49c5d77`); AAB 11915 caricato in produzione (26 ottobre) |
| 1.21.26 | 2026-10-27 | Pezzo dove il dito si stacca; pannello degli attrezzi dall'alto in orizzontale; «Salta per ora» comodo; prova del dito nella CI | PO-036 | pubblicata (`b8204b5`), CI 240 verde; collaudata (nessuna E né D; O1 → PO-037) |
| 1.21.27 | 2026-10-27 | Il primo tocco dopo i lanci non va più a vuoto (fling di Chromium) | PO-037 | pubblicata (`160ab59`), CI 247 verde; collaudata (nessuna E né D) |
| 1.22.0 | 2026-11-02 | La Torre: livelli 101-200 con i massi; pausa sulla plancia a fine partita; sfida finita e ricarica | PO-002, PO-038, PO-039 | pubblicata (`21d8609`), CI 260 verde; AAB 11916 da caricare; collaudata (nessun E; D1, O1-O6 → 1.22.1) |
| 1.22.1 | 2026-11-03 | Dopo la Torre: correzioni dal collaudo 1.22.0; pulsante della home sul livello corrente | PO-040, PO-041 | pubblicata (`215f721`): sito con il bundle 1.22.1 alle 22:04 UTC, CI «verifica» e «pubblica su Pages» verdi; solo sito, AAB resta 11916 |
| 1.22.2 | 2026-11-04 | Livello chiuso non si riprende; «Gioca il livello N» evidenziato se il livello a metà è già superato | PO-042, PO-043 | pubblicata (`bd3ac96`): sito con `assets/index-EjU1cQwH.js` (1.22.2) alle 01:58 UTC, CI «verifica» 272 e «pubblica su Pages» 269 verdi; solo sito, AAB resta 11916 |
| 1.23.0 | 2026-12-24 | L'Arena: livelli 201-300 con i gradini; il pezzo appoggiato in fondo non torna più indietro da solo | PO-049 | pubblicata (`807837d`): Cloudflare `f3edbba0`, `assets/index-BdXZVguw.js`; CI non partita (pagamenti di GitHub); solo sito, AAB resta 11917 |
| 1.24.0 | 2026-12-24 | Un mondo disegnato per ogni opera, che si costruisce livello per livello; griglia intera a telefono coricato | PO-050, PO-051, PO-053 | pubblicata (`85793f7`): Cloudflare `55dee140`, `assets/index-DODNBG8k.js`; CI 51569738005 verde |
| 1.24.1 | 2026-12-24 | L'opera si vede intera in home e nella mappa; «Condividi il traguardo» sempre in vista nella festa finale | PO-055 | pubblicata (`71c96d8`): Cloudflare `d7af4f45`, `assets/index-CyDW4DwN.js`; CI 51576742464 verde |
| 2.0.0 | 2026-12-24 | La nuova era: gioco in 3D, stile Cantiere, Plinto vivo, la mappa è una città | PO-054 | pubblicata (`06f38a1`): Cloudflare `33231cd3`, `assets/index-JPgJ04az.js`; superata in giornata dalla 2.0.1 |
| 2.0.1 | 2026-12-24 | Senza rete il gioco si apre anche dopo una sola visita | PO-057 | pubblicata (`9c5593c`): Cloudflare `cc979e60`, `assets/index-BRYgLKGy.js`; CI 51595083129 verde |
| 2.0.2 | 2026-12-24 | La stessa grafica Cantiere in tutte le schermate | PO-061 | pubblicata (`f7b7d92`): Cloudflare `238cdbf2`, `assets/index-q-YJ8G_S.js`; CI 51621755914 verde |
| 2.1.0 | 2026-12-24 | Due novità di gioco per ogni opera, 300 livelli rifatti con la difficoltà che sale | PO-058, PO-062 | pubblicata (`d4aee7b`): Cloudflare `4c79b3a2`, `assets/index-CdH1wqDL.js`; CI 51630398448 verde |
| 2.1.1 | 2026-12-24 | Le novità spiegate con un esempio animato, la punta del fumetto attaccata, numeri inglesi nella home | PO-058, PO-063 | pubblicata (`c826456`): Cloudflare `844276f5`, `assets/index-Lc_b1QjB.js`; CI 51647095333 verde |
| 2.1.2 | 2026-12-24 | Un livello a metà di prima della 2.1.0 ricomincia invece di restare fermo | PO-064 | pubblicata (`fca4b37`): Cloudflare `617d2131`, `assets/index-BnDvFFdO.js`; CI 51656615896 verde |
| 2.1.3 | 2026-12-24 | Presentazione tutta visibile e griglia più grande sui telefoni bassi, consiglio dopo una sconfitta, piccone nel fiume | PO-065, PO-066, PO-067 | pubblicata (`17a65cb`): Cloudflare `41485841`, `assets/index-yT4Pghya.js`; CI 51664494012 verde |
| 2.1.4 | 2026-12-25 | Piccone che non spreca gettoni nel fiume, Catena col suo nome sui telefoni bassi, guida iniziale più corta | PO-068, PO-067 | pubblicata (`547b57b`): Cloudflare `ba17c77a`, `assets/index-DNLGpMZb.js`; CI 51752766473 verde |
| 2.2.0 | 2026-12-25 | Fine dei livelli che si sente, primo minuto giocato, Sfida del giorno a 30 mosse, Catena e punti solo dove servono | PO-070 … PO-073 | pubblicata (`850ddba`): Cloudflare `9fdb5bc8`, `assets/index-BKvQWx2a.js`; CI 51756028604 verde |
| 2.3.0 | con la 2.3.1 | Il Duello: 30 mosse con gli stessi pezzi, contro Plinto o contro un amico con un link | PO-075 | non pubblicata da sola: uscita dentro la 2.3.1 |
| 2.3.1 | 2026-12-25 | I sei difetti trovati dal collaudo della 2.2.0; il record della Sfida va corretto prima del 1° gennaio 2027 | PO-077 … PO-081 | pubblicata (`3783d32`): Cloudflare `0719cab5`, `assets/index-DklLS2kN.js`; CI 51780053510 verde |
| 2.3.2 | 2026-12-25 | Il Duello fra amici: mandarlo è il tasto grande e non si perde, la risposta dice chi ha vinto | PO-082 … PO-087 | online (`e38b0ee`): Cloudflare `8eb3be85`, `assets/index-CTqp22Ys.js`; CI 51788052588 rossa due volte per due prove, non per il gioco: attesa corta nel Duello al primo giro, verde al secondo; «partita completa» verde al primo, al secondo una bomba capitata per caso confondeva la prova. Ogni controllo è passato almeno una volta; prove corrette sul ramo, verde da rivedere col prossimo push su main |
| 2.3.3 | 2026-12-25 | Rifiniture del Duello: «Rivincita» chiede, il risultato è chiaro per chiunque, niente Indietro a vuoto; due prove corrette | PO-088 … PO-090 | pubblicata (`c90c368`, 26 dicembre): Cloudflare `b0fe0c98`, `assets/index-2__2tzWq.js`; CI 51922804183 verde |
| 2.4.0 | 2026-12-27 | PLINTO Expert: chi finisce il Ponte apre insieme Torre e Arena; correzioni PO-091 e telefono coricato | PO-091, PO-093 | pubblicata (`c83e4a4`, 27 dicembre): Cloudflare `0ffbbd6c`, `assets/index-CzQokPI2.js`; CI 52109253524 verde |
| 2.4.1 | 2026-12-27 | Icona nuova «Marchio a blocchi» sul sito; i cinque minori del collaudo 2.4.0 | PO-060, PO-094 … PO-099 | pubblicata (`f884b59`, 27 dicembre): Cloudflare `57953c4b`, `assets/index-SO6Ekelf.js`; CI 52181871480 verde (`5be302e`) |
| 2.4.2 | 2026-12-31 | PLINTO su iPhone: progressi da Safari all'app, istruzioni, home che entra, niente «Vibrazione» finta, app a tutto schermo | PO-107 … PO-111 | pubblicata (`e596163`, 31 dicembre): Cloudflare `2000af3f`, `assets/index-DNfL8Wb4.js`; CI 52971829778 verde; solo sito, AAB resta 11918 |
| 2.5.0 | 2027-02-02 (prevista) | La Piazza, livelli 301-400, con tre regole nuove; la sigla nella schermata iniziale | PO-092, PO-003, PO-100, PO-102 | sul ramo; la Piazza da sola 44 controlli su 44 e 400 livelli vinti (28 dicembre 2026), con la sigla 45 su 45 (29 dicembre 2026); sì del PO per il 2 febbraio (29 dicembre); mancano telefoni veri e CI |
| da decidere | senza data | La città che cresce opera dopo opera: Ponte, Torre, Arena, Piazza e le prossime | PO-101 | solo registrata (29 dicembre 2026); non tocca la 2.5.0 |
| da decidere | dopo la 2.5.0 | Il Porto, livelli 401-500 | PO-103 | opera approvata dal PO (29 dicembre 2026); regole da provare dopo il 2 febbraio |
| da decidere | dopo il Porto | Il Castello, livelli 501-600 | PO-104 | opera approvata dal PO (29 dicembre 2026); regole da provare |
| da decidere | dopo il Castello | Il Mulino, livelli 601-700 | PO-105 | opera approvata dal PO (29 dicembre 2026); regole da provare |
| da decidere | dopo il Mulino | La Cattedrale, livelli 701-800 | PO-106 | opera approvata dal PO (29 dicembre 2026); regole da provare |
