import { useCallback, useEffect, useMemo, useState } from 'react';
import { iniziaDuello, giocaNelDuello, rigioca, allaMossa, MOSSE_DUELLO } from '../core/duello.js';
import { deadPieces } from '../core/engine.js';
import { randomSeed, createRng } from '../core/rng.js';
import { chooseMove } from '../sim/player.mjs';
import { salvaDuello, leggiDuello, dimenticaDuello, lasciaDuello } from '../persistence/duello.js';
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
  return p.mosse;
}

/**
 * Il duello a schermo. Scrive solo nella sua chiave (`persistence/duello.js`): livelli, record,
 * gettoni e partita in corso restano com'erano.
 */
export function useDuello() {
  // { seme, chi: 'plinto'|'amico'|null, sue: le mosse dell'altro, o null se si gioca per primi }
  const [duello, setDuello] = useState(null);
  const [partita, setPartita] = useState(null);
  const [ritrovato, setRitrovato] = useState(false);
  const avvia = useCallback((chi, seme = randomSeed(), sue = null) => {
    setDuello({ seme, chi, sue: chi === 'plinto' && !sue ? partitaDiPlinto(seme) : sue });
    setPartita(iniziaDuello(seme)); setRitrovato(false);
  }, []);
  const gioca = useCallback((i, r, c) => setPartita((p) => (p ? giocaNelDuello(p, i, r, c) : p)), []);
  const lascia = useCallback(() => { setDuello(null); setPartita(null); lasciaDuello(); }, []);
  const chiudi = useCallback(() => { setDuello(null); setPartita(null); dimenticaDuello(); }, []);
  const riprendi = useCallback(() => {
    const salvato = leggiDuello();
    if (!salvato) { dimenticaDuello(); return false; }
    setDuello(salvato.duello); setPartita(salvato.partita);
    setRitrovato(salvato.partita.status === 'over');
    return true;
  }, []);
  // Anche finito resta scritto: chi chiude l'app prima di mandare il link lo ritrova.
  useEffect(() => { if (duello && partita) salvaDuello(duello, partita.mosse); }, [duello, partita]);
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);
  const mosse = partita?.mosse.length ?? 0;
  const passi = useMemo(() => (duello?.sue ? rigioca(duello.seme, duello.sue) : null), [duello]);
  const altro = useMemo(() => (passi ? allaMossa(passi, mosse) : null), [passi, mosse]);
  return {
    duello, passi, ritrovato, partita, altro, avvia, gioca, lascia, chiudi, riprendi, siPuoAnnullare, annulla,
    restano: MOSSE_DUELLO - mosse, pezziMorti: partita ? deadPieces(partita) : [],
  };
}
