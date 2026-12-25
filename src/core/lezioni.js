/**
 * Che cosa spiegare adesso, e quale mossa far vedere al primo livello (PO-072). Puro: chi
 * disegna e chi ricorda che cosa e' gia' stato detto stanno in ui/ e nelle impostazioni.
 */
import { LEZIONI } from '../config/intro.js';
import { TINTA_SOGLIA } from '../config/rules.js';
import { allPlacements, findCompletedGroups, placeShape } from './grid.js';

const SUCCEDE = {
  bomba: ({ hand }) => hand.some((p) => p?.bombe?.length > 0),
  intreccio: ({ lastMove }, conPunti) => conPunti && (lastMove?.groups.length ?? 0) >= 2,
  tinta: ({ lastMove }, conPunti) => conPunti && (lastMove?.breakdown?.tintaMassima ?? 0) >= TINTA_SOGLIA,
  // Al secondo gradino, non al primo: e' quando si vede che la barra sale.
  catena: ({ lastMove }, conPunti) => conPunti && lastMove?.groups.length > 0 && lastMove.chainAfter >= 2,
};

/** La prima cosa nuova che sta succedendo e che il giocatore non ha ancora visto, o null. */
export function lezioneDaDare(partita, conPunti, viste) {
  return LEZIONI.find((nome) => !viste.includes(nome) && SUCCEDE[nome](partita, conPunti)) ?? null;
}

const GRUPPO_DELL_OBIETTIVO = { righe: 'row', colonne: 'col', quadranti: 'quadrant' };

/**
 * La mossa da mostrare a chi non ha mai giocato: quella che chiude SUBITO piu' gruppi fra
 * quelli che il livello chiede, e nessun altro. Non e' `suggerisciMossa`, che pensa a vincere
 * il livello e puo' preparare senza chiudere niente: qui serve far vedere una riga che
 * sparisce, e se il livello chiede righe un quadrante che sparisce confonde. Null se nessun
 * pezzo ci riesce.
 */
export function mossaCheChiude({ grid, hand }, quadro) {
  const tipo = GRUPPO_DELL_OBIETTIVO[quadro.obiettivi[0].tipo];
  let meglio = null;
  hand.forEach((pezzo, handIndex) => {
    if (!pezzo) return;
    for (const [row, col] of allPlacements(grid, pezzo.shape)) {
      const gruppi = findCompletedGroups(placeShape(grid, pezzo.shape, row, col, pezzo.color).grid);
      if (tipo && gruppi.some((g) => g.type !== tipo)) continue;
      if (gruppi.length > (meglio?.gruppi ?? 0)) meglio = { handIndex, row, col, gruppi: gruppi.length };
    }
  });
  return meglio;
}
