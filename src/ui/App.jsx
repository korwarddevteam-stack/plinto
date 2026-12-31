import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePartita } from '../state/usePartita.js';
import { useImpostazioni } from '../state/useImpostazioni.js';
import { traduttore } from '../i18n/index.js';
import { impostaLingua, dataDistesa } from '../i18n/formato.js';
import { impostaAudio, suonoBottone, sbloccaAudio } from '../audio/suoni.js';
import { accendiSottofondo, spegniSottofondo } from '../audio/sottofondo.js';
import { impostaVibrazione } from '../feel/vibrazione.js';
import { clearAll, RECORD_SEPARATI } from '../persistence/storage.js';
import { deadPieces } from '../core/engine.js';
import { loadStats, loadRecords } from '../persistence/records.js';
import { sfidaDelGiorno, storicoSfide } from '../persistence/sfide.js';
import { SchermoGioco } from './SchermoGioco.jsx';
import { SchermoHome } from './schermate/Home.jsx';
import { SchermoFine } from './schermate/Fine.jsx';
import { SchermoStatistiche } from './schermate/Statistiche.jsx';
import { SchermoImpostazioni } from './schermate/Impostazioni.jsx';
import { SchermoInfo } from './schermate/Info.jsx';
import { SchermoSostieni } from './schermate/Sostieni.jsx';
import { PrimoAvvio } from './schermate/PrimoAvvio.jsx';
import { SchermoQuadri } from './schermate/Quadri.jsx';
import { SchermoArchivio } from './schermate/Archivio.jsx';
import { SchermoProfilo } from './schermate/Profilo.jsx';
import { SchermoComeSiGioca } from './schermate/ComeSiGioca.jsx';
import { SchermoFineQuadro } from './schermate/FineQuadro.jsx';
import { SchermoInstallaApple, SchermoRiprendi } from './schermate/InstallaApple.jsx';
import { SchermoTrionfo } from './schermate/Trionfo.jsx';
import { AperturaQuadro } from './schermate/AperturaQuadro.jsx';
import { Telaio } from './Telaio.jsx';
import { vuole3D, ricordaLenta } from './tre/supporto.js';
import { alGuasto } from './Tre.jsx';
import { ATTESA_FINALE, durataDelFinale } from '../feel/useFinale.js';
import { durataDelFilm } from '../feel/useFilm.js';
import { Galloni } from './Galloni.jsx';
import { ConfermaPerdita } from './ConfermaDoppia.jsx';
import { MenuPartita } from './MenuPartita.jsx';
import { PROVA } from '../config/prova.js';
import { useQuadro } from '../state/useQuadro.js';
import { useDuello } from '../state/useDuello.js';
import { decodifica } from '../core/duello.js';
import { SchermoDuello, BarraDuello, FineDuello } from './Duello.jsx';
import {
  QUADRI, TOTALE_QUADRI, quadroNumero, attoDelQuadro, OPERE, operaDelQuadro,
  livelliDellOpera,
} from '../config/quadri.js';
import {
  eExpert, operaDaFare, operaCompletata, avvisiVistiConExpert, AVVISO_EXPERT,
  quantiSuperati, prossimoQuadro, quadroDopo, riepilogoPercorso, riepilogoAtto, quadroSbloccato,
  superatiNellOpera, quadroSuperato, tentativiDi, operaDaAnnunciare, chiaveAvviso,
} from '../persistence/progressi.js';
import { leggiRipresa } from '../persistence/ripresa.js';
import { leggiDuello, statoDelDuello, sfidaMia } from '../persistence/duello.js';
import { giornoDiOggi, sfidaGiocabile, mosseDellaSfida } from '../core/sfida.js';
import { usaRotta, rottaSfida, scriviRotta } from './rotta.js';
import { useTastoIndietro, GENITORE, PROFONDITA } from './useTastoIndietro.js';

/**
 * Chi riceve un duello e non ha mai giocato entra subito nell'invito, con le due regole scritte li'
 * (PO-075). La guida e la prova con la mano restano per quando torna alla home. Interruttore per la
 * prova rosso/verde in `tests/e2e/duello.mjs`.
 */
const DUELLO_SENZA_GUIDA = true;

/**
 * Collaudo della 2.3.2, prova rosso/verde in `tests/e2e/duello.mjs`.
 * RIVINCITA_CHIEDE (PO-089): rigiocare prima di mandare il risultato lo cancellava senza dirlo.
 * RISPOSTA_PER_CHIUNQUE (PO-090): il risultato aperto da un altro telefono non dice «tu».
 */
const RIVINCITA_CHIEDE = true;
const RISPOSTA_PER_CHIUNQUE = true;
/**
 * PO-091 (collaudo 2.3.3): «Gioca anche tu», toccato da chi non ha mai giocato, passa dall'invito, dove
 * ci sono le regole. Prima apriva subito la griglia. Prova rosso/verde in `tests/e2e/duello.mjs`.
 */
const REGOLE_ANCHE_DAL_RISULTATO = true;

/** La prova iniziale non e' un livello: la domanda non dice «il livello 0» (PO-078, `npm run guida`). */
const PROVA_COL_SUO_NOME = true;

/**
 * PO-008, interruttori per la prova rosso/verde in `tests/e2e/ripresa-livello.mjs`.
 *
 * RIPRENDI_LIVELLO_A_MANO: un livello lasciato a meta' si riprende riaprendolo, dalla
 * mappa o dal pulsante grande della home, che allora dice «Riprendi il livello N». Sulla
 * 1.21.7 la ripresa era solo automatica: oltre le due ore, o dopo essere tornati alla
 * mappa, riaprire il livello lo ricominciava da capo (misurato, casi A e B).
 *
 * RIPRESA_SENZA_GUIDA: la ripresa automatica non aspetta `introVista`. Chi sceglie
 * «Salta per ora» rivede la guida a ogni avvio, ed era proprio la guida a fermare la
 * ripresa: dopo un secondo piano si ritrovava la guida e il livello ricominciava (caso G).
 * Un posto da riprendere esiste solo se si e' gia' giocato, quindi la guida non serve.
 */
export const RIPRENDI_LIVELLO_A_MANO = true;

/**
 * Interruttore PO-041: il pulsante grande della home riprende il livello lasciato a meta'
 * solo se quel livello NON e' gia' superato. Segnalazione del PO dal telefono (1.22.0):
 * Ponte finito, Torre aperta, ma il pulsante diceva «Livello 100» perche' il 100, gia'
 * vinto, era stato riaperto e lasciato; con PO-013 non c'e' scritto «Riprendi», e
 * sembrava che il Ponte non fosse finito. Acceso, il pulsante dice il livello corrente;
 * la partita del livello vecchio resta e si riprende riaprendolo dalla mappa (PO-008).
 * Spento, torna il livello salvato: `npm run e2e-po041` e' rosso.
 */
export const SOSPESO_SOLO_SE_DA_SUPERARE = true;
export const RIPRESA_SENZA_GUIDA = true;
/*
 * PO-008, seconda parte: le tre strade con cui il collaudo 1.21.9 perdeva una partita a
 * meta' con un tocco solo. Decisione del PO (docs/DECISIONI.md): «Chiedo conferma».
 * Interruttori per la prova rosso/verde, casi J, K, L di `tests/e2e/ripresa-livello.mjs`.
 *
 * CONFERMA_ALTRO_LIVELLO (E1): con il livello 3 a meta', «Gioca» sull'obiettivo di un
 * altro livello sovrascriveva il salvataggio, che e' uno solo. Si chiede prima di «Gioca»
 * e non all'apertura: leggere l'obiettivo non costa niente (NON_COPRE_UN_ALTRO_LIVELLO).
 *
 * CONFERMA_RIPROVA (E2): «Riprova» nel menu del livello ricominciava senza chiedere,
 * a un centimetro da «Torna alla partita». Dopo un livello finito non si chiede: li'
 * riprovare e' l'unica cosa che si puo' voler fare.
 *
 * CONFERMA_ALTRA_SFIDA: aprire dall'archivio (o da un collegamento) la sfida di un altro
 * giorno copriva in silenzio quella a meta', perche' anche la sfida ha un salvataggio solo.
 */
export const CONFERMA_ALTRO_LIVELLO = true;
/*
 * GIOCA_PIENO_SE_SUPERATO (PO-043, collaudo 1.22.1 O1; scelta del PO «101 evidenziato»):
 * nella domanda di CONFERMA_ALTRO_LIVELLO, se il livello lasciato a meta' e' GIA'
 * superato, il pulsante pieno, primo e con il fuoco e' «Gioca il livello N», e «Riprendi
 * il livello M» diventa il secondo, trasparente. Misurato sulla 1.22.1: Ponte finito, 100
 * a meta' con una mossa, «Gioca» sul 101: il pieno con il fuoco era «Riprendi il livello
 * 100», e chi lo tocca d'istinto torna nel 100, dove il PO non voleva finire. Li' si perde
 * solo una rigiocata di un livello vinto. Se M non e' superato la domanda resta com'era:
 * la strada che non perde niente e' la facile (PO-008).
 * Spento, torna com'era: caso E di `npm run e2e-po041` rosso, E2 verde.
 */
