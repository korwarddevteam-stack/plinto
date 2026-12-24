import { descriviObiettivi } from './schermate/Quadri.jsx';

/**
 * La parte alta di un livello negli stili di prova (PO-054): l'obiettivo, Plinto, le mosse.
 * Sono le due cose che si guardano prima di ogni mossa, grandi, e in mezzo chi fa il tifo.
 * Plinto lo disegna il 3D dentro `.pl-testata__plinto`.
 */
export function Testata({ quadro, stato, punteggio, onMenu, t }) {
  return (
    <header className="pl-testata">
      <section className="pl-testata__carta">
        <h2>{t('quadri.quadro').replace('{n}', quadro.numero)}</h2>
        <div>
          <strong className="pl-testata__quote" aria-hidden="true">
            {stato.progressi.map((p) => (
              <span key={p.tipo} className={p.completo ? 'pl-testata__fatta' : ''}>{p.completo ? '✓' : `${p.fatto}/${p.quanti}`}</span>
            ))}
          </strong>
          <span className="pl-testata__frase">{descriviObiettivi(quadro, t)}</span>
        </div>
      </section>
      <button type="button" className="pl-testata__plinto" onClick={onMenu} aria-label={t('hud.menu')}>
        <span className="pl-testata__punti">{punteggio}</span>
      </button>
      <section className={`pl-testata__carta ${stato.mosseRimaste !== null && stato.mosseRimaste <= 3 ? 'pl-testata__carta--poche' : ''}`}>
        <h2>{t('quadri.mosse')}</h2>
        <div><strong className="pl-testata__mosse">{stato.mosseRimaste ?? '∞'}</strong></div>
      </section>
    </header>
  );
}
