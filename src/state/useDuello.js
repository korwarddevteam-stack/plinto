import { useCallback, useMemo, useState } from 'react';
import { iniziaDuello, giocaNelDuello, rigioca, allaMossa, MOSSE_DUELLO } from '../core/duello.js';
import { deadPieces } from '../core/engine.js';
import { randomSeed, createRng } from '../core/rng.js';
import { chooseMove } from '../sim/player.mjs';
import { useAnnulla } from './useAnnulla.js';

/** La partita di Plinto: il giocatore artificiale del bilanciamento, coi suoi stessi pezzi. */
function partitaDiPlinto(seme) {
  let p = iniziaDuello(seme, 0);
  const rng = createRng(seme);
  while (p.status === 'playing') {
    const m = chooseMove(p, 'normale', rng);
    if (!m) break;
    p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0);
  }
  return rigioca(seme, p.mosse);
}

/**
 * Il duello a schermo. NON SCRIVE NIENTE nell'archivio del giocatore: livelli, record, gettoni e
 * partita in corso restano com'erano.
 */
export function useDuello() {
  const [duello, setDuello] = useState(null);   // { seme, chi: 'plinto'|'amico'|null, passi }
  const [partita, setPartita] = useState(null);
  const avvia = useCallback((chi, seme = randomSeed(), passi = null) => {
    setDuello({ seme, chi, passi: chi === 'plinto' && !passi ? partitaDiPlinto(seme) : passi });
    setPartita(iniziaDuello(seme));
  }, []);
  const gioca = useCallback((i, r, c) => setPartita((p) => (p ? giocaNelDuello(p, i, r, c) : p)), []);
  const chiudi = useCallback(() => { setDuello(null); setPartita(null); }, []);
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);
  const mosse = partita?.mosse.length ?? 0;
  const altro = useMemo(() => (duello?.passi ? allaMossa(duello.passi, mosse) : null), [duello, mosse]);
  return {
    duello, partita, altro, avvia, gioca, chiudi, siPuoAnnullare, annulla,
    restano: MOSSE_DUELLO - mosse, pezziMorti: partita ? deadPieces(partita) : [],
  };
}