export const GIOCA_PIENO_SE_SUPERATO = true;
export const CONFERMA_RIPROVA = true;
export const CONFERMA_ALTRA_SFIDA = true;
/*
 * CONFERMA_NUOVA_LIBERA (collaudo 1.21.11, H1; decisione del PO «Conferma come gli
 * altri»): «Nuova partita libera» in home, a 14 px dalla card, cancellava in silenzio la
 * libera in corso, che ha un salvataggio solo. Vale per ogni strada che ne comincia una
 * (home, menu della partita, fine partita, trionfo, profilo, statistiche): la domanda sta
 * in `iniziaNuova` e non nei pulsanti. Libera finita o a zero mosse: niente domanda.
 * Caso N di `tests/e2e/ripresa-livello.mjs`.
 */
export const CONFERMA_NUOVA_LIBERA = true;
// Dopo la domanda aperta dall'archivio la cronologia torna indietro di un gradino e
// l'indirizzo perdeva `#/sfida/<giorno>` (misurato sulla build di produzione: ancora
// vuota con la domanda, `#/sfida/2026-10-15` senza). Rimesso a ogni `popstate` nostro.
const ANCORA_SFIDA_DOPO_INDIETRO = true;
/*
 * ANCORA_VIA_DALLA_LIBERA (collaudo 1.21.12, I1): dentro una sfida, menu -> «Nuova
 * partita» (o «Riprendi la partita» nella domanda) portava alla libera lasciando
 * l'indirizzo `#/sfida/<giorno>`. Al ricaricamento, che nella TWA arriva da solo dopo un
 * secondo piano, l'ancora vinceva sulla ripresa e si ritrovava la sfida al posto della
 * libera che si stava giocando (misurato: libera a 3 punti, dopo la ricarica 9, quelli
 * della sfida). Acceso, entrare in una libera ripulisce l'ancora, anche dopo un Indietro
 * che torna su una voce di cronologia scritta quando si era nella sfida.
 * Spento, torna il difetto: caso O di `tests/e2e/ripresa-livello.mjs` rosso.
 */
export const ANCORA_VIA_DALLA_LIBERA = true;
/*
 * RIPRENDI_TORNA_A_MENU (collaudo 1.21.21, O1; decisione PO-026): libera a meta', menu,
 * «Nuova partita», poi «Riprendi la partita» nella domanda. Menu e domanda si chiudono e
 * si resta nella stessa partita, ma il fuoco finiva su <body> (8 casi su 8) e il Tab dopo
 * ripartiva dall'inizio della pagina: per la domanda e per il menu «Riprendi» era una
 * scelta, e dopo una scelta il fuoco non si sposta. Per chi gioca e' la stessa cosa di
 * «Torna alla partita», che riporta il fuoco su «Menu». Acceso, anche qui il fuoco va su
 * «Menu» (lo stesso ripiego di «Riprova»). Solo quando si resta nella stessa partita:
 * dalla home o da una sfida «Riprendi» cambia partita. Vale anche per «Torna alla
 * partita» nella domanda di «Riprova» del livello, che lasciava il fuoco su <body> allo
 * stesso modo (trovato dal caso R). Spento, torna il difetto: caso R di
 * `tests/e2e/ripresa-livello.mjs` rosso.
 */
export const RIPRENDI_TORNA_A_MENU = true;
/*
 * PAUSA_SULLA_PLANCIA (PO-038; riscontro di un giocatore e decisione del PO del 29 ottobre
 * 2026, docs/DECISIONI.md): finita la partita si saltava al risultato nello stesso disegno
 * in cui diventava `over` (libera e sfida) o arrivava `quadri.esito` (livelli). «Quando
 * piazzi l'ultimo pezzo e finisce, va direttamente alla pagina del risultato e sfugge il
 * numero raggiunto»; e non si capiva perche' era finita. Misurato sulla 1.21.27: 250 ms
 * dopo l'ultima mossa il risultato era gia' a schermo, plancia 0, pezzi in mano 0.
 * Acceso, la plancia finale resta per DURATA_PAUSA_FINE: si vedono l'ultima mossa, le
 * eliminazioni e i punti; se nessun pezzo entra i pezzi in mano sono spenti (lo erano gia',
 * ma non si vedevano) e sotto la griglia c'e' «Nessun pezzo entra». Poi il risultato da
 * solo. Un tocco, Invio, Spazio, Esc o Indietro ci vanno subito; mosse, menu e attrezzi
 * no. Il salvataggio non cambia: la partita e' registrata e tolta dalla ripresa quando
 * finisce, non quando finisce la pausa, quindi ricaricando non si ritrova viva.
 * Spento, torna il difetto: il passaggio 8 di `npm run e2e` e il 3/3d di
 * `npm run e2e-quadri` sono rossi.
 */
export const PAUSA_SULLA_PLANCIA = true;
/*
 * Quanto resta la plancia finale. 1,5 s e' la decisione del PO («circa 1,5 s»), non una
 * misura. Basta ai punti volanti (DURATA_PUNTI, 950 ms) e all'esplosione (420 ms); la frase
 * di incitamento (480 + 1250 ms, src/feel/durate.js) resta tagliata degli ultimi 230 ms.
 * Uguale con le animazioni spente: la pausa serve a leggere, non agli effetti.
 */
export const DURATA_PAUSA_FINE = 1500;
/*
 * ANCORA_VIA_A_SFIDA_FINITA (PO-039; scelta 3 B del rapporto PO-038, decisione della madre):
 * a sfida finita l'indirizzo teneva `#/sfida/<giorno>`. Ricaricando (nella TWA succede da
 * solo dopo un secondo piano), nella pausa sulla plancia o dal risultato, l'ancora apriva
 * una sfida NUOVA da zero dello stesso giorno, con un salvataggio vivo a 0 punti e 0 mosse
 * (misurato sulla build di produzione, gia' sulla 1.21.27). Acceso, quando la sfida finisce
 * l'ancora si toglie, e il ritorno sulla voce di cronologia di prima (Indietro, o la fine
 * della pausa che consuma il suo gradino) non la rimette: ricaricando si torna alla home,
 * come per la partita libera. «Gioca ancora» la riscrive, perche' apre la sfida di nuovo;
 * la scheda condivisibile prende il giorno dalla partita, non dall'indirizzo.
 * Spento, torna il difetto: passi 5b e 7 di `npm run archivio` rossi.
 */
export const ANCORA_VIA_A_SFIDA_FINITA = true;
/*
 * Dal 27 dicembre 2026 (PO-093) l'avviso e' uno solo e annuncia il titolo: «Sei un PLINTO
 * Expert!», con tutte le opere aperte insieme. Lo vede una volta chi ha finito il Ponte, anche
 * mesi fa. Le opere che arriveranno dopo si annunciano da sole, come faceva la Torre.
 *
 * AVVISO_TORRE (collaudo 1.22.0, O1; decisione del PO del 3 novembre 2026): chi aveva gia'
 * finito il Ponte prima della 1.22.0 non vedeva nessuna festa e nessun avviso della Torre,
 * perche' la festa si mostra solo alla vittoria che chiude il Ponte (misurato dal collaudo:
 * 8 combinazioni su 8, solo «LIVELLO 101» in home). Acceso, a chi ha il Ponte finito e
 * nessun livello della Torre superato la home mostra UNA VOLTA una finestra: «La Torre e'
 * aperta...», con «Entra nella Torre» (la mappa sulla scheda della Torre) e «Non ora».
 * Una finestra e non un riquadro nella home: la home non deve scorrere a 360x640
 * (`npm run impaginazione`), e un riquadro in piu' la farebbe scorrere proprio a chi lo
 * deve leggere. Che sia stata mostrata si ricorda in `avvisoTorre` delle impostazioni; la
 * festa del Ponte lo scrive anche lei, cosi' chi finisce il Ponte giocando non la vede due
 * volte. Spento, nessun avviso: `npm run e2e-torre-aperta` e' rosso.
 */
export const AVVISO_TORRE = true;
/*
 * PO-072, il primo minuto si gioca (test critico della 2.1.3). Interruttori per la prova
 * rosso/verde in `tests/e2e/guida.mjs`.
 * GIOCA_DAL_PRIMO_TOCCO: dalla guida si entra nella prova (config/prova.js) e da li' nel livello 1.
 * PRIMA_MOSSA_MOSTRATA: nella prova una mano fa vedere la prima mossa.
 * LEZIONI_QUANDO_SERVONO: bomba, Intreccio, Tinta e Catena si spiegano la prima volta che
 * succedono, solo a chi comincia adesso.
 */
export const GIOCA_DAL_PRIMO_TOCCO = true;
export const PRIMA_MOSSA_MOSTRATA = true;
export const LEZIONI_QUANDO_SERVONO = true;

