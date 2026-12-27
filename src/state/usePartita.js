import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createGame, placePiece, serializeGame, deserializeGame, summarize, deadPieces,
} from '../core/engine.js';
import { useAnnulla } from './useAnnulla.js';
import { read, write, remove, chiavePartita } from '../persistence/storage.js';
import { segnaPosto, dimenticaPosto } from '../persistence/ripresa.js';
import { loadRecords, recordGame } from '../persistence/records.js';
import { registraPartita } from '../persistence/profilo.js';
import { registraSfida } from '../persistence/sfide.js';
import { giornoDiOggi, sfidaGiocabile, mosseDellaSfida, chiudiAlLimite } from '../core/sfida.js';

/**
 * Interruttori per la prova rosso/verde (collaudo della 2.2.0), in `tests/e2e/sfida-mosse.mjs`.
 *
 * RECORD_DELLA_SFIDA_GIUSTO (PO-077): il record che si legge mentre si gioca e' quello delle sfide dello
 * stesso tipo. Prima, nelle sfide a trenta mosse si leggeva quello delle sfide senza limite: 8000 da
 * battere in trenta mosse, o 0 a chi e' nuovo.
 * SFIDA_OLTRE_SI_CHIUDE (PO-081): una sfida gia' oltre il limite, giocata con una versione vecchia, si
 * chiude appena la si riapre invece di dire «Restano 0 mosse» e finire alla mossa dopo.
 */
const RECORD_DELLA_SFIDA_GIUSTO = true;
const SFIDA_OLTRE_SI_CHIUDE = true;

/** Il record da mostrare e battere in questa partita. */
function recordDi(modalita, giorno) {
  const corta = RECORD_DELLA_SFIDA_GIUSTO && modalita === 'sfida' && mosseDellaSfida(giorno) !== null;
  return loadRecords(corta ? 'sfida-corta' : modalita);
}

/**
 * Collega il motore puro a React.
 *
 * Il motore non sa nulla di React e React non conosce le regole: qui c'e' l'unico
 * punto di contatto. Ogni mossa produce un nuovo stato immutabile, quindi il
 * rendering e' banale e non servono riconciliazioni manuali.
 *
 * La partita in corso viene salvata a ogni mossa: chiudere l'app o ricevere una
 * telefonata non deve costare la partita.
 */
