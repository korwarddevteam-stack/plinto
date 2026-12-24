import { Foglio } from './Pagina.jsx';
import { Plinto } from '../Plinto.jsx';
import { MiniGriglia, celleDa } from '../MiniGriglia.jsx';
import { Masso } from '../Masso.jsx';
import { Gradino } from '../Gradino.jsx';
import { IconaNovita } from '../Novita.jsx';
import { POSTI_PER_GRADINO } from '../../core/novita.js';
import { haGradinata } from '../../core/quadro.js';
import { descriviObiettivi } from './Quadri.jsx';

/** L'obiettivo che spiega gia' da solo la sua novita': la regola non si dice due volte. */
const OBIETTIVO_DI = { carro: 'carri', crollo: 'crolli', spettatori: 'spettatori' };

/**
 * Apertura di un Quadro: Plinto spiega l'obiettivo prima che si cominci.
 *
 * Perche' esiste. La striscia sopra la plancia dice COSA fare ("Chiudi una riga") ma
 * non dice mai che cosa SIA una riga, ne' come conviene affrontarla. Chi conosce il
 * genere lo deduce in un secondo; chi non lo conosce si trova un contatore 0/1 e nessun
 * appiglio. La presentazione al primo avvio non copre il buco: e' una schermata sola,
 * si vede una volta e non si puo' piu' rileggere.
 *
 * Cosa dice, e in quest'ordine: la frase dell'obiettivo (la stessa, identica, che
 * restera' sopra la plancia), che cosa significa, un consiglio su come ottenerlo, e
 * quante mosse ci sono. Il consiglio e' un consiglio vero, non un incoraggiamento:
 * "scegline una e finiscila" e' un'informazione, "ce la puoi fare" non lo e'.
 *
 * Non blocca niente e non si puo' sbagliare: un pulsante grande, e si gioca.
 */
export function AperturaQuadro({ quadro, onGioca, onElenco, t }) {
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
            {/* Un obiettivo per riga: i Quadri con due obiettivi ne hanno due da
                spiegare, e riassumerli insieme li renderebbe piu' vaghi entrambi. */}
            {quadro.obiettivi.map(({ tipo }) => (
              <p className="pl-apertura__spiega" key={tipo}>
                {t(`quadri.spiegazioni.${tipo}`, { posti: POSTI_PER_GRADINO })}
              </p>
            ))}
          </div>
        </div>

        {/* Il disegno prima del consiglio: chi non ha mai visto una riga chiusa non
            puo' capire un consiglio su come chiuderne una. */}
        {quadro.obiettivi.map(({ tipo }) => (celleDa(tipo) ? (
          <div className="pl-apertura__disegno" key={`disegno-${tipo}`}>
            <MiniGriglia tipo={tipo} />
            <p className="pl-apertura__didascalia">{t(`quadri.didascalie.${tipo}`)}</p>
          </div>
        ) : null))}

        {/* UN SOLO "COME FARE", anche quando i consigli sono due.
            Con due obiettivi qui uscivano due riquadri identici, ognuno con la sua
            etichetta: letto di seguito sembrava che il secondo consiglio riaprisse un
            discorso chiuso, invece e' la seconda meta' dello stesso. L'etichetta dice
            che cosa sono, e di cose sono una sola. */}
        <div className="pl-apertura__consiglio">
          <span className="pl-hud__etichetta">{t('quadri.consiglio')}</span>
          {quadro.obiettivi.map(({ tipo }) => (
            <p className="pl-apertura__consiglio-riga" key={tipo}>{t(`quadri.consigli.${tipo}`)}</p>
          ))}
        </div>

        {/* I MASSI SI DICONO A OGNI LIVELLO DELLA TORRE, non solo al primo. Chi riprende
            la Torre dopo un mese, o salta al livello 140 dalla mappa, deve trovare la
            regola li' dove la incontra, non in una pagina letta settimane prima. */}
        {quadro.griglia?.includes('M') ? (
          <div className="pl-apertura__consiglio pl-apertura__massi">
            <span className="pl-apertura__masso" aria-hidden="true">
              <span className="pl-blocco pl-blocco--masso"><Masso /></span>
            </span>
            <p className="pl-apertura__consiglio-riga">{t('quadri.massiRegola')}</p>
          </div>
        ) : null}

        {/* Nell'Arena la regola si dice a ogni livello, come per i massi. */}
        {haGradinata(quadro) ? (
          <div className="pl-apertura__consiglio pl-apertura__massi pl-apertura__gradini">
            <span className="pl-apertura__masso" aria-hidden="true">
              <span className="pl-blocco pl-blocco--gradino"><Gradino /></span>
            </span>
            <p className="pl-apertura__consiglio-riga">{t('quadri.gradiniRegola')}</p>
          </div>
        ) : null}

        {/* Le novita' dell'opera, a ogni livello che ne ha: la regola sta dove la si incontra. */}
        {quadro.novita?.tipi.filter((n) => !quadro.obiettivi.some((o) => o.tipo === OBIETTIVO_DI[n])).map((n) => (
          <div className="pl-apertura__consiglio pl-apertura__massi pl-apertura__novita" key={n}>
            <IconaNovita tipo={n} />
            <p className="pl-apertura__consiglio-riga">
              <strong>{t(`novita.nomi.${n}`)}.</strong>{' '}{t(`novita.regole.${n}`, { ogni: quadro.novita.ogni })}
            </p>
          </div>
        ))}

        <p className="pl-apertura__mosse">
          {quadro.maxMosse != null
            ? t('quadri.hai').replace('{n}', quadro.maxMosse)
            : t('quadri.senzaLimite')}
        </p>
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
