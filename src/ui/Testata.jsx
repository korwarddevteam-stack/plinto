import { descriviObiettivi } from './schermate/Quadri.jsx';
import { numero } from '../i18n/formato.js';

/**
 * La parte alta della partita nella grafica in 3D (PO-054): due carte, e in mezzo Plinto.
 *  - nei livelli: l'obiettivo e le mosse, le due cose che si guardano prima di muovere;
 *  - in partita libera e nella Sfida del giorno: il Record e i punti.
 *
 * Plinto lo disegna la tela dentro `.pl-testata__plinto`, che e' anche il pulsante del menu:
 * le tre righe in un angolo lo dicono, perche' una faccia da sola non sembra un pulsante.
 */
export function Testata({ quadro, stato, punteggio, record, onMenu, conPunti = true, t }) {
  const livello = Boolean(quadro && stato);
  const poche = livello && !stato.completato && stato.mosseRimaste !== null && stato.mosseRimaste <= 3;
  return (
    <header className="pl-testata">
      <section className="pl-testata__carta">
        <h2>{quadro?.prova ? t('quadri.prova') : livello ? t('quadri.quadro').replace('{n}', quadro.numero) : t('hud.record')}</h2>
        {livello ? (
          <div>
            <strong className="pl-testata__quote" aria-hidden="true">
              {stato.progressi.map((p) => (
                <span key={p.tipo} className={p.completo ? 'pl-testata__fatta' : ''}>{p.completo ? '✓' : `${p.fatto}/${p.quanti}`}</span>
              ))}
            </strong>
            <span className="pl-testata__frase">{descriviObiettivi(quadro, t)}</span>
          </div>
        ) : <div><strong className="pl-testata__quote">{numero(record)}</strong></div>}
      </section>
      <button type="button" className="pl-testata__plinto" onClick={onMenu} aria-label={t('hud.menu')}>
        <svg className="pl-testata__menu" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="12" />
          <path d="M8.5 10h11M8.5 14h11M8.5 18h11" />
        </svg>
        {livello && conPunti ? <span className="pl-testata__punti">{numero(punteggio)}</span> : null}
      </button>
      <section className={`pl-testata__carta ${poche ? 'pl-testata__carta--poche' : ''}`}>
        <h2>{livello ? t('quadri.mosse') : t('hud.punteggio')}</h2>
        <div><strong className={livello ? 'pl-testata__mosse' : 'pl-testata__quote'}>{livello ? stato.mosseRimaste ?? '∞' : numero(punteggio)}</strong></div>
      </section>
    </header>
  );
}
