import { useEffect, useRef, useState } from 'react';
import { useGrafica3D } from './tre/supporto.js';
import { Pezzo } from './Pezzo.jsx';
import { ospiteDelPezzo } from '../core/novita.js';

/** Larghezza massima di una forma del catalogo, in celle. Serve a dimensionare il tray. */
const CELLE_MAX = 5;

/**
 * I tre pezzi disponibili.
 *
 * La dimensione delle celle nel tray si adatta alla larghezza reale dello slot:
 * su un telefono stretto i pezzi restano interi invece di essere tagliati, e su
 * uno schermo largo non diventano francobolli.
 */
export function Tray({ mano, pezziMorti, selezionato, presoIndex, onPointerDownPezzo, onTapPezzo, conSpettatori = false, t }) {
  const primoSlot = useRef(null);
  const [cella, setCella] = useState(18);
  // Nel 3D (PO-054) ogni pezzo riempie il suo posto, invece di tenere la misura
  // del piu' lungo possibile. Il PO li vedeva piccoli.
  const riempi = useGrafica3D();
  const [posto, setPosto] = useState([100, 96]);

  useEffect(() => {
    const calcola = () => {
      const larghezza = primoSlot.current?.clientWidth ?? 100;
      const altezza = primoSlot.current?.clientHeight ?? 96;
      setPosto([larghezza, altezza]);
      const perLarghezza = (larghezza - 16 - (CELLE_MAX - 1) * 2) / CELLE_MAX;
      const perAltezza = (altezza - 16 - (CELLE_MAX - 1) * 2) / CELLE_MAX;
      setCella(Math.max(11, Math.min(28, Math.floor(Math.min(perLarghezza, perAltezza)))));
    };
    calcola();
    window.addEventListener('resize', calcola);
    window.addEventListener('orientationchange', calcola);
    return () => {
      window.removeEventListener('resize', calcola);
      window.removeEventListener('orientationchange', calcola);
    };
  }, []);

  return (
    <div className="pl-tray">
      {mano.map((pezzo, i) => {
        const lato = riempi && pezzo
          ? Math.floor(Math.min(27, (posto[0] - 16) / pezzo.shape.width - 2, (posto[1] - 14) / pezzo.shape.height - 2))
          : cella;
        const morto = pezziMorti.includes(i);
        const ospite = conSpettatori && pezzo ? ospiteDelPezzo(pezzo) : -1;
        const classi = ['pl-tray__posto'];
        if (!pezzo) classi.push('pl-tray__posto--vuoto');
        if (selezionato === i) classi.push('pl-tray__posto--selezionato');
        if (morto) classi.push('pl-tray__posto--morto');
        return (
          <div
            key={pezzo?.uid ?? `vuoto-${i}`}
            className={classi.join(' ')}
            ref={i === 0 ? primoSlot : null}
          >
            {pezzo ? (
              <button
                type="button"
                className="pl-pezzo-presa"
                onPointerDown={(e) => onPointerDownPezzo(e, i, lato)}
                onClick={(e) => onTapPezzo(i, e)}
                aria-label={
                  `${t('varie.pezzo').replace('{n}', i + 1).replace('{celle}', pezzo.shape.size)}`
                  + (ospite >= 0 ? `, ${t('a11y.pezzoSpettatore')}` : '')
                  + (morto ? `, ${t('varie.pezzoMorto')}` : '')
                }
                aria-pressed={selezionato === i}
              >
                <Pezzo
                  shape={pezzo.shape}
                  color={pezzo.color}
                  bombe={pezzo.bombe}
                  ospite={ospite}
                  cella={lato}
                  className={presoIndex === i ? 'pl-pezzo--preso' : ''}
                />
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
