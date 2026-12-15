# MANDATO DI GIRO — regole di ogni giro

Un **giro** è una voce del backlog lavorata in un thread separato, su un ramo suo. Il
numero di giro e la voce (PO-NNN) li assegna il treno di rilascio (`CONSEGNE.md`). Questo
mandato si consegna intero a ogni giro, insieme al compito: il giro parte dal repository,
non dalla chat. Fonti: messaggio del PO del 5 dicembre 2026 (`BACKLOG.md`, PO-048),
`docs/PASSAGGIO-SESSIONE-MADRE.md` § 2 e § 6, `CLAUDE.md`.

## 1. Prima di cominciare

- Leggi `CLAUDE.md`, la voce assegnata in `docs/governo/BACKLOG.md`, le righe che la
  riguardano in `docs/governo/DECISIONI.md` e i rapporti che la voce cita.
- Lingua italiana: codice, commenti, test, commit e rapporto (convenzioni di `CLAUDE.md`).
- Lavora solo sul ramo indicato dal compito. **Non** scrivere in `docs/governo/`, non
  unire su `main`, non pubblicare, non aprire PR: lo fa il treno.

## 2. Riprodurre, poi correggere

- **Prima riproduci il difetto, poi lo correggi**: un difetto non riprodotto non è curato.
  Se non si riproduce, il rapporto lo dice con le prove fatte e la correzione non si fa.
- Misura prima di correggere: annota la misura (pixel, millisecondi, uscita del comando).
- Ogni correzione ha un **interruttore** per spegnerla (una costante con un nome, come
  `SOSPESO_SOLO_SE_DA_SUPERARE`), e un **guardiano**: un controllo automatico verde col
  codice sano e **rosso col difetto rimesso** (interruttore spento). Le uscite di
  entrambi vanno nel rapporto.
- **Non si alzano le soglie** né si mettono in quarantena le prove per farle passare.
- Il guardiano nuovo va registrato in `tools/verifica-tutto.mjs`, così gira in CI.
- Una novità che il giocatore sente va scritta anche nell'aiuto (`CLAUDE.md`, «Regole di
  lavoro»).

## 3. Prove per gli occhi

Foto o sequenze **prima/dopo** (schermate, fotogrammi) per ogni cosa che si vede, salvate
in `docs/sviluppo/<voce>/` e citate nel rapporto.

## 4. Rapporto e «finito»

- Rapporto sul ramo in `docs/sviluppo/RAPPORTO-PO-NNN.md` (o `COLLAUDO-x.y.z.md` per un
  collaudo). Dentro: cosa è stato riprodotto e come; la correzione e il suo interruttore;
  il rosso/verde del guardiano con le uscite; le foto prima/dopo; le scelte rimaste aperte
  in 2-3 opzioni, la consigliata per prima; **cosa non è stato girato** (controlli non
  eseguiti, formati o dispositivi non provati) e perché.
- Le voci trovate strada facendo si scrivono nel rapporto come «Voce nuova: …»: il treno le
  registra nel backlog.
- Se il giro tocca il codice, esegue il gate a pezzi (`CONSEGNE.md`, § 4) e ne riporta le
  uscite, o dice quali comandi non ha eseguito.
- **Finito = commit col rapporto sul ramo, e push** fatti dal giro.

## 5. Regole che non si toccano

- «Non inventare nulla: se qualcosa non è verificabile scrivi «Non posso confermarlo» e
  cita file:riga o la misura.» Mai «fatto» senza una misura; le stime si dicono come stime.
- Niente force push; committa e fai push spesso (il container può riavviarsi).
- Niente credenziali, email personali o `.env` nel repository (è pubblico); nessun nome o
  identificativo di modello nei file e nei commit.
- Processi per PID (`/proc/<pid>/exe`), mai `pkill -f` o `pgrep -f`.
- Se un controllo automatico blocca un commit o un push, non aggirarlo riformulando il
  comando: fermati e dillo nel rapporto o nel thread.
- Classificazione dei rilievi nei collaudi: **E** errore che blocca o perde dati, **D**
  difetto visibile, **O** osservazione.
