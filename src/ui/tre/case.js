/**
 * Dove stanno le case e gli alberi della citta'. Un posto per volta, dal Ponte verso fuori; il numero del
 * posto decide QUANDO nasce la casa, quindi l'ordine non si tocca: chi ha gia' giocato le ha gia' viste.
 */
import { fisso } from './materia.js';

const INTONACO = ['#f2b880', '#e98f6b', '#f7dca4', '#c9d7c0', '#e7a7a0', '#f6efe0', '#a9c6d4'];

/** Prato libero: non il fiume, non la strada del Ponte, non la Torre e l'Arena. */
const libero = (x, z) => Math.abs(x) > 6 && Math.abs(x) < 20 && Math.abs(z) < 21.4
  && !(Math.abs(z - 4) < 3.2 && Math.abs(x) < 12)
  && Math.hypot(x + 12.5, z + 11) > 6.6 && Math.hypot((x - 13) / 9.7, (z + 9.5) / 10.4) > 1;

/** Il terreno della Piazza. */
export const sullaPiazza = (x, z) => x < -5.5 && z > 4 && z < 20.5;

export function costruisciCase(conPiazza) {
  const case_ = [];
  const occupato = (x, z) => case_.some((c) => Math.abs(c.x - x) < 2.4 && Math.abs(c.z - z) < 2.4);
  for (let i = 0; i < 2400 && case_.length < 100; i += 1) {
    const x = Math.round((fisso(i) - 0.5) * 42);
    const z = Math.round((fisso(i + 5000) - 0.5) * 43);
    if (!libero(x, z) || occupato(x, z)) continue;
    case_.push({
      x, z, h: 1.6 + Math.floor(fisso(i + 77) * 3) * 0.9, c: INTONACO[Math.floor(fisso(i + 9) * 7)],
      albero: fisso(i + 31) < 0.32, l: 1.7 + fisso(i + 3) * 0.5,
    });
  }
  case_.sort((a, b) => Math.hypot(a.x, a.z - 4) - Math.hypot(b.x, b.z - 4));
  if (!conPiazza) return case_;
  // La Piazza prende il posto di 13 case e 3 alberi. TRASLOCANO, non spariscono: togliendole, chi aveva
  // 200 livelli passava da 39 case a 29 aggiornando il gioco, e le altre cambiavano posto (PO-102).
  // Si cerca ogni mezzo passo, non ogni passo: a passi interi sul prato non c'e' piu' spazio.
  let i = 0;
  for (const casa of case_.filter((c) => sullaPiazza(c.x, c.z))) {
    for (; i < 20000; i += 1) {
      const x = Math.round((fisso(i + 9000) - 0.5) * 84) / 2;
      const z = Math.round((fisso(i + 40000) - 0.5) * 86) / 2;
      if (libero(x, z) && !sullaPiazza(x, z) && !occupato(x, z)) { casa.x = x; casa.z = z; break; }
    }
  }
  return case_;
}
