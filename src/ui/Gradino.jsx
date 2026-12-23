/**
 * Il disegno del gradino dell'Arena: un blocco di pietra chiara con la pedata in alto e
 * una fuga sotto. In fila per nove diventa una gradinata.
 *
 * Un componente suo per la stessa ragione del masso: lo stesso disegno sta sulla griglia e
 * nella presentazione del livello. Il fondo lo da' la classe `pl-blocco--gradino`.
 */
export function Gradino() {
  return (
    <svg className="pl-gradino__segni" viewBox="0 0 20 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 7 H20" />
      <path d="M10 7 V20" />
    </svg>
  );
}
