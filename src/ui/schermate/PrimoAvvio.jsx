import { Foglio } from './Pagina.jsx';
import { Logo } from '../Logo.jsx';
import { Plinto } from '../Plinto.jsx';
import { Esempio } from '../Esempio.jsx';
import { REGOLE_GUIDA } from '../../config/intro.js';
import { eApple, giaInstallato } from '../Installa.jsx';

/** Coricato, l'esempio e le due frasi stanno affiancati (PO-080, `npm run guida`). */
const GUIDA_CORICATA_AFFIANCATA = true;

/**
 * Su iPhone l'app aperta dall'icona non vede i progressi fatti in Safari: qui, al primo avvio,
 * c'e' la strada per riprenderli (`InstallaApple.jsx`). Spento: `npm run e2e-iphone` e' rosso.
 */
const RIPRENDI_DAL_BROWSER = true;

/**
 * Il primo avvio: una schermata sola, due frasi e la mossa che si vede (PO-072).
 *
 * ERANO SEI PASSI E 390 PAROLE. Nascevano da due cose vere: i primi giocatori credevano che
 * PLINTO fosse solo la partita senza fine, e immaginavano una regola sul colore che non
 * c'era. Ma il test critico della 2.1.3 ha misurato il prezzo: sei pagine da leggere, poi la
 * home, poi la presentazione del livello, e la prima riga chiusa all'ottava mossa. Adesso
 * «Gioca» porta dentro il livello 1, che e' quasi pieno, e la prima mossa la mostra una mano
 * (ManoGuida.jsx). Chi gioca comincia dai livelli, quindi il primo malinteso non nasce piu'.
 *
 * QUELLO CHE NON SI INDOVINA -- la bomba, l'Intreccio, la Catena, la Tinta -- si dice la
 * prima volta che succede (Lezione.jsx), e resta tutto in «Come si gioca».
 *
 * «Vai alla home» e' l'altra strada: per chi vuole la partita libera, la Sfida del giorno o
 * riprendersi un salvataggio. Tutte e due valgono per sempre: una schermata cosi' corta non
 * ha bisogno di «per ora» e «mai piu'».
 */
export function PrimoAvvio({ onGioca, onHome, onRiprendi, animazioni, t }) {
  const nellApp = RIPRENDI_DAL_BROWSER && eApple() && giaInstallato();
  return (
    <div className="pl-screen pl-intro pl-guida">
      <div className="pl-scroll">
        <div className="pl-intro__testata">
          <Plinto espressione="contento" dimensione={72} className="pl-plinto--vivo" />
          <Logo />
        </div>
        <Foglio className="pl-foglio--passo">
          <h2 className="pl-sezione">{t('aiuto.titolo')}</h2>
          <div className={GUIDA_CORICATA_AFFIANCATA ? 'pl-guida__corpo' : undefined}>
            <div className="pl-guida__esempio" aria-hidden="true">
              <Esempio tipo="righe" animazioni={animazioni} />
            </div>
            <ol className="pl-intro__regole">
              {REGOLE_GUIDA.map((chiave, i) => (
                <li key={chiave}>
                  <span className="pl-intro__numero">{i + 1}</span>
                  <span>{t(`guida.${chiave}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </Foglio>
      </div>

      <div className="pl-intro__azioni">
        <div className="pl-guida__navigazione">
          <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onGioca}>
            {t('home.gioca')}
          </button>
        </div>
        <p className="pl-guida__salta">
          <button type="button" className="pl-guida__link pl-guida__link--comodo" onClick={onHome}>
            {t('guida.home')}
          </button>
          {nellApp ? (
            <button type="button" className="pl-guida__link pl-guida__link--comodo pl-guida__riprendi" onClick={onRiprendi}>
              {t('installa.link')}
            </button>
          ) : null}
        </p>
      </div>
    </div>
  );
}
