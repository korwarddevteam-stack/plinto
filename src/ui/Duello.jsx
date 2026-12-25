import { useEffect, useMemo, useState } from 'react';
import { coloreDi } from '../core/grid.js';
import { rigioca, codifica, allaMossa, MOSSE_DUELLO } from '../core/duello.js';
import { numero } from '../i18n/formato.js';
import { suonoVittoria, suonoSconfitta, suonoMossaAvanzata, suonoBottone, sbloccaAudio } from '../audio/suoni.js';
import { vibraCelebrazione } from '../feel/vibrazione.js';
import { Pagina, Foglio } from './schermate/Pagina.jsx';
import { Plinto } from './Plinto.jsx';
import { CondividiTesto } from './Condividi.jsx';
import { rottaDuello } from './rotta.js';
import { SITO } from '../config/progetto.js';

/** Una partita vista da lontano: ottantuno caselle colorate, senza numeri. */
export function GrigliaPiccola({ grid, className = '' }) {
  return (
    <svg className={`pl-piccola ${className}`} viewBox="0 0 90 90" aria-hidden="true">
      <rect width="90" height="90" rx="5" className="pl-piccola__fondo" />
      <path d="M30 2v86M60 2v86M2 30h86M2 60h86" className="pl-piccola__linee" />
      {Array.from(grid, (v, i) => (v ? (
        <rect key={i} x={(i % 9) * 10 + 1} y={Math.floor(i / 9) * 10 + 1} width="8" height="8" rx="2"
              fill={`var(--pl-block-${((coloreDi(v) - 1) % 6) + 1})`} />
      ) : null))}
    </svg>
  );
}

const nomeDi = (chi, t) => (chi === 'plinto' ? t('duello.plinto') : t('duello.amico'));

/** Sopra la griglia: la partita dell'altro alla stessa mossa, e chi e' avanti. */
export function BarraDuello({ duello, altro, punti, restano, t }) {
  const nota = restano === 1 ? t('duello.restaUna') : t('duello.restano', { n: restano });
  if (!altro) return <div className="pl-modalita pl-modalita--sfida"><span className="pl-modalita__titolo">{t('duello.perAmico')}</span><span className="pl-modalita__nota">{nota}</span></div>;
  const scarto = punti - altro.punti;
  return (
    <div className="pl-duello-barra">
      <GrigliaPiccola grid={altro.grid} />
      <div>
        <strong>{nomeDi(duello.chi, t)}: {numero(altro.punti)}</strong>
        <span>{nota}</span>
      </div>
      <b key={scarto} className={`pl-duello-scarto${scarto > 0 ? ' pl-duello-scarto--su' : scarto < 0 ? ' pl-duello-scarto--giu' : ''}`}>
        {scarto === 0 ? t('duello.pari') : `${scarto > 0 ? '+' : '−'}${numero(Math.abs(scarto))}`}
      </b>
    </div>
  );
}

export function SchermoDuello({ invito, rotto, nuovo, sospeso, onRiprendi, onPlinto, onAmico, onAccetta, onIndietro, t }) {
  return (
    <Pagina titolo={t('duello.titolo')} onIndietro={onIndietro} t={t}>
      <Foglio className="pl-duello-foglio">
        <div className="pl-duello-plinto"><Plinto espressione="contento" dimensione={92} className="pl-plinto--vivo" /></div>
        {invito ? (
          <>
            <p className="pl-duello-grande">{t('duello.tiSfida')}</p>
            <p>{t('duello.daBattere', { punti: numero(invito.punti), n: invito.mosse.length })}</p>
            <GrigliaPiccola grid={invito.passi.at(-1).grid} className="pl-piccola--media" />
            {nuovo ? <p className="pl-duello-regole"><strong>{t('aiuto.titolo')}</strong> {t('guida.trascina')} {t('guida.riempi')}</p> : null}
          </>
        ) : (
          <>
            {rotto ? <p role="alert"><strong>{t('duello.rotto')}</strong></p> : null}
            <p className="pl-duello-grande">{t('duello.regola', { n: MOSSE_DUELLO })}</p>
            <p>{t('duello.spiega')}</p>
          </>
        )}
      </Foglio>
      {sospeso && !invito ? <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onRiprendi}>{sospeso === 'finito' ? t('duello.rivediUltimo') : t('duello.riprendi')}</button> : null}
      {sospeso === 'aMeta' ? <p className="pl-nota pl-duello-nota">{t('duello.siPerde')}</p> : null}
      {invito ? (
        <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onAccetta}>{t('duello.accetta')}</button>
      ) : (
        <button type="button" className={`pl-btn pl-btn--largo ${sospeso ? 'pl-duello-secondo' : 'pl-btn--primario'}`} onClick={onPlinto}>{t('duello.controPlinto')}</button>
      )}
      <button type="button" className="pl-btn pl-btn--largo pl-duello-secondo" onClick={invito ? onPlinto : onAmico}>{invito ? t('duello.controPlinto') : t('duello.controAmico')}</button>
      {invito ? null : <p className="pl-nota pl-duello-nota">{t('duello.comeAmico')}</p>}
    </Pagina>
  );
}

