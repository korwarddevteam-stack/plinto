import { useCallback, useEffect, useMemo, useState } from 'react';
import { iniziaDuello, giocaNelDuello, daMosse, rigioca, allaMossa, MOSSE_DUELLO } from '../core/duello.js';
import { deadPieces } from '../core/engine.js';
import { randomSeed, createRng } from '../core/rng.js';
import { chooseMove } from '../sim/player.mjs';
import { salvaDuello, leggiDuello, dimenticaDuello, lasciaDuello, perUnLink, ricordaSfida } from '../persistence/duello.js';
import { useAnnulla } from './useAnnulla.js';

/** Interruttore per la prova rosso/verde in `tests/e2e/duello.mjs`: un duello da mandare non si butta. */
export const DUELLO_DA_MANDARE_RESTA = true;

/** La partita di Plinto: il giocatore artificiale del bilanciamento, coi suoi stessi pezzi. */
function partitaDiPlinto(seme) {
  let p = iniziaDuello(seme, 0);
  const rng = createRng(seme);
  while (p.status === 'playing') {
    const m = chooseMove(p, 'normale', rng);
    if (!m) break;
    p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0);
  }
  return p.mosse;
}

/**
 * Il duello a schermo. Scrive solo nella sua chiave (`persistence/duello.js`): livelli, record,
 * gettoni e partita in corso restano com'erano.
 */
export function useDuello() {
  // { seme, chi: 'plinto'|'amico'|'vicino'|null, sue: le mosse dell'altro, o null se si gioca per primi,
  //   mandato: il link e' partito, soloVista: e' la risposta di un amico, non si scrive da nessuna parte,
  //   estraneo: la sfida non era partita da questo telefono }
  const [duello, setDuello] = useState(null);
  const [partita, setPartita] = useState(null);
  const [ritrovato, setRitrovato] = useState(false);
  const avvia = useCallback((chi, seme = randomSeed(), sue = null) => {
    setDuello({ seme, chi, sue: chi === 'plinto' && !sue ? partitaDiPlinto(seme) : sue, mandato: false });
    setPartita(iniziaDuello(seme)); setRitrovato(false);
  }, []);
  const gioca = useCallback((i, r, c) => setPartita((p) => (p ? giocaNelDuello(p, i, r, c) : p)), []);
  const lascia = useCallback(() => { if (!duello?.soloVista) lasciaDuello(); setDuello(null); setPartita(null); }, [duello]);
  /** Alla home dal risultato. Un duello fatto per un link resta: si puo' ancora mandare. */
  const chiudi = useCallback(() => {
    if (duello?.soloVista) { /* non era suo: l'ultimo duello salvato e il posto restano com'erano */ }
    else if (duello && perUnLink(duello) && DUELLO_DA_MANDARE_RESTA) lasciaDuello(); else dimenticaDuello();
    setDuello(null); setPartita(null);
  }, [duello]);
  const segnaMandato = useCallback(() => { if (duello) { ricordaSfida(duello); setDuello({ ...duello, mandato: true }); } }, [duello]);
  /** La risposta di un amico: la sua partita accanto alla mia, gia' finite tutte e due. */
  const guarda = useCallback(({ seme, mosse, altre, estraneo }) => {
    setDuello({ seme, chi: 'amico', sue: mosse, soloVista: true, estraneo });
    setPartita({ ...daMosse(seme, altre), lastMove: null }); setRitrovato(false);
  }, []);
  const riprendi = useCallback(() => {
    const salvato = leggiDuello();
    if (!salvato) { dimenticaDuello(); return false; }
    setDuello(salvato.duello); setPartita(salvato.partita);
    setRitrovato(salvato.partita.status === 'over');
    return true;
  }, []);
  // Anche finito resta scritto: chi chiude l'app prima di mandare il link lo ritrova.
  useEffect(() => { if (duello && partita && !duello.soloVista) salvaDuello(duello, partita.mosse); }, [duello, partita]);
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);
  const mosse = partita?.mosse.length ?? 0;
  const { seme, sue } = duello ?? {};
  const passi = useMemo(() => (sue ? rigioca(seme, sue) : null), [seme, sue]);
  const altro = useMemo(() => (passi ? allaMossa(passi, mosse) : null), [passi, mosse]);
  return {
    duello, passi, ritrovato, partita, altro, avvia, gioca, lascia, chiudi, riprendi, guarda, segnaMandato, siPuoAnnullare, annulla,
    restano: MOSSE_DUELLO - mosse, pezziMorti: partita ? deadPieces(partita) : [],
  };
}
