import { useEffect, useRef, useState } from 'react';
import { coloreDi } from '../core/grid.js';
import { suonoMossaAvanzata } from '../audio/suoni.js';
import { vibraAppoggio } from './vibrazione.js';
import { coloreBlocco } from './useEffettiMossa.js';

/*
 * FINALE_DELLE_MOSSE (PO-070, dal test critico della 2.1.3): vinto un livello, le mosse avanzate
 * (di solito 6, misurate col giocatore artificiale) non diventavano niente. Acceso, nella pausa
 * sulla griglia si contano: a ogni mossa il numero scende di uno, scoppia un po' di griglia e la
 * nota sale. Non danno punti: nei livelli i punti si vedono solo dove servono a vincere, e un
 * premio che non si usa sarebbe un numero in piu'. Spento, `npm run e2e-finale` e' rosso.
 */
export const FINALE_DELLE_MOSSE = true;

/** Prima si vede sparire l'ultima eliminazione, poi comincia il conto. */
export const ATTESA_FINALE = 650;
/** Il volo della scintilla dal numero delle mosse alla griglia, nel 3D (tavolo.js). */
export const VOLO_FINALE = 350;

/** Ogni quanto parte una mossa: tante mosse vanno piu' in fretta, il conto intero sta in 1,7 s. */
export const passoDelFinale = (quante) => Math.max(45, Math.min(190, Math.round(1700 / Math.max(1, quante))));

/** Quanto il finale allunga la pausa sulla griglia. */
export const durataDelFinale = (quante) => (FINALE_DELLE_MOSSE && quante > 0 ? quante * passoDelFinale(quante) + VOLO_FINALE : 0);

/** I blocchi che scoppiano, in un ordine sparso ma sempre uguale. Acqua, massi e gradini restano. */
export function ordineDelFinale(grid) {
  return grid.map((v, i) => i).filter((i) => coloreDi(grid[i]) > 0)
    .sort((a, b) => ((a * 37) % 81) - ((b * 37) % 81));
}

/**
 * @param {number} quante mosse avanzate da contare; zero, nessun finale
 * @param {number} attesa millisecondi da lasciare al film dell'ultima mossa
 * @returns {{contate:number, grid:number[], tolte:number[]}|null}
 */
export function useFinale({ quante, attesa, grid, animazioni, campo, cellRefs, plancia }) {
  const [contate, setContate] = useState(0);
  const attivo = FINALE_DELLE_MOSSE && quante > 0;
  const ordine = useRef([]);

  useEffect(() => {
    setContate(0);
    if (!attivo) return undefined;
    ordine.current = ordineDelFinale(grid);
    const attese = [];
    if (!animazioni) {
      // Schermo calmo: il conto arriva gia' fatto, con un suono solo.
      attese.push(setTimeout(() => { setContate(quante); suonoMossaAvanzata(quante - 1); }, attesa));
    } else {
      const passo = passoDelFinale(quante);
      for (let k = 0; k < quante; k += 1) {
        attese.push(setTimeout(() => { setContate(k + 1); suonoMossaAvanzata(k); vibraAppoggio(); }, attesa + k * passo));
      }
    }
    return () => attese.forEach(clearTimeout);
    // La griglia a partita vinta non cambia piu': si legge una volta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attivo, quante, attesa, animazioni]);

  const fino = (k) => ordine.current.slice(0, Math.ceil((k / quante) * ordine.current.length));

  // Le schegge della grafica leggera; nel 3D le fa tavolo.js.
  useEffect(() => {
    if (!attivo || !animazioni || contate === 0 || !campo?.current || !plancia.current) return;
    const base = plancia.current.getBoundingClientRect();
    const prima = fino(contate - 1).length;
    campo.current.esplodi(fino(contate).slice(prima).map((i) => {
      const r = cellRefs.current[i].getBoundingClientRect();
      return { x: r.left - base.left, y: r.top - base.top, lato: r.width, colore: coloreBlocco(coloreDi(grid[i])) };
    }), 2, 1.3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contate]);

  if (!attivo || contate === 0) return null;
  if (!animazioni) return { contate, grid, tolte: [] };
  const tolte = fino(contate);
  const via = new Set(tolte);
  return { contate, tolte, grid: grid.map((v, i) => (via.has(i) ? 0 : v)) };
}