export function usePartita() {
  const [partita, setPartita] = useState(null);
  // 'libera' oppure 'sfida': cambia solo lo slot di salvataggio e la registrazione
  // del risultato. Le regole sono identiche, ed e' importante che restino tali; la sfida ha solo
  // un numero di mosse (core/sfida.js, PO-073).
  const [modalita, setModalita] = useState('libera');
  const [esitoSfida, setEsitoSfida] = useState(null);
  // `record` e' quello della modalita' in gioco (la testata, la fine partita);
  // `recordLibera` e' quello che la home mette accanto a «Partita libera». Sono due
  // perche' dopo una sfida `record` e' quello della sfida (collaudo 1.21.6, B7).
  const [record, setRecord] = useState(() => loadRecords('libera'));
  const [recordLibera, setRecordLibera] = useState(() => loadRecords('libera'));
  const [nuoviRecord, setNuoviRecord] = useState([]);
  const registrata = useRef(false);

  /** Riprende una partita salvata, se ce n'e' una ancora in corso. */
  const partitaSalvata = useCallback((quale = 'libera') => {
    const raw = read(chiavePartita(quale), null);
    if (!raw) return null;
    const stato = deserializeGame(raw);
    return stato && stato.status === 'playing' ? stato : null;
  }, []);

  const nuovaPartita = useCallback((opzioni = {}, quale = 'libera') => {
    // `opzioni` va dritto al motore: seme, griglia iniziale, modalita'. La partita
    // libera e la Sfida del Giorno non ne passano nessuna di particolare -- i Quadri,
    // che sono l'unica modalita' con l'anteprima, non passano di qui (vedi useQuadro).
    registrata.current = false;
    setNuoviRecord([]);
    setEsitoSfida(null);
    setModalita(quale);
    setRecord(recordDi(quale, opzioni.seed));
    const stato = createGame(opzioni);
    setPartita(stato);
    write(chiavePartita(quale), serializeGame(stato));
    return stato;
  }, []);

  /**
   * Avvia la sfida di un giorno: il seme e' la data, quindi la partita e' uguale per
   * tutti quelli che giocano quel giorno.
   *
   * Il giorno e' un parametro perche' esiste l'archivio: le sfide passate non sono
   * salvate da nessuna parte, si RICALCOLANO dalla data. Un giorno non giocabile (il
   * futuro, o una data precedente alla prima sfida) non avvia niente e restituisce
   * null: il controllo sta qui e non solo nell'interfaccia, perche' l'indirizzo si puo'
   * scrivere a mano.
   */
  const nuovaSfida = useCallback((giorno = giornoDiOggi()) => (
    sfidaGiocabile(giorno) ? nuovaPartita({ seed: giorno }, 'sfida') : null
  ), [nuovaPartita]);

  const riprendi = useCallback((quale = 'libera') => {
    const stato = partitaSalvata(quale);
    if (!stato) return null;
    registrata.current = false;
    setNuoviRecord([]);
    setEsitoSfida(null);
    setModalita(quale);
    setRecord(recordDi(quale, stato.seedLabel));
    const chiusa = SFIDA_OLTRE_SI_CHIUDE && quale === 'sfida' ? chiudiAlLimite(stato) : stato;
    // Senza `lastMove`: nessuna mossa e' stata fatta adesso, e non deve scoppiare niente.
    setPartita(chiusa === stato ? stato : { ...chiusa, lastMove: null });
    return stato;
  }, [partitaSalvata]);

  const abbandona = useCallback(() => {
    // La partita resta salvata -- "Riprendi" in home continua a funzionare -- ma il
    // posto no: chi esce di sua volonta' al prossimo avvio vuole il menu.
    dimenticaPosto();
    setPartita(null);
    setNuoviRecord([]);
  }, []);

  const gioca = useCallback((handIndex, row, col) => {
    let esito = null;
    setPartita((prev) => {
      if (!prev) return prev;
      const mossa = placePiece(prev, handIndex, row, col);
      if (mossa === prev) return prev;         // mossa illegale: nessun effetto
      const dopo = modalita === 'sfida' ? chiudiAlLimite(mossa) : mossa;
      esito = dopo.lastMove;
      return dopo;
    });
    return esito;
  }, [modalita]);

  // Salvataggio automatico e registrazione dei record a fine partita.
  useEffect(() => {
    if (!partita) return;
    if (partita.status === 'playing') {
      write(chiavePartita(modalita), serializeGame(partita));
      // E anche DOVE si sta giocando: serve a ritrovare il posto se il sistema butta
      // via la pagina mentre l'app e' in secondo piano. Vedi persistence/ripresa.js.
      segnaPosto(modalita === 'sfida' ? 'sfida' : 'gioco');
      return;
    }
    if (registrata.current) return;
    registrata.current = true;
    remove(chiavePartita(modalita));
    // Partita finita: non c'e' piu' un posto in cui tornare.
    dimenticaPosto();
    const riepilogo = summarize(partita);
    const corta = modalita === 'sfida' && mosseDellaSfida(partita.seedLabel) !== null;
    const esito = recordGame(riepilogo, corta ? 'sfida-corta' : modalita);
    // Il profilo di gioco: entrano partita libera e sfida, non i livelli. I livelli
    // partono da griglie costruite a mano e falserebbero la mappa degli appoggi
    // facendola somigliare al loro disegno invece che al modo di giocare di chi guarda.
    registraPartita(riepilogo);
    setRecord(esito.records);
    setRecordLibera(loadRecords('libera'));
    setNuoviRecord(esito.nuoviRecord);
    // Il giorno della sfida e' quello della partita giocata, non quello di oggi: con
    // l'archivio le due cose non coincidono piu'. `seedLabel` conserva la data usata
    // come seme, quindi la partita sa da sola a quale giorno appartiene -- anche se e'
    // stata ripresa il giorno dopo averla lasciata a meta'.
    if (modalita === 'sfida') {
      setEsitoSfida(registraSfida(riepilogo.score, partita.seedLabel ?? giornoDiOggi()));
    }
  }, [partita, modalita]);

  // Il "rimetti a posto" vale anche qui: lo scivolone del dito capita in partita libera
  // e nella sfida come nei livelli. Ripristinare uno stato precedente e' sicuro perche'
  // il motore e' puro -- dentro quello stato ci sono anche il generatore casuale e la
  // terna in anteprima, quindi la sfida del giorno resta identica per tutti.
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);

  return {
    partita,
    siPuoAnnullare,
    annulla,
    modalita,
    esitoSfida,
    record,
    recordLibera,
    nuoviRecord,
    pezziMorti: partita ? deadPieces(partita) : [],
    riepilogo: partita ? summarize(partita) : null,
    nuovaPartita,
    nuovaSfida,
    riprendi,
    abbandona,
    gioca,
    cePartitaSalvata: (quale = 'libera') => partitaSalvata(quale) !== null,
    /**
     * C'e' una sfida lasciata a meta' PROPRIO di quel giorno? Il salvataggio della sfida
     * e' uno solo: quella di ieri non si "riprende" aprendo quella di oggi (collaudo
     * 1.21.6, B4: la home diceva «Riprendi la sfida» e poi ne partiva una nuova).
     */
    sfidaInCorsoDi: (giorno) => partitaSalvata('sfida')?.seedLabel === giorno,
    /**
     * La sfida lasciata a meta' con almeno una mossa, senza caricarla: serve a chiedere
     * conferma prima di coprirla con quella di un altro giorno (PO-008). Una sfida aperta
     * e mai toccata non ha niente da perdere, e non merita la domanda.
     */
    sfidaAMeta: () => {
      const stato = partitaSalvata('sfida');
      return stato && stato.stats.moves > 0 ? stato.seedLabel : null;
    },
    /** La partita libera in corso con almeno una mossa: prima di coprirla si chiede (H1). */
    liberaAMeta: () => (partitaSalvata('libera')?.stats.moves ?? 0) > 0,
    /** Rilegge i record dall'archivio (dopo un'importazione o un azzeramento). */
    ricaricaRecord: () => {
      setRecord(loadRecords(modalita));
      setRecordLibera(loadRecords('libera'));
    },
  };
}