/**
 * Radice dell'applicazione.
 *
 * Niente router: le schermate sono poche e la navigazione e' un valore di stato.
 * Meno dipendenze, avvio piu' rapido, e nessun URL da gestire in un gioco che si apre e
 * si chiude in pochi secondi.
 *
 * L'unica eccezione e' l'ancora `#/sfida/AAAA-MM-GG` (vedi ui/rotta.js), che serve a una
 * cosa sola: aprire la sfida di un giorno preciso arrivando da un collegamento. Non e'
 * una navigazione, e' un punto d'ingresso.
 */
/** Pezzi che non entrano piu': serve anche ai Quadri, che non passano da usePartita. */
function deadPiecesDi(partita) {
  return partita ? deadPieces(partita) : [];
}

export function App() {
  const [schermata, setSchermata] = useState('home');
  const [menuAperto, setMenuAperto] = useState(false);
  const chiudiMenu = useCallback(() => setMenuAperto(false), []);
  // "Sostieni" si apre da due posti, e il ritorno deve riportare a quello giusto: da
  // Info si torna a Info, dalla home alla home. Senza, il tasto Indietro dalla home
  // porterebbe dentro una schermata che il giocatore non ha mai aperto.
  const [sostieniDa, setSostieniDa] = useState('info');
  /**
   * La guida saltata "per ora": vale per questa sessione e basta.
   *
   * NON si salva. E' esattamente la differenza fra i due pulsanti: "non mostrarmela
   * piu'" scrive `introVista` e vale per sempre, "salta per ora" no e la guida torna al
   * prossimo avvio. Salvare anche questo li renderebbe lo stesso pulsante scritto in
   * due modi.
   */
  const [guidaSaltata, setGuidaSaltata] = useState(false);
  const [statistiche, setStatistiche] = useState(() => loadStats());

  const { impostazioni, cambia, inverti, ricarica: ricaricaImpostazioni } = useImpostazioni();

  // Le preferenze audio e vibrazione vivono in moduli senza React: qui le si tiene
  // allineate, cosi' i componenti non devono passarsele di mano in mano.
  useEffect(() => { impostaAudio(impostazioni.audio); }, [impostazioni.audio]);
  useEffect(() => { impostaVibrazione(impostazioni.vibrazione); }, [impostazioni.vibrazione]);
  // La sigla gira solo nella schermata iniziale (PO-100), e non sotto la guida del primo avvio, che la copre.
  // Sta dopo `impostaAudio`: accendere i suoni e tornare alla home deve trovarli gia' accesi.
  const conSigla = schermata === 'home' && (impostazioni.introVista || guidaSaltata) && impostazioni.audio && impostazioni.musica;
  useEffect(() => { if (conSigla) accendiSottofondo(); else spegniSottofondo(); }, [conSigla]);
  // La lingua dei numeri si imposta PRIMA di disegnare, insieme ai testi: in un effetto arrivava
  // dopo, e in inglese la home diceva «Best 18.740» col punto italiano (PO-063).
  const t = useMemo(() => {
    impostaLingua(impostazioni.lingua);
    return traduttore(impostazioni.lingua);
  }, [impostazioni.lingua]);

  const {
    partita, modalita, esitoSfida, record, recordLibera, nuoviRecord, pezziMorti, riepilogo,
    nuovaPartita, nuovaSfida, riprendi, abbandona, gioca, cePartitaSalvata,
    siPuoAnnullare, annulla, sfidaInCorsoDi, sfidaAMeta, liberaAMeta, ricaricaRecord,
  } = usePartita();

  const [salvataggioDisponibile, setSalvataggioDisponibile] = useState(() => cePartitaSalvata());
  // Solo la sfida di OGGI lasciata a meta' fa dire «Riprendi la sfida» alla home: quella
  // di un altro giorno non si riprende da li' (collaudo 1.21.6, B4).
  const [sfidaSalvata, setSfidaSalvata] = useState(() => sfidaInCorsoDi(giornoDiOggi()));
  const [sfidaOggi, setSfidaOggi] = useState(() => sfidaDelGiorno());
  const [quadriFatti, setQuadriFatti] = useState(() => quantiSuperati());
  // Il livello a cui il giocatore e' arrivato. Dipende dai progressi salvati, non dal
  // conteggio: un livello puo' essere stato superato fuori ordine tornando indietro.
  const livelloCorrente = useMemo(
    () => prossimoQuadro(TOTALE_QUADRI, undefined, impostazioni.operaInCorso),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quadriFatti, impostazioni.operaInCorso],
  );

  const quadri = useQuadro();
  const duello = useDuello();
  const [invito, setInvito] = useState(null);
  // Il 3D (PO-054). Se si rompe o non sta dietro si passa alla grafica leggera senza fermare
  // la partita: la griglia vera e' sempre rimasta li' sotto. Solo la lentezza si ricorda.
  const [senza3D, setSenza3D] = useState(false);
  useEffect(() => {
    alGuasto((perche) => {
      if (perche === 'lento') {
        // Chi ha scelto «3D» di persona se lo tiene anche lento.
        if (impostazioni.grafica === '3d') return;
        ricordaLenta();
      }
      setSenza3D(true);
    });
  }, [impostazioni.grafica]);
  useEffect(() => { setSenza3D(false); }, [impostazioni.grafica]);
  const tre = useMemo(() => !senza3D && vuole3D(impostazioni.grafica), [senza3D, impostazioni.grafica]);
  // La scheda guardata nella mappa: il mondo dietro alla mappa e' quello, non quello in cui
  // si sta giocando.
  const [operaGuardata, setOperaGuardata] = useState(null);
  const operaDelMondo = schermata === 'quadri' && operaGuardata ? operaGuardata
    : operaDelQuadro((schermata === 'quadro' && quadri.quadro?.numero) || livelloCorrente);
  // Si rilegge dal salvataggio quando un livello finisce o i progressi cambiano, non a ogni
  // mossa: la scena non deve costare niente mentre si gioca.
  const telaio = useMemo(
    () => ({
      opera: operaDelMondo.id,
      superati: superatiNellOpera(operaDelMondo),
      totale: livelliDellOpera(operaDelMondo),
      conOpera: schermata === 'quadro' || schermata === 'gioco',
      tre,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [operaDelMondo, quadriFatti, quadri.esito, schermata, tre],
  );
  /**
   * La domanda prima di perdere una partita a meta' (PO-008): `{ titolo, testo,
   * etichettaTorna, etichettaContinua, onTorna, onContinua }`, oppure null. Una sola per
   * tutta l'app, cosi' il tasto Indietro sa che c'e' e la chiude per prima, come il menu.
   */
  const segnaLezione = useCallback((nome) => {
    cambia('lezioni', [...new Set([...(impostazioni.lezioni ?? []), nome])]);
  }, [cambia, impostazioni.lezioni]);
  const [conferma, setConferma] = useState(null);
  const chiudiConferma = useCallback(() => setConferma(null), []);
  // L'opera da cui si apre la mappa. null: quella del livello corrente (Quadri.jsx).
  // Vale per un'apertura sola: uscendo dalla mappa si torna al comportamento di sempre.
  const [operaMappa, setOperaMappa] = useState(null);
  useEffect(() => { if (schermata !== 'quadri') setOperaMappa(null); }, [schermata]);

  /*
   * L'avviso dell'opera appena aperta (AVVISO_TORRE: oggi la Torre, domani la terza; quale
   * lo decide `operaDaAnnunciare`). Si guarda solo in home, dopo la guida, e
   * solo se non c'e' gia' un'altra domanda a schermo. Si segna come visto nel momento in
   * cui si mostra: «una volta sola» vuol dire anche se si chiude senza scegliere.
   */
  const guidaFatta = impostazioni.introVista || guidaSaltata;
  /*
   * ALL'AVVIO SI ASPETTA DI SAPERE DOVE CI SI APRE (PO-095). La prima schermata e' «home» anche
   * quando il gioco sta per riaprirsi su una partita a meta' o su un collegamento, e la finestra
   * finiva sopra la griglia. `avviato` diventa vero insieme alla schermata scelta dalla ripresa:
   * chi e' tornato in partita trova l'avviso quando rientra in home. Un ritardo a tempo non
   * bastava: provato, la finestra vinceva la corsa.
   */
  const [avviato, setAvviato] = useState(false);
  useEffect(() => {
    if (!AVVISO_TORRE || schermata !== 'home' || !guidaFatta || !avviato || conferma) return;
    if (eExpert() && !impostazioni[AVVISO_EXPERT]) {
      avvisiVistiConExpert().forEach((chiave) => cambia(chiave, true));
      setConferma({
        icona: <Galloni />,
        titolo: t('expert.sei'),
        // A chi ha gia' finito anche le altre non si dice «giocale» (PO-096).
        testo: t(operaDaFare(OPERE[0]) ? 'expert.aperte' : 'expert.tutte'),
        etichettaTorna: t('expert.vaiMappa'),
        etichettaContinua: t('avvisoOpera.nonOra'),
        onTorna: () => { setConferma(null); setOperaMappa(operaDaFare(OPERE[0])?.id ?? null); setSchermata('quadri'); },
        onContinua: () => setConferma(null),
      });
      return;
    }
    const nuova = operaDaAnnunciare(impostazioni);
    if (!nuova) return;
    cambia(chiaveAvviso(nuova.id), true);
    setConferma({
      titolo: t(`opere.${nuova.id}`),
      testo: t(`avvisoOpera.testi.${nuova.id}`),
      etichettaTorna: t(`trionfo.vai.${nuova.id}`),
      etichettaContinua: t('avvisoOpera.nonOra'),
      onTorna: () => { setConferma(null); setOperaMappa(nuova.id); setSchermata('quadri'); },
      onContinua: () => setConferma(null),
    });
  }, [schermata, guidaFatta, avviato, conferma, impostazioni, quadriFatti, cambia, t]);

  /*
   * La pausa sulla plancia finale (PO-038). La fine "in corso" e' la partita finita (libera
   * e sfida: lo stato del motore, che a partita finita non cambia piu') o l'esito del
   * livello; `fineMostrata` e' quella di cui si e' gia' passati al risultato. Finche' le
   * due non coincidono si resta sulla plancia. Confrontare gli oggetti, e non un booleano,
   * fa ripartire la pausa da sola alla partita dopo, senza doverla azzerare in ogni strada
   * che ne comincia una (Riprova, Gioca ancora, Prossimo livello...).
   */
  const [fineMostrata, setFineMostrata] = useState(null);
  const finita = partita && partita.status === 'over';
  const fineInCorso = schermata === 'gioco' && finita ? partita
    : schermata === 'duello-gioco' && duello.partita?.status === 'over' ? duello.partita
    : schermata === 'quadro' && quadri.partita && quadri.esito ? quadri.esito
      : null;
  const inPausa = PAUSA_SULLA_PLANCIA && fineInCorso !== null && fineMostrata !== fineInCorso;
  const vaiAlRisultato = useCallback(() => setFineMostrata(fineInCorso), [fineInCorso]);
  // Se l'ultima mossa ha fatto passare un carro o crollare la Torre, prima lo si vede.
  const filmFinale = schermata === 'quadro' ? durataDelFilm(quadri.partita?.lastMove) : 0;
  // Vinto un livello con mosse avanzate, prima del risultato si contano (PO-070).
  const avanzate = schermata === 'quadro' && quadri.esito?.completato ? quadri.esito.mosseRimaste ?? 0 : 0;
  // La sfida finita non lascia l'ancora: ricaricando aprirebbe una sfida nuova (PO-039).
  const sfidaFinita = schermata === 'gioco' && modalita === 'sfida' && Boolean(finita);
  useEffect(() => {
    if (ANCORA_VIA_A_SFIDA_FINITA && sfidaFinita) scriviRotta('');
  }, [sfidaFinita]);
  useEffect(() => {
    if (!inPausa) return undefined;
    const timer = window.setTimeout(vaiAlRisultato, DURATA_PAUSA_FINE + filmFinale + durataDelFinale(avanzate));
    return () => window.clearTimeout(timer);
  }, [inPausa, vaiAlRisultato, filmFinale, avanzate]);

  /**
   * Un collegamento del tipo `#/sfida/2026-09-12` apre quella sfida all'avvio.
   *
   * Aspetta che la presentazione iniziale sia stata vista: buttare un giocatore al
   * primo avvio dentro una partita senza avergli detto le regole e' il modo piu' rapido
   * di fargli chiudere il gioco. Il collegamento non si perde, viene solo servito dopo.
   *
   * Un giorno non giocabile (il futuro, o una data inventata scritta a mano
   * nell'indirizzo) non fa niente e lascia la home: meglio una schermata normale che un
   * messaggio d'errore per una cosa che il giocatore non ha sbagliato.
   */
  const rotta = usaRotta();

  // Niente argomenti di proposito: e' passata come `onClick`, e l'evento del tocco non
  // deve poter valere come «confermato».
  const iniziaNuova = useCallback(() => {
    sbloccaAudio();
    suonoBottone();
    if (CONFERMA_NUOVA_LIBERA && liberaAMeta()) {
      // Dal menu della libera stessa la partita e' gia' a schermo: «Riprendi» chiude e
      // basta, cosi' non si perde nemmeno la mossa da annullare.
      const giaDentro = schermata === 'gioco' && modalita === 'libera' && partita?.status === 'playing';
      setConferma({
        titolo: t('conferma.liberaTitolo'),
        testo: t('conferma.liberaTesto'),
        etichettaTorna: t('conferma.riprendiLibera'),
        etichettaContinua: t('conferma.nuovaLibera'),
        onTorna: () => {
          setConferma(null);
          setMenuAperto(false);
          if (giaDentro || riprendi('libera')) {
            if (ANCORA_VIA_DALLA_LIBERA) scriviRotta('');
            setSchermata('gioco');
          }
          // Il pulsante «Menu» resta a schermo sotto il velo: si puo' dargli il fuoco subito.
          if (RIPRENDI_TORNA_A_MENU && giaDentro) {
            document.querySelector('.pl-hud__menu')?.focus({ preventScroll: true });
          }
        },
        onContinua: () => { setConferma(null); avviaNuovaLibera(); },
      });
      return;
    }
    avviaNuovaLibera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liberaAMeta, riprendi, schermata, modalita, partita?.status, t]);

  function avviaNuovaLibera() {
    if (ANCORA_VIA_DALLA_LIBERA) scriviRotta('');
    nuovaPartita();
    setSalvataggioDisponibile(false);
    setMenuAperto(false);
    setSchermata('gioco');
  }

  const riprendiPartita = useCallback(() => {
    if (riprendi()) setSchermata('gioco');
  }, [riprendi]);

  /**
   * Apre la sfida di un giorno. Senza argomenti e' quella di oggi.
   *
   * Se era rimasta a meta' una partita della sfida, si riprende invece di ricominciare
   * -- ma SOLO se e' dello stesso giorno che si sta aprendo. Con l'archivio le due cose
   * non coincidono piu': riprendere la sfida di ieri quando si chiede quella del 12
   * marzo darebbe al giocatore una partita che non ha chiesto, con il punteggio che
   * finisce nel giorno sbagliato.
   */
  const apriSfida = useCallback((giorno = giornoDiOggi(), confermato = false) => {
    if (!sfidaGiocabile(giorno)) return;
    sbloccaAudio();
    suonoBottone();
    // Quella di un altro giorno a meta' si perderebbe: prima si chiede (PO-008).
    const lasciata = sfidaAMeta();
    if (CONFERMA_ALTRA_SFIDA && !confermato && lasciata && lasciata !== giorno) {
      const quando = dataDistesa(lasciata);
      const nuova = giorno === giornoDiOggi()
        ? t('conferma.sfidaOggi')
        : t('conferma.sfidaDel').replace('{giorno}', dataDistesa(giorno));
      setConferma({
        titolo: t('conferma.sfidaTitolo').replace('{giorno}', quando),
        testo: t('conferma.sfidaTesto').replace('{nuova}', nuova).replace('{giorno}', quando),
        etichettaTorna: t('conferma.riprendiSfida').replace('{giorno}', quando),
        etichettaContinua: t('conferma.apri').replace('{nuova}', nuova),
        onTorna: () => {
          setConferma(null);
          if (!riprendi('sfida')) return;
          scriviRotta(rottaSfida(lasciata));
          setSchermata('gioco');
        },
        onContinua: () => { setConferma(null); apriSfida(giorno, true); },
      });
      return;
    }
    const salvata = cePartitaSalvata('sfida') ? riprendi('sfida') : null;
    if (salvata && salvata.seedLabel === giorno) {
      scriviRotta(rottaSfida(giorno));
      setSchermata('gioco');
      return;
    }
    if (salvata) abbandona();
    if (!nuovaSfida(giorno)) return;
    setSfidaSalvata(false);
    scriviRotta(rottaSfida(giorno));
    setSchermata('gioco');
  }, [cePartitaSalvata, riprendi, nuovaSfida, abbandona, sfidaAMeta, t]);

  // Un invito si legge una volta: finire la guida non deve riaprirlo.
  const rottaLetta = useRef(null);
  // Un collegamento a un duello: si rigioca la partita dell'altro e si chiede se accettare. Prima del
  // disegno, se no per un attimo si vedrebbe la guida.
  useLayoutEffect(() => {
    if (rotta?.nome !== 'duello' || rottaLetta.current === rotta || (!DUELLO_SENZA_GUIDA && !impostazioni.introVista && !guidaSaltata)) return;
    rottaLetta.current = rotta;
    scriviRotta('');
    const letto = decodifica(rotta.codice);
    // La risposta che ho mandato io, riaperta dalla chat: si rivede dal mio lato.
    const mio = letto?.altre ? leggiDuello() : null;
    if (mio?.duello.chi === 'amico' && mio.duello.seme === letto.seme && mio.partita.mosse.join() === letto.mosse.join() && duello.riprendi()) {
      setSchermata('duello-gioco');
      return;
    }
    // Aperto da chi non aveva sfidato, in un gruppo: «il tuo amico» e «tu» non sarebbero veri.
    setInvito(letto ? { ...letto, estraneo: RISPOSTA_PER_CHIUNQUE && Boolean(letto.altre) && !sfidaMia(letto) } : 'rotto');
    setMenuAperto(false); setConferma(null);
    setSchermata('duello');
  }, [rotta, impostazioni.introVista, guidaSaltata]);

  useEffect(() => {
    if (!rotta || rotta.nome !== 'sfida') return;
    // Basta essere USCITI dalla guida, non averla conclusa: chi arriva da un
    // collegamento a una sfida e sceglie "salta per ora" deve trovarci la sua sfida,
    // non la home. Il collegamento non si perde, viene solo servito dopo.
    if (!impostazioni.introVista && !guidaSaltata) return;
    // Gia' dentro quella sfida: non si ricomincia da capo a ogni ridisegno.
    if (modalita === 'sfida' && partita?.seedLabel === rotta.giorno) return;
    apriSfida(rotta.giorno);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotta, impostazioni.introVista, guidaSaltata]);

  /**
   * TORNARE DOV'ERAVAMO, se l'assenza e' stata breve.
   *
   * Su Android il gioco vive dentro una Trusted Web Activity: quando l'app va in secondo
   * piano il sistema puo' buttare via la pagina, e alla riapertura la TWA la ricarica da
   * zero. Chi ci gioca lo ha descritto cosi': "mettendo temporaneamente l'app in secondo
   * piano si perde la partita in corso, e' come se scadesse la sessione". La partita in
   * realta' non si perdeva (si salva a ogni mossa), si perdeva il POSTO -- e il livello
   * invece si perdeva sul serio, perche' non veniva salvato affatto.
   *
   * UNA VOLTA SOLA, AL PRIMO MONTAGGIO. Non e' una navigazione che si puo' rifare: se
   * questo effetto girasse di nuovo, riporterebbe dentro la partita chi e' appena uscito
   * per andare al menu. Per questo l'elenco delle dipendenze e' vuoto.
   *
   * LA GUIDA E IL COLLEGAMENTO A UNA SFIDA VENGONO PRIMA. Al primo avvio si spiegano le
   * regole, e un collegamento a una sfida e' un punto d'ingresso esplicito: in tutti e
   * due i casi il giocatore ha chiesto qualcosa, e la ripresa e' solo una comodita'.
   *
   * La finestra di due ore e il perche' stanno in persistence/ripresa.js.
   */
  useEffect(() => {
    setAvviato(true);
    if (rotta) return;
    const dove = leggiRipresa();
    if (!dove) return;
    if (dove.dove === 'duello') {
      if (duello.riprendi()) setSchermata('duello-gioco');
      return;
    }
    if (!impostazioni.introVista) {
      if (!RIPRESA_SENZA_GUIDA) return;
      // Vale come «Salta per ora»: per questa sessione e basta, la guida torna al
      // prossimo avvio senza partita in corso.
      setGuidaSaltata(true);
    }

    if (dove.dove === 'quadro') {
      if (quadri.riprendiSalvato()) setSchermata('quadro');
      return;
    }
    const quale = dove.dove === 'sfida' ? 'sfida' : 'libera';
    if (riprendi(quale)) setSchermata('gioco');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tornaAllaHome = useCallback(() => {
    // L'ancora della sfida non deve sopravvivere all'uscita: chi ricarica la pagina
    // dalla home si ritroverebbe dentro una partita che aveva appena abbandonato.
    scriviRotta('');
    abbandona();
    setStatistiche(loadStats());
    setSalvataggioDisponibile(cePartitaSalvata());
    setSfidaSalvata(sfidaInCorsoDi(giornoDiOggi()));
    setSfidaOggi(sfidaDelGiorno());
    setQuadriFatti(quantiSuperati());
    quadri.chiudi();
    setMenuAperto(false);
    setSchermata('home');
  }, [abbandona, cePartitaSalvata, sfidaInCorsoDi, quadri]);

  /**
   * Tutto quello che la home mostra, riletto dall'archivio. Serve dopo un'importazione
   * del salvataggio: la home teneva i numeri di prima («Livello 1», «0 di 100») finche'
   * non si ricaricava la pagina, e il pulsante grande apriva il livello sbagliato
   * (collaudo 1.21.6, B1). Rilegge anche record e impostazioni, che vivono negli hook.
   */
  const rileggiTutto = useCallback(() => {
    setStatistiche(loadStats());
    setSalvataggioDisponibile(cePartitaSalvata());
    setSfidaSalvata(sfidaInCorsoDi(giornoDiOggi()));
    setSfidaOggi(sfidaDelGiorno());
    setQuadriFatti(quantiSuperati());
    ricaricaRecord();
    ricaricaImpostazioni();
  }, [cePartitaSalvata, sfidaInCorsoDi, ricaricaRecord, ricaricaImpostazioni]);

  /**
   * Il giorno cambia anche a home aperta. La card della sfida diceva ancora il risultato
   * di ieri finche' non si ricaricava (collaudo 1.21.6, B3): si ricontrolla ogni minuto
   * e quando il gioco torna in primo piano, e si rilegge solo se il giorno e' cambiato.
   */
  const giornoVisto = useRef(giornoDiOggi());
  useEffect(() => {
    const controlla = () => {
      const oggi = giornoDiOggi();
      if (oggi === giornoVisto.current) return;
      giornoVisto.current = oggi;
      setSfidaOggi(sfidaDelGiorno());
      setSfidaSalvata(sfidaInCorsoDi(oggi));
    };
    const ogniMinuto = window.setInterval(controlla, 60000);
    document.addEventListener('visibilitychange', controlla);
    return () => {
      window.clearInterval(ogniMinuto);
      document.removeEventListener('visibilitychange', controlla);
    };
  }, [sfidaInCorsoDi]);

  const azzeraDati = useCallback(() => {
    clearAll();
    setStatistiche(loadStats());
    setSalvataggioDisponibile(false);
    setSfidaSalvata(false);
    setSfidaOggi(sfidaDelGiorno());
    setQuadriFatti(0);
    // Anche il record: la home mostrava ancora «Record 4.321» a dati azzerati
    // (collaudo 1.21.6, B2).
    ricaricaRecord();
    quadri.chiudi();
  }, [quadri, ricaricaRecord]);

  // --- Quadri --------------------------------------------------------------
  const apriQuadro = useCallback((definizione) => {
    sbloccaAudio();
    suonoBottone();
    // Lo stesso livello lasciato a meta' si riprende, non si ricomincia. Per ricominciare
    // c'e' «Riprova» nel menu del livello.
    const riprende = RIPRENDI_LIVELLO_A_MANO
      && quadri.numeroSalvato() === definizione.numero
      && quadri.riprendiSalvato();
    if (!riprende) quadri.apri(definizione);
    // L'opera in cui si sta giocando (PO-093): da li' riparte la home. Rigiocare un livello di
    // un'opera gia' finita non la cambia.
    const opera = definizione.prova ? null : operaDelQuadro(definizione.numero);
    if (opera && !operaCompletata(opera)) cambia('operaInCorso', opera.id);
    setSchermata('quadro');
  }, [quadri, cambia]);

  /** «Gioca» sull'obiettivo: se c'e' un ALTRO livello a meta', prima si chiede (PO-008, E1). */
  const avviaQuadro = useCallback(() => {
    const lasciato = quadri.livelloAMeta();
    if (CONFERMA_ALTRO_LIVELLO && lasciato !== null && lasciato !== quadri.quadro?.numero) {
      const altro = quadri.quadro?.numero;
      setConferma({
        titolo: t('conferma.livelloTitolo').replace('{n}', lasciato),
        testo: t('conferma.livelloTesto').replace('{altro}', altro).replace('{n}', lasciato),
        etichettaTorna: t('conferma.riprendiLivello').replace('{n}', lasciato),
        etichettaContinua: t('conferma.giocaLivello').replace('{altro}', altro),
        onTorna: () => { setConferma(null); quadri.riprendiSalvato(); },
        onContinua: () => { setConferma(null); quadri.avvia(); },
        primaContinua: GIOCA_PIENO_SE_SUPERATO && quadroSuperato(lasciato),
      });
      return;
    }
    quadri.avvia();
  }, [quadri, t]);

  /**
   * «Riprova» dal menu del livello in corso: con almeno una mossa fatta, prima si chiede
   * (PO-008, E2). «Torna al livello» chiude la domanda e lascia la partita com'era.
   */
  const riprovaLivello = useCallback(() => {
    setMenuAperto(false);
    if (CONFERMA_RIPROVA && !quadri.esito && quadri.partita?.stats.moves > 0) {
      const n = quadri.quadro.numero;
      setConferma({
        titolo: PROVA_COL_SUO_NOME && quadri.quadro.prova ? t('conferma.riprovaProva') : t('conferma.riprovaTitolo').replace('{n}', n),
        testo: t('conferma.riprovaTesto'),
        etichettaTorna: t('comune.tornaAllaPartita'),
        etichettaContinua: t('conferma.riprovaSi'),
        onTorna: () => {
          setConferma(null);
          // Si resta nel livello com'era: come «Riprendi la partita» della libera (O1).
          if (RIPRENDI_TORNA_A_MENU) document.querySelector('.pl-hud__menu')?.focus({ preventScroll: true });
        },
        onContinua: () => { setConferma(null); quadri.riprova(); },
        // Il menu si e' chiuso con «Riprova»: il fuoco torna al pulsante che lo riapre.
        ripiego: () => document.querySelector('.pl-hud__menu'),
      });
      return;
    }
    quadri.riprova();
  }, [quadri, t]);

  const tornaAiQuadri = useCallback(() => {
    setQuadriFatti(quantiSuperati());
    quadri.chiudi();
    setSchermata('quadri');
  }, [quadri]);

  /**
   * Il livello lasciato a meta', da mostrare sul pulsante grande della home. Si rilegge
   * a ogni cambio di schermata: la voce cambia uscendo da un livello, finendolo,
   * importando un salvataggio o azzerando i dati, e tutte queste strade passano da li'.
   */
  const livelloInSospeso = useMemo(
    () => {
      if (!RIPRENDI_LIVELLO_A_MANO || schermata !== 'home') return null;
      const salvato = quadri.numeroSalvato();
      if (salvato !== null && SOSPESO_SOLO_SE_DA_SUPERARE
        && salvato !== livelloCorrente && quadroSuperato(salvato)) return null;
      return salvato;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schermata, quadri.quadro, quadri.esito, livelloCorrente],
  );

  /**
   * Il pulsante principale della home: entra direttamente nel livello corrente, oppure
   * riprende quello lasciato a meta' (anche se non e' il corrente: e' la partita aperta,
   * come «Riprendi la partita» per la partita libera).
   */
  const giocaLivelloCorrente = useCallback(() => {
    const livello = quadroNumero(livelloInSospeso ?? livelloCorrente);
    if (livello) apriQuadro(livello);
    else setSchermata('quadri');
  }, [livelloCorrente, livelloInSospeso, apriQuadro]);

  const quadroSuccessivo = useCallback(() => {
    const prossimo = quadroNumero(quadroDopo(quadri.quadro?.numero ?? 0, TOTALE_QUADRI));
    if (prossimo) apriQuadro(prossimo);
    else tornaAiQuadri();
  }, [quadri.quadro, apriQuadro, tornaAiQuadri]);

  /**
   * Il conteggio dei livelli superati va riletto appena un livello finisce.
   *
   * Prima veniva aggiornato solo tornando alla mappa o alla home: bastava, perche'
   * lo leggeva solo la home. Adesso lo legge anche la schermata di vittoria, che deve
   * mostrare l'avanzamento COMPRESO il livello appena superato; con il valore vecchio
   * il giocatore vedrebbe la barra ferma proprio nel momento in cui e' andato avanti.
   */
  useEffect(() => {
    if (quadri.esito?.completato) setQuadriFatti(quantiSuperati());
  }, [quadri.esito]);

  // Finita la prova si passa al livello 1, con la sua presentazione: «Bravo» l'ha gia' detto il
  // conto delle mosse avanzate, e una schermata d'esito in piu' sarebbe un'altra cosa da leggere.
  // Persa (dieci mosse per tre righe, puo' capitare), si ricomincia.
  useEffect(() => {
    if (!quadri.quadro?.prova || !quadri.esito || inPausa) return;
    if (quadri.esito.completato) quadri.apri(quadroNumero(1));
    else quadri.riprova();
  }, [quadri, inPausa]);

  // --- Tasto Indietro di Android -------------------------------------------
  // Un passo indietro alla volta, nello stesso ordine dei pulsanti sullo schermo: prima
  // si chiude il menu se e' aperto, poi si risale di una schermata. Dalla home non si
  // fa niente, e il tasto torna a fare il suo mestiere: uscire dall'app.
  const passoIndietro = useCallback(() => {
    // Durante la pausa di fine partita Indietro porta al risultato, come un tocco: uscire
    // alla home salterebbe proprio il numero che la pausa vuole far leggere (PO-038).
    if (inPausa) { vaiAlRisultato(); return; }
    // La domanda di conferma per prima: Indietro la chiude e non perde niente.
    if (conferma) { setConferma(null); return; }
    if (menuAperto) { setMenuAperto(false); return; }
    if (schermata === 'quadro') { tornaAiQuadri(); return; }
    if (schermata === 'gioco') { tornaAllaHome(); return; }
    if (schermata.startsWith('duello-')) { setInvito(null); duello.lascia(); setSchermata('duello'); return; }
    if (schermata === 'sostieni') { setSchermata(sostieniDa); return; }
    setSchermata(GENITORE[schermata] ?? 'home');
  }, [inPausa, vaiAlRisultato, conferma, menuAperto, schermata, sostieniDa, tornaAiQuadri, tornaAllaHome]);

  useTastoIndietro(
    // Il menu conta come un gradino: si chiude col tasto Indietro senza uscire dalla
    // schermata sotto, come ci si aspetta da qualunque app Android.
    // "Sostieni" sta a due gradini se ci si e' arrivati da Info, a uno se dalla home:
    // la profondita' non e' una proprieta' della schermata, e' del percorso fatto.
    (schermata === 'sostieni' ? (sostieniDa === 'home' ? 1 : 2) : (PROFONDITA[schermata] ?? 1))
      + (menuAperto ? 1 : 0) + (conferma ? 1 : 0)
      // La pausa conta come il menu: un gradino che Indietro consuma senza uscire.
      + (inPausa ? 1 : 0),
    passoIndietro,
    // L'ancora della sfida sopravvive nelle voci di cronologia lasciate indietro:
    // qui si ripulisce, prima che qualcuno la rilegga e riapra la sfida.
    useCallback(() => {
      if (schermata === 'home') scriviRotta('');
      else if (ANCORA_VIA_DALLA_LIBERA && schermata === 'gioco' && modalita === 'libera') scriviRotta('');
      else if (ANCORA_VIA_A_SFIDA_FINITA && sfidaFinita) scriviRotta('');
      else if (ANCORA_SFIDA_DOPO_INDIETRO && schermata === 'gioco' && modalita === 'sfida' && partita?.seedLabel) {
        scriviRotta(rottaSfida(partita.seedLabel));
      }
    }, [schermata, modalita, partita?.seedLabel, sfidaFinita]),
  );

  const finestraConferma = conferma ? (
    <ConfermaPerdita
      icona={conferma.icona}
      titolo={conferma.titolo}
      testo={conferma.testo}
      etichettaTorna={conferma.etichettaTorna}
      etichettaContinua={conferma.etichettaContinua}
      onTorna={conferma.onTorna}
      onContinua={conferma.onContinua}
      onAnnulla={chiudiConferma}
      ripiego={conferma.ripiego}
      primaContinua={conferma.primaContinua === true}
    />
  ) : null;

  // Partita finita: dopo la pausa sulla plancia si passa da soli al riepilogo.
  const inGioco = partita && partita.status === 'playing';
  // Quante mosse restano nella sfida a schermo; null se non ha un limite (PO-073).
  const limiteSfida = modalita === 'sfida' ? mosseDellaSfida(partita?.seedLabel) : null;
  const mosseSfida = limiteSfida === null ? null : Math.max(0, limiteSfida - partita.stats.moves);
  // Che cosa sa la plancia della fine, finche' resta a schermo (PO-038).
  const fineSullaPlancia = inPausa ? {
    // La libera finisce solo cosi'; la sfida e i livelli anche per le mosse finite.
    nessunoEntra: schermata === 'duello-gioco' ? duello.restano > 0 : schermata === 'gioco' ? pezziMorti.length > 0 && pezziMorti.length === partita.hand.filter(Boolean).length : quadri.esito?.motivo === 'bloccato',
    mosseFinite: schermata === 'duello-gioco' ? duello.restano === 0 : schermata === 'gioco' ? mosseSfida === 0 : quadri.esito?.motivo === 'mosse',
    avanzate,
    attesa: filmFinale + ATTESA_FINALE,
    onAvanti: vaiAlRisultato,
  } : null;

  if (schermata === 'gioco' && finita && !inPausa) {
    return (
      <Telaio {...telaio}>
        <SchermoFine
          riepilogo={riepilogo}
          record={record}
          nuoviRecord={nuoviRecord}
          modalita={modalita}
          esitoSfida={esitoSfida}
          // Il giorno serve alla scheda condivisibile: il collegamento in fondo deve
          // aprire LA STESSA sfida, non la home ne' quella di oggi.
          giornoSfida={partita?.seedLabel ?? null}
          onRigioca={modalita === 'sfida'
            // Il giorno e' quello della partita appena finita: dall'archivio si rigioca
            // il 12 marzo, non oggi. Senza la lambda, per giunta, React passerebbe
            // l'evento del click al posto del giorno.
            ? () => apriSfida(partita?.seedLabel ?? giornoDiOggi())
            : iniziaNuova}
          onHome={tornaAllaHome}
          t={t}
        />
      </Telaio>
    );
  }

  /**
   * Il primo avvio: una schermata sola, e chi ha gia' giocato non la vede mai.
   *
   * «GIOCA» PORTA SULLA GRIGLIA, nella prova di un minuto (PO-072, GIOCA_DAL_PRIMO_TOCCO). Per molte versioni ha
   * portato alla home, perche' dei tester avevano creduto che PLINTO fosse solo la partita
   * senza fine e la home era l'unica schermata a mostrare la forma del gioco. Il prezzo pero'
   * erano altri due tocchi e una presentazione da leggere prima di muovere un pezzo, e quel
   * malinteso nasceva da «Inizia» che apriva la partita LIBERA: chi comincia dai livelli non
   * puo' credere che i livelli non esistano. La home resta a un tocco, «Vai alla home», e la
   * si incontra comunque uscendo dalla mappa. Dopo la prova viene il livello 1.
   *
   * IL COLLEGAMENTO A UNA SFIDA HA LA PRECEDENZA: si va alla home e l'effetto piu' su la apre.
   * Per questo non si usa `tornaAllaHome`, che cancellerebbe l'ancora.
   *
   * `sbloccaAudio` va chiamato QUI: e' il primo tocco della sessione, e i browser sbloccano
   * l'audio solo dentro un gesto.
   */
  if (!impostazioni.introVista && !guidaSaltata && !(DUELLO_SENZA_GUIDA && schermata.startsWith('duello'))) {
    const esci = () => {
      sbloccaAudio();
      suonoBottone();
      cambia('introVista', true);
      if (LEZIONI_QUANDO_SERVONO) cambia('lezioni', impostazioni.lezioni ?? []);
      setSchermata('home');
    };
    return (
      <Telaio {...telaio}>
        <PrimoAvvio
          t={t}
          animazioni={impostazioni.animazioni}
          onGioca={() => {
            esci();
            if (!GIOCA_DAL_PRIMO_TOCCO || rotta?.nome === 'sfida') return;
            // Chi ha gia' dei progressi (un salvataggio di prima) riprende da li': la prova e' per chi
            // comincia.
            if (livelloCorrente !== 1 || quadri.numeroSalvato() !== null) { giocaLivelloCorrente(); return; }
            quadri.apri(PROVA);
            quadri.avvia();
            setSchermata('quadro');
          }}
          onHome={esci}
          onRiprendi={() => { esci(); setSchermata('riprendi'); }}
        />
      </Telaio>
    );
  }

  // --- Duello --------------------------------------------------------------
  const avviaDuello = (...a) => { sbloccaAudio(); suonoBottone(); duello.avvia(...a); setMenuAperto(false); setSchermata('duello-gioco'); };
  if (schermata === 'duello') {
    const buono = invito && invito !== 'rotto' ? invito : null;
    const sospeso = statoDelDuello(leggiDuello());
    return (
      <Telaio {...telaio}>
        <SchermoDuello
          invito={buono} rotto={invito === 'rotto'} nuovo={!impostazioni.introVista} t={t}
          sospeso={sospeso}
          onRiprendi={() => { sbloccaAudio(); suonoBottone(); if (duello.riprendi()) setSchermata('duello-gioco'); }}
          onPlinto={() => avviaDuello('plinto')} onAmico={() => avviaDuello(null)}
          onAccetta={() => avviaDuello('amico', buono.seme, buono.mosse)}
          onGuarda={() => { sbloccaAudio(); suonoBottone(); duello.guarda(buono); setSchermata('duello-gioco'); }}
          onIndietro={() => setSchermata('home')}
        />
      </Telaio>
    );
  }
  if (schermata === 'duello-gioco' && duello.partita) {
    const { duello: d, partita: p } = duello;
    if (p.status === 'over' && !inPausa) {
      return (
        <Telaio {...telaio}>
          <FineDuello
            duello={d} passi={duello.passi} partita={p} ritrovato={duello.ritrovato} animazioni={impostazioni.animazioni} t={t}
            onRivincita={() => {
              // Dalla risposta di un amico: se c'e' un duello da finire o da mandare, prima si avverte.
              const stato = d.soloVista ? statoDelDuello(leggiDuello()) : null;
              const senzaRegole = REGOLE_ANCHE_DAL_RISULTATO && d.soloVista && !impostazioni.introVista;
              if (senzaRegole || stato === 'aMeta' || stato === 'daMandare') { duello.chiudi(); setInvito({ ...invito, altre: null }); setSchermata('duello'); return; }
              const via = () => avviaDuello(d.chi, d.seme, d.sue);
              if (!RIVINCITA_CHIEDE || d.chi !== 'amico' || d.soloVista || d.mandato !== false) { via(); return; }
              setConferma({
                titolo: t('conferma.risultatoTitolo'), testo: t('conferma.risultatoTesto'),
                etichettaTorna: t('conferma.risultatoTorna'), etichettaContinua: t('duello.rivincita'),
                onTorna: () => setConferma(null), onContinua: () => { setConferma(null); via(); },
              });
            }}
            onPassa={(mosse) => avviaDuello('vicino', d.seme, mosse)}
            onMandato={duello.segnaMandato}
            onNuovo={() => avviaDuello('plinto')}
            onHome={() => { duello.chiudi(); setInvito(null); tornaAllaHome(); }}
          />
          {finestraConferma}
        </Telaio>
      );
    }
    return (
      <Telaio {...telaio} conOpera>
        <SchermoGioco
          partita={p} siPuoAnnullare={duello.siPuoAnnullare} onAnnulla={duello.annulla}
          record={null} pezziMorti={duello.pezziMorti} onGioca={duello.gioca}
          onMenu={() => setMenuAperto(true)} coperto={menuAperto} animazioni={impostazioni.animazioni}
          modalita="duello" mosseSfida={duello.restano} fine={fineSullaPlancia}
          intestazione={<BarraDuello duello={d} altro={duello.altro} punti={p.score} restano={duello.restano} t={t} />}
          t={t}
        />
        {menuAperto ? (
          <MenuPartita etichetta={t('hud.menu')} etichettaTorna={t('comune.tornaAllaPartita')} onChiudi={chiudiMenu} coperto={false}>
            <button type="button" className="pl-btn pl-btn--largo" onClick={() => avviaDuello(d.chi, d.seme, d.sue)}>{t('duello.daCapo')}</button>
            <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={() => { setMenuAperto(false); setInvito(null); duello.lascia(); setSchermata('duello'); }}>{t('duello.lascia')}</button>
          </MenuPartita>
        ) : null}
      </Telaio>
    );
  }

  // --- Quadro in corso, oppure il suo esito --------------------------------
  if (schermata === 'quadro' && quadri.quadro && quadri.partita) {
    if (quadri.esito && !inPausa && !quadri.quadro.prova) {
      // I progressi si leggono DAI PROGRESSI SALVATI, non da `quadriFatti`: quel numero
      // e' uno stato di React aggiornato dopo, e alla prima resa dell'esito racconta
      // ancora il percorso di un istante fa. La festa finale che arriva un livello in
      // ritardo sarebbe il difetto piu' beffardo possibile.
      const appenaVinto = quadri.esito.completato
        ? { numero: quadri.quadro.numero, primaVolta: Boolean(quadri.esito.primaVolta) }
        : null;
      // Il percorso che conta qui e' quello dell'OPERA del livello: la festa del Ponte
      // arriva quando e' finito il Ponte, quella della Torre quando e' finita la Torre.
      const opera = operaDelQuadro(quadri.quadro.numero);
      const percorso = riepilogoPercorso(undefined, livelliDellOpera(opera), opera.da);
      const successiva = operaDaFare(opera);
      const diventaExpert = opera.id === OPERE[0].id;
      const entra = (o) => {
        const primo = o ? quadroNumero(prossimoQuadro(TOTALE_QUADRI, undefined, o.id)) : null;
        if (primo) apriQuadro(primo);
        else tornaAiQuadri();
      };
      const atto = appenaVinto
        ? riepilogoAtto(attoDelQuadro(quadri.quadro.numero), appenaVinto)
        : null;

      // La festa finale si mostra quando questa vittoria ha CHIUSO il percorso: non
      // basta che il percorso sia completo (lo resta per sempre, e la rivedresti a ogni
      // livello rigiocato), serve che sia questa vittoria ad averlo completato -- cioe'
      // che il livello appena vinto fosse ancora da superare.
      if (percorso.completo && appenaVinto?.primaVolta) {
        return (
          <Telaio {...telaio}>
            <SchermoTrionfo
              riepilogo={percorso}
              opera={opera}
              successiva={successiva}
              // La festa di un'opera annuncia gia' la successiva: l'avviso non deve ripeterlo.
              // Quella del Ponte annuncia il titolo di PLINTO Expert e tutte le opere aperte.
              onMostrata={successiva && AVVISO_TORRE
                ? () => (diventaExpert ? avvisiVistiConExpert() : [chiaveAvviso(successiva.id)])
                  .forEach((chiave) => cambia(chiave, true)) : undefined}
              expert={diventaExpert}
              onEntra={entra}
              animazioni={impostazioni.animazioni}
              onLibera={iniziaNuova}
              onElenco={tornaAiQuadri}
              t={t}
            />
            {finestraConferma}
          </Telaio>
        );
      }

      return (
        <Telaio {...telaio}>
          <SchermoFineQuadro
            quadro={quadri.quadro}
            esito={quadri.esito}
            // L'ultimo livello giocabile, non solo l'ultimo del gioco: dopo il centesimo
            // la Torre puo' essere ancora chiusa (si apre finendo tutto il Ponte), e un
            // pulsante "Livello successivo" che porta a un livello chiuso non porta da
            // nessuna parte.
            ultimo={quadri.quadro.numero >= TOTALE_QUADRI || !quadroSbloccato(quadri.quadro.numero + 1)}
            opera={opera}
            superatiTotali={superatiNellOpera(opera)}
            atto={atto}
            percorsoCompleto={percorso.completo}
            animazioni={impostazioni.animazioni}
            onRiprova={quadri.riprova}
            onProssimo={quadroSuccessivo}
            onElenco={tornaAiQuadri}
            t={t}
          />
        </Telaio>
      );
    }
    // Prima di giocare, Plinto dice che cosa chiede questo Quadro e come ottenerlo.
    if (quadri.daPresentare) {
      return (
        <Telaio {...telaio}>
          <AperturaQuadro
            quadro={quadri.quadro}
            onGioca={avviaQuadro}
            onElenco={tornaAiQuadri}
            animazioni={impostazioni.animazioni}
            consiglio={tentativiDi(quadri.quadro.numero) > 0 && !quadroSuperato(quadri.quadro.numero)}
            t={t}
          />
          {finestraConferma}
        </Telaio>
      );
    }

    return (
      <Telaio {...telaio}>
        <SchermoGioco
          partita={quadri.partita}
          siPuoAnnullare={quadri.siPuoAnnullare}
          onAnnulla={quadri.annulla}
          record={recordLibera}
          pezziMorti={deadPiecesDi(quadri.partita)}
          onGioca={quadri.gioca}
          onMenu={() => setMenuAperto(true)}
          coperto={menuAperto || !!conferma}
          animazioni={impostazioni.animazioni}
          quadro={quadri.quadro}
          insegna={PRIMA_MOSSA_MOSTRATA && quadri.quadro.prova === true}
          statoQuadro={quadri.stato}
          attrezzi={quadri.quadro.prova ? null : quadri.attrezzi}
          suggerimento={quadri.suggerimento}
          onCarriola={quadri.usaCarriola}
          onGessetto={quadri.usaGessetto}
          onPiccone={quadri.usaPiccone}
          onMensola={quadri.usaMensola}
          onRiprendiMensola={quadri.riprendiMensola}
          fine={fineSullaPlancia}
          lezioni={LEZIONI_QUANDO_SERVONO ? impostazioni.lezioni : null}
          onLezione={segnaLezione}
          t={t}
        />
        {menuAperto ? (
          <MenuPartita
            etichetta={t('hud.menu')}
            etichettaTorna={t('comune.tornaAllaPartita')}
            onChiudi={chiudiMenu}
            coperto={!!conferma}
          >
            <button type="button" className="pl-btn pl-btn--largo" onClick={riprovaLivello}>
              {t('quadri.riprova')}
            </button>
            <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={() => { setMenuAperto(false); tornaAiQuadri(); }}>
              {t('quadri.elenco')}
            </button>
          </MenuPartita>
        ) : null}
        {finestraConferma}
      </Telaio>
    );
  }

  return (
    <Telaio {...telaio}>
      {schermata === 'gioco' && (inGioco || inPausa) ? (
        <SchermoGioco
          partita={partita}
          siPuoAnnullare={siPuoAnnullare}
          onAnnulla={annulla}
          record={record}
          pezziMorti={pezziMorti}
          onGioca={gioca}
          onMenu={() => setMenuAperto(true)}
          coperto={menuAperto || !!conferma}
          animazioni={impostazioni.animazioni}
          modalita={modalita}
          mosseSfida={mosseSfida}
          fine={fineSullaPlancia}
          lezioni={LEZIONI_QUANDO_SERVONO ? impostazioni.lezioni : null}
          onLezione={segnaLezione}
          t={t}
        />
      ) : null}

      {schermata === 'home' ? (
        <SchermoHome
          record={recordLibera}
          cePartitaSalvata={salvataggioDisponibile}
          sfidaOggi={sfidaOggi}
          sfidaInCorso={sfidaSalvata}
          // Il conteggio della home e' quello dell'opera in cui si sta giocando: "12 di
          // 100" della Torre, non "112 di 200" di un percorso che a meta' cambia regole.
          quadriFatti={superatiNellOpera(operaDelQuadro(livelloCorrente))}
          quadriTotali={livelliDellOpera(operaDelQuadro(livelloCorrente))}
          operaCorrente={operaDelQuadro(livelloCorrente).id}
          livelloCorrente={livelloCorrente}
          livelloInSospeso={livelloInSospeso}
          expert={eExpert()}
          versione={__APP_VERSION__}
          animazioni={impostazioni.animazioni}
          onQuadri={() => setSchermata('quadri')}
          onGiocaLivello={giocaLivelloCorrente}
          onGioca={iniziaNuova}
          onRiprendi={riprendiPartita}
          onSfida={() => apriSfida()}
          onArchivio={() => setSchermata('archivio')}
          onDuello={() => { sbloccaAudio(); suonoBottone(); setInvito(null); setSchermata('duello'); }}
          onVai={setSchermata}
          onSostieni={() => { setSostieniDa('home'); setSchermata('sostieni'); }}
          t={t}
        />
      ) : null}

      {schermata === 'profilo' ? (
        <SchermoProfilo onIndietro={() => setSchermata('home')} onGioca={iniziaNuova} t={t} />
      ) : null}

      {schermata === 'archivio' ? (
        <SchermoArchivio
          onApri={apriSfida}
          onIndietro={() => setSchermata('home')}
          t={t}
        />
      ) : null}

      {schermata === 'quadri' ? (
        <SchermoQuadri
          onApri={apriQuadro}
          operaIniziale={operaMappa}
          onOpera={setOperaGuardata}
          operaInCorso={impostazioni.operaInCorso}
          animazioni={impostazioni.animazioni}
          onIndietro={() => setSchermata('home')}
          // Dopo l'azzeramento il conteggio va riletto: la mappa si ridisegna da sola
          // perche' rilegge il salvataggio, ma la home mostrerebbe ancora il vecchio
          // livello sul pulsante principale.
          onAzzerato={() => setQuadriFatti(quantiSuperati())}
          t={t}
        />
      ) : null}

      {schermata === 'statistiche' ? (
        <SchermoStatistiche
          onGioca={iniziaNuova}
          record={loadRecords('libera')}
          recordSfida={RECORD_SEPARATI ? loadRecords('sfida') : null}
          recordSfidaCorta={RECORD_SEPARATI ? loadRecords('sfida-corta') : null}
          stats={statistiche}
          storicoSfide={storicoSfide()}
          onIndietro={() => setSchermata('home')}
          t={t}
        />
      ) : null}

      {schermata === 'impostazioni' ? (
        <SchermoImpostazioni
          impostazioni={impostazioni}
          cambia={cambia}
          inverti={inverti}
          onAzzera={azzeraDati}
          onImportato={rileggiTutto}
          onIndietro={() => setSchermata('home')}
          t={t}
        />
      ) : null}

      {schermata === 'installa' ? (
        <SchermoInstallaApple onIndietro={() => setSchermata('home')} t={t} />
      ) : null}

      {schermata === 'riprendi' ? (
        <SchermoRiprendi onIndietro={() => setSchermata('home')} onApplicato={rileggiTutto} t={t} />
      ) : null}

      {schermata === 'aiuto' ? (
        <SchermoComeSiGioca onIndietro={() => setSchermata('home')} t={t} />
      ) : null}

      {schermata === 'info' ? (
        <SchermoInfo
          onIndietro={() => setSchermata('home')}
          onSostieni={() => { setSostieniDa('info'); setSchermata('sostieni'); }}
          t={t}
        />
      ) : null}

      {schermata === 'sostieni' ? (
        <SchermoSostieni onIndietro={() => setSchermata(sostieniDa)} t={t} />
      ) : null}

      {menuAperto ? (
        <MenuPartita
          etichetta={t('hud.menu')}
          etichettaTorna={t('comune.tornaAllaPartita')}
          onChiudi={chiudiMenu}
          coperto={!!conferma}
        >
          <button type="button" className="pl-btn pl-btn--largo" onClick={iniziaNuova}>
            {t('home.nuovaPartita')}
          </button>
          <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={tornaAllaHome}>
            {t('fine.home')}
          </button>
        </MenuPartita>
      ) : null}
      {finestraConferma}
    </Telaio>
  );
}
