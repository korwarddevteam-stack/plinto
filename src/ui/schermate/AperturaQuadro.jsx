import { Foglio } from './Pagina.jsx';
import { Plinto } from '../Plinto.jsx';
import { MiniGriglia, celleDa } from '../MiniGriglia.jsx';
import { Esempio, SCENE } from '../Esempio.jsx';
import { Masso } from '../Masso.jsx';
import { descriviObiettivi } from './Quadri.jsx';

/** L'obiettivo che spiega gia' da solo la sua novita': la regola non si dice due volte. */
const OBIETTIVO_DI = { carro: 'carri', crollo: 'crolli', spettatori: 'spettatori', mosaico: 'tessere', fontane: 'fontane', mattoni: 'mattoni' };

/**
 * Apertura di un Quadro: Plinto spiega l'obiettivo prima che si cominci.
 *
 * Perche' esiste. La striscia sopra la plancia dice COSA fare ("Chiudi una riga") ma
 * non dice mai che cosa SIA una riga, ne' come conviene affrontarla. Chi conosce il
 * genere lo deduce in un secondo; chi non lo conosce si trova un contatore 0/1 e nessun
 * appiglio. La presentazione al primo avvio non copre il buco: e' una schermata sola,
 * si vede una volta e non si puo' piu' rileggere.
 *
 * Cosa dice: la frase dell'obiettivo (la stessa che restera' sopra la plancia), poi UN PASSO per
 * ogni cosa da sapere, cioe' una figura e una frase sola, e quante mosse ci sono. Fino alla 2.1.0
 * c'erano tre riquadri di testo e nessuno li capiva: qui una frase in piu' va guadagnata.
 * I consigli compaiono solo dopo un tentativo andato male, quando servono (`consiglio`).
 *
 * Non blocca niente e non si puo' sbagliare: un pulsante grande, e si gioca.
 */
export function AperturaQuadro({ quadro, onGioca, onElenco, t, animazioni = true, consiglio = false }) {
  const passi = [
    ...quadro.obiettivi.map(({ tipo }) => ({ tipo, testo: t(`quadri.spiegazioni.${tipo}`) })),
    ...(quadro.novita?.tipi ?? []).filter((n) => !quadro.obiettivi.some((o) => o.tipo === OBIETTIVO_DI[n]))
      .map((n) => ({ tipo: SCENE[n] ? n : OBIETTIVO_DI[n] ?? n, testo: t(`novita.regole.${n}`, { ogni: quadro.novita.ogni }) })),
  ];
  const figura = (tipo) => {
    if (SCENE[tipo]) return <Esempio tipo={tipo} animazioni={animazioni} />;
    return celleDa(tipo) ? <MiniGriglia tipo={tipo} /> : null;
  };
  const massi = quadro.griglia?.includes('M');
  return (
    <div className="pl-screen pl-apertura">
      <div className="pl-scroll">
        <Foglio className="pl-foglio--targa">
        <p className="pl-apertura__atto">{t(`atti.${quadro.atto}`)}</p>
        <p className="pl-fine__titolo">{t('quadri.quadro').replace('{n}', quadro.numero)}</p>
        </Foglio>

        <div className="pl-apertura__scena">
          <Plinto espressione="normale" dimensione={84} className="pl-plinto--vivo" />
          <div className="pl-apertura__fumetto">
            <p className="pl-apertura__obiettivo">{descriviObiettivi(quadro, t)}</p>
            {/* Le mosse stanno qui e non in fondo: a 360x640 finivano sotto GIOCA (PO-065). */}
            <p className="pl-apertura__mosse">
              {quadro.maxMosse != null
                ? t('quadri.hai').replace('{n}', quadro.maxMosse)
                : t('quadri.senzaLimite')}
            </p>
          </div>
        </div>

        {/* Dopo un tentativo andato male il consiglio viene PRIMA: il resto si e' gia' letto (PO-065). */}
        {consiglio ? (
          <div className="pl-apertura__consiglio">
            <span className="pl-hud__etichetta">{t('quadri.consiglio')}</span>
            {quadro.obiettivi.map(({ tipo }) => (
              <p className="pl-apertura__consiglio-riga" key={tipo}>{t(`quadri.consigli.${tipo}`)}</p>
            ))}
          </div>
        ) : null}

        {/* Una cosa sola da sapere: figura grande. Di piu': una riga per cosa, figura a sinistra. */}
        <div className={`pl-apertura__passi${passi.length + (massi ? 1 : 0) === 1 ? ' pl-apertura__passi--uno' : ''}`}>
          {passi.map(({ tipo, testo }) => (
            <div className="pl-apertura__passo" key={tipo}>
              {figura(tipo)}
              <p className="pl-apertura__spiega">{testo}</p>
            </div>
          ))}
          {/* I MASSI SI DICONO A OGNI LIVELLO CHE NE HA, non solo al primo: chi salta al livello 140
              dalla mappa deve trovare la regola li' dove la incontra. */}
          {massi ? (
            <div className="pl-apertura__passo pl-apertura__massi">
              <span className="pl-apertura__masso" aria-hidden="true">
                <span className="pl-blocco pl-blocco--masso"><Masso /></span>
              </span>
              <p className="pl-apertura__spiega">{t('quadri.massiRegola')}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="pl-apertura__azioni">
        <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onGioca}>
          {t('home.gioca')}
        </button>
        <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={onElenco}>
          {t('quadri.elenco')}
        </button>
      </div>
    </div>
  );
}
