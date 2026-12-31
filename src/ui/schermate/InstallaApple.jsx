import { useState } from 'react';
import { Pagina, Foglio } from './Pagina.jsx';
import {
  componiSalvataggio, serializza, leggiSalvataggio, applicaSalvataggio, quantiLivelli,
} from '../../persistence/salvataggio.js';
import { read, KEYS } from '../../persistence/storage.js';

/** Un elenco di passi numerati, con lo stesso aspetto della guida al primo avvio. */
function Passi({ testi }) {
  return (
    <ol className="pl-intro__regole pl-installa-passi">
      {testi.map((testo, i) => (
        <li key={testo}>
          <span className="pl-intro__numero">{i + 1}</span>
          <span>{testo}</span>
        </li>
      ))}
    </ol>
  );
}

/** C'e' qualcosa da portare nell'app? A chi non ha ancora giocato non si spiega un problema che non ha. */
function haProgressi() {
  return quantiLivelli(read(KEYS.PROGRESS, null)) > 0 || (read(KEYS.RECORDS, null)?.best ?? 0) > 0;
}

/**
 * Installare PLINTO su iPhone e iPad (prova al simulatore, 31 dicembre 2026).
 *
 * PERCHE' UNA PAGINA. Le istruzioni erano una riga nella home e dicevano «Condividi in basso»:
 * su iOS 26 quel pulsante sta dentro «...». E l'app aperta dall'icona ha un archivio suo:
 * con 24 livelli superati in Safari ripartiva dalla guida, e niente diceva che i progressi
 * c'erano ancora, ne' come portarli.
 *
 * I passi valgono per le versioni vecchie e nuove di iOS: dicono che cosa cercare e che cosa
 * fare se non si vede, invece di un posto solo che cambia da un anno all'altro.
 */
export function SchermoInstallaApple({ onIndietro, t }) {
  const [copiato, setCopiato] = useState(null);     // null, 'si', 'no'
  const [daPortare] = useState(haProgressi);
  async function copia() {
    try {
      await navigator.clipboard.writeText(serializza(componiSalvataggio({ versioneGioco: __APP_VERSION__ })));
      setCopiato('si');
    } catch { setCopiato('no'); }
  }
  return (
    <Pagina titolo={t('installa.azione')} onIndietro={onIndietro} t={t}>
      {daPortare ? (
        <Foglio>
          <h2 className="pl-sezione">{t('installa.portaTitolo')}</h2>
          <p className="pl-testo">{t('installa.porta')}</p>
          <button type="button" className="pl-btn pl-btn--largo" onClick={copia}>{t('installa.copia')}</button>
          <p className="pl-testo pl-installa-esito" role="status">
            {copiato === 'si' ? t('installa.copiato') : copiato === 'no' ? t('installa.nonCopiato') : ''}
          </p>
        </Foglio>
      ) : null}
      <Foglio>
        <h2 className="pl-sezione">{t('installa.comeTitolo')}</h2>
        <Passi testi={[t('installa.passo1'), t('installa.passo2'), t('installa.passo3')]} />
      </Foglio>
    </Pagina>
  );
}

/**
 * L'altra meta': dentro l'app, chi ha gia' giocato nel browser incolla i suoi progressi.
 * Si UNISCE sempre: non toglie mai niente, quindi non serve una domanda.
 */
export function SchermoRiprendi({ onIndietro, onApplicato, t }) {
  const [esito, setEsito] = useState(null);         // null, 'errore' o il numero dei livelli
  const [testo, setTesto] = useState('');
  function usa(contenuto) {
    const letto = leggiSalvataggio(contenuto);
    if (!letto.ok) { setEsito('errore'); return; }
    setEsito(applicaSalvataggio(letto.salvataggio, { sostituisci: false }).livelliDopo);
    onApplicato?.();
  }
  async function incolla() {
    // iOS chiede conferma con un suo «Incolla»: rifiutare, o non averlo, apre il campo a mano.
    try { usa(await navigator.clipboard.readText()); } catch { setEsito('errore'); }
  }
  const fatto = typeof esito === 'number';
  return (
    <Pagina titolo={t('installa.riprendiTitolo')} onIndietro={onIndietro} t={t}>
      <Foglio>
        <h2 className="pl-sezione">{t('installa.portaTitolo')}</h2>
        {fatto ? (
          <>
            <p className="pl-testo" role="status">{t('salvataggio.fatto', { livelli: esito })}</p>
            <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onIndietro}>{t('guida.home')}</button>
          </>
        ) : (
          <>
            <Passi testi={[t('installa.riprendi1'), t('installa.riprendi2')]} />
            <button type="button" className="pl-btn pl-btn--largo" onClick={incolla}>{t('installa.incolla')}</button>
            {esito === 'errore' ? (
              <>
                <p className="pl-testo pl-installa-esito" role="status">{t('installa.nonTrovati')}</p>
                <textarea className="pl-campo" rows={3} value={testo} aria-label={t('salvataggio.incolla')}
                          placeholder={t('salvataggio.incolla')} onChange={(e) => setTesto(e.target.value)} />
                <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" disabled={!testo.trim()}
                        onClick={() => usa(testo)}>{t('salvataggio.leggi')}</button>
              </>
            ) : null}
          </>
        )}
      </Foglio>
    </Pagina>
  );
}
