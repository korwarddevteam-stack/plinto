/**
 * Il livello lasciato a meta': come si scrive in memoria e quando si puo' ancora riprendere.
 *
 * I trecento livelli sono stati rifatti nella 2.1.0 (PO-058). Una partita cominciata sul livello di
 * prima ha un'altra griglia e altre mosse: ripresa dentro quello nuovo puo' restare ferma a «Mosse 0»
 * senza nessuna schermata di fine. Percio' si riprende solo se il livello e' ancora lo stesso.
 */
import { deserializeGame, serializeGame } from '../core/engine.js';
import { statoQuadro } from '../core/quadro.js';

/**
 * SOLO_IL_LIVELLO_DI_ADESSO (PO-064). La 2.1.0 riconosceva una voce vecchia (senza `firma`) solo dalle
 * novita' diverse: nei 58 livelli nuovi SENZA novita' la partita vecchia passava, e veniva riscritta
 * con la firma nuova. Chi era bloccato ha quindi una voce che sembra buona: la si riconosce da quando
 * e' cominciata, e comunque dal livello gia' finito. Spento, torna il difetto: `tests/livello-a-meta`
 * e N4 di `npm run e2e-novita` rossi.
 */
export const SOLO_IL_LIVELLO_DI_ADESSO = true;

/** Chi scrive questo segno ha gia' scartato le partite vecchie: da li' in poi basta la firma. */
const SEGNO = 2;
/** Quando la 2.1.0, coi livelli rifatti, e' andata online: nessuna partita di prima e' sua. */
export const USCITA_DEI_LIVELLI_RIFATTI = Date.parse('2026-12-24T17:02:00Z');

export const firmaDi = (q) => JSON.stringify([q.obiettivi, q.maxMosse, q.griglia ?? null, q.novita ?? null, q.mazzo ?? 0]);

/** La voce da scrivere in memoria. */
export function voceDelLivello(quadro, partita, presentazione = false) {
  return { numero: quadro.numero, segno: SEGNO, firma: firmaDi(quadro), partita: serializeGame(partita), presentazione };
}

/** La partita dentro la voce, se si puo' ancora giocare su `quadro`; altrimenti null e si ricomincia. */
export function partitaRiprendibile(voce, quadro) {
  if (voce.firma && voce.firma !== firmaDi(quadro)) return null;
  const partita = deserializeGame(voce.partita);
  if (!partita || partita.status !== 'playing') return null;
  if (!SOLO_IL_LIVELLO_DI_ADESSO) {
    return !voce.firma && `${partita.novita?.tipi ?? ''}` !== `${quadro.novita?.tipi ?? ''}` ? null : partita;
  }
  if (!voce.firma) return null;
  if (voce.segno !== SEGNO && partita.startedAt < USCITA_DEI_LIVELLI_RIFATTI) return null;
  return statoQuadro(quadro, partita).finito ? null : partita;
}
