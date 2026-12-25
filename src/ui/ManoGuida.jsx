import { useEffect, useState } from 'react';
import { Pezzo } from './Pezzo.jsx';

/**
 * La mano che fa vedere la prima mossa (PO-072): prende il pezzo dal vassoio e lo porta sulle
 * caselle segnate. Si misura sullo schermo vero, perche' vassoio e griglia cambiano posto con
 * il formato. Non prende i tocchi, e i lettori di schermo hanno la frase sotto la griglia.
 */
export function ManoGuida({ mossa, pezzo, cellRefs }) {
  const [via, setVia] = useState(null);
  useEffect(() => {
    const misura = () => {
      const da = document.querySelectorAll('.pl-tray .pl-tray__posto')[mossa.handIndex]?.getBoundingClientRect();
      const prima = cellRefs.current[mossa.row * 9 + mossa.col]?.getBoundingClientRect();
      const fine = cellRefs.current[(mossa.row + pezzo.shape.height - 1) * 9 + mossa.col + pezzo.shape.width - 1]?.getBoundingClientRect();
      if (!da || !prima || !fine) return;
      setVia({
        x: da.left + da.width / 2, y: da.top + da.height / 2, cella: prima.width,
        dx: (prima.left + fine.right) / 2 - da.left - da.width / 2,
        dy: (prima.top + fine.bottom) / 2 - da.top - da.height / 2,
      });
    };
    misura();
    // La griglia prende la sua misura un attimo dopo, e cambia ruotando il telefono.
    const osservatore = new ResizeObserver(misura);
    osservatore.observe(document.documentElement);
    if (cellRefs.current[0]) osservatore.observe(cellRefs.current[0]);
    return () => osservatore.disconnect();
  }, [mossa, pezzo, cellRefs]);
  if (!via) return null;
  return (
    <div className="pl-mano" aria-hidden="true" style={{ left: via.x, top: via.y, '--dx': `${via.dx}px`, '--dy': `${via.dy}px` }}>
      <Pezzo shape={pezzo.shape} color={pezzo.color} cella={via.cella - 2} />
      <svg className="pl-mano__dito" width="46" height="54" viewBox="0 0 46 54">
        <path d="M17 50c-6-6-11-13-13-18-1-4 3-6 6-3l5 5V8c0-6 8-6 8 0v14c1-4 8-3 8 1v2c2-3 8-2 8 2v2c2-2 6-1 6 3v8c0 5-2 8-4 11Z"
          fill="#fff" stroke="#123a86" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