/** Quanto dura ogni mossa nel film delle due partite. */
const PASSO_FILM = 170;

/** Il risultato: le due partite scorrono insieme dall'inizio, poi si dice chi ha vinto. */
export function FineDuello({ duello, passi: sue, partita, ritrovato = false, animazioni, onRivincita, onPassa, onNuovo, onHome, t }) {
  const mie = useMemo(() => rigioca(duello.seme, partita.mosse), [duello.seme, partita.mosse]);
  const ultima = Math.max(mie.length, sue?.length ?? 0) - 1;
  const [passo, setPasso] = useState(animazioni && !ritrovato ? 0 : ultima);
  // Un risultato ritrovato si mostra fermo: chi riapre l'app non ha ancora toccato niente, e il
  // browser rifiuta suoni e vibrazione. Il film resta sul suo pulsante.
  const [giro, setGiro] = useState(ritrovato ? 1 : 0);
  const scarto = sue ? partita.score - sue.at(-1).punti : 0;
  const finito = passo >= ultima;
  useEffect(() => {
    if (!animazioni || (ritrovato && giro === 1)) return undefined;
    setPasso(0);
    const orologio = window.setInterval(() => setPasso((p) => { if (p >= ultima) { window.clearInterval(orologio); return p; } return p + 1; }), PASSO_FILM);
    return () => window.clearInterval(orologio);
  }, [ultima, giro, animazioni, ritrovato]);
  useEffect(() => { if (passo > 0 && !finito && passo % 3 === 0) suonoMossaAvanzata(Math.floor(passo / 3)); }, [passo, finito]);
  useEffect(() => {
    if (!finito || giro > 0) return;
    if (sue && scarto < 0) suonoSconfitta(); else { suonoVittoria(); vibraCelebrazione(); }
  }, [finito, giro, sue, scarto]);
  const massimo = Math.max(1, partita.score, sue?.at(-1).punti ?? 0);
  const lato = (nome, passi, vince) => {
    const ora = allaMossa(passi, passo);
    return (
      <div className={`pl-duello-lato${finito && vince ? ' pl-duello-lato--vince' : ''}`}>
        <span className="pl-duello-lato__nome">{nome}</span>
        <GrigliaPiccola grid={ora.grid} />
        <strong>{numero(ora.punti)}</strong>
        <div className="pl-duello-lato__barra"><i style={{ width: `${(ora.punti / massimo) * 100}%` }} /></div>
      </div>
    );
  };
  const testo = `${t('duello.messaggio', { punti: numero(partita.score), n: partita.mosse.length })}\n${SITO}${rottaDuello(codifica(duello.seme, partita.mosse), t('duello.pagina'))}`;
  const verdetto = !sue ? t('duello.fatto') : scarto > 0 ? t('duello.vinto', { n: numero(scarto) }) : scarto < 0 ? t('duello.perso', { n: numero(-scarto) }) : t('duello.pareggio');
  return (
    <div className="pl-screen pl-fine pl-fine-duello">
      <div className="pl-scroll">
        <p className="pl-fine__titolo">{t('duello.titolo')}</p>
        {finito ? <p className={`pl-quadro-esito${scarto >= 0 ? ' pl-quadro-esito--vinto' : ''}`} role="status">{verdetto}</p>
          : <p className="pl-quadro-esito pl-duello-film">{t('duello.film')}</p>}
        <div className="pl-duello-lati">
          {lato(t('duello.tu'), mie, scarto >= 0)}
          {sue ? lato(nomeDi(duello.chi, t), sue, scarto < 0) : null}
        </div>
        {finito && animazioni ? <button type="button" className="pl-duello-rivedi" onClick={() => setGiro((g) => g + 1)}>{t('duello.rivedi')}</button> : <span className="pl-duello-rivedi" aria-hidden="true">&nbsp;</span>}
        <CondividiTesto testo={testo} etichetta={t('duello.manda')} t={t} />
        <button type="button" className="pl-btn pl-btn--largo pl-duello-secondo" onClick={() => { sbloccaAudio(); suonoBottone(); onPassa(partita.mosse); }}>{t('duello.passa')}</button>
      </div>
      <div className="pl-fine__azioni">
        <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={sue ? onRivincita : onNuovo}>{sue ? t('duello.rivincita') : t('duello.controPlinto')}</button>
        <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={onHome}>{t('fine.home')}</button>
      </div>
    </div>
  );
}
