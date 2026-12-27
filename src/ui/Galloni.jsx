/**
 * I galloni di PLINTO Expert (PO-093): tre galloni d'oro, come quelli sulla manica di un
 * capocantiere. Li ha chi ha superato tutti i livelli del Ponte. Un disegno solo per la home, il
 * profilo, la mappa, la festa e l'aiuto; il testo accanto dice sempre il titolo, quindi per i
 * lettori di schermo il disegno tace.
 */
export function Galloni() {
  return (
    <svg className="pl-galloni" viewBox="0 0 24 24" aria-hidden="true">
      {[2, 8, 14].map((y) => (
        <path key={y} d={`M3 ${y + 5.2} L12 ${y} L21 ${y + 5.2} V${y + 8} L12 ${y + 2.9} L3 ${y + 8}Z`}
              fill="#ffc93a" stroke="#6b3f00" strokeWidth="1" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
