/**
 * L'ultimo duello, per ritrovarlo dov'era (PO-075).
 *
 * Sta in una chiave tutta sua, fuori dal file di salvataggio: livelli, record, gettoni e partite in
 * corso non lo conoscono e lui non conosce loro. Si scrivono solo il numero di partenza e le mosse,
 * mai la griglia: rileggendo si rigioca, quindi un documento guasto si riconosce e si butta.
 */
import { KEYS, read, write, remove } from './storage.js';
import { segnaPosto, dimenticaPosto } from './ripresa.js';
import { daMosse, rigioca } from '../core/duello.js';

/** Interruttore per la prova rosso/verde in `tests/e2e/duello.mjs`. */
export const RIPRENDI_DUELLO = true;

const sonoMosse = (v) => Array.isArray(v) && v.every((m) => Number.isInteger(m) && m >= 0);

/** 'plinto'; 'amico' = da un link, aspetta la risposta; 'vicino' = gli si e' passato il telefono. */
const CHI = ['plinto', 'amico', 'vicino'];

export function salvaDuello({ seme, chi, sue, mandato }, mosse) {
  if (!RIPRENDI_DUELLO) return;
  write(KEYS.DUELLO, { versione: 1, seme, chi, sue: sue ?? null, mosse, ...(typeof mandato === 'boolean' ? { mandato } : {}) });
  segnaPosto('duello');
}

/** @returns {{duello:{seme:number, chi:string|null, sue:number[]|null, mandato?:boolean}, partita:object}|null} */
export function leggiDuello() {
  const v = read(KEYS.DUELLO, null);
  if (!v || !Number.isInteger(v.seme) || !sonoMosse(v.mosse)) return null;
  if (v.sue !== null && (!sonoMosse(v.sue) || !rigioca(v.seme, v.sue))) return null;
  const partita = daMosse(v.seme, v.mosse);
  const chi = CHI.includes(v.chi) ? v.chi : null;
  // I duelli scritti prima della 2.3.2 non dicono se sono partiti: non si indovina.
  const mandato = typeof v.mandato === 'boolean' ? { mandato: v.mandato } : {};
  // Senza `lastMove`: e' una mossa di prima, e non deve scoppiare di nuovo quando si riapre.
  return partita ? { duello: { seme: v.seme, chi, sue: v.sue, ...mandato }, partita: { ...partita, lastMove: null } } : null;
}

/** Un duello che aspetta di essere letto da un amico lontano: si gioca per primi, o si risponde. */
export const perUnLink = (duello) => duello.chi === null || duello.chi === 'amico';

/** @returns {'aMeta'|'daMandare'|'finito'|null} che cosa si perderebbe cominciando un altro duello */
export function statoDelDuello(salvato) {
  if (!salvato) return null;
  if (salvato.partita.status !== 'over') return 'aMeta';
  return perUnLink(salvato.duello) && salvato.duello.mandato === false ? 'daMandare' : 'finito';
}

export function dimenticaDuello() {
  remove(KEYS.DUELLO);
  dimenticaPosto();
}

/** Si esce ma il duello resta li': alla prossima apertura si parte dalla home. */
export const lasciaDuello = dimenticaPosto;
