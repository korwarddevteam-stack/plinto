import { useEffect, useRef, useState } from 'react';
import { tempiDelFilm, haNovita } from '../core/novita.js';
import { suonoEliminazione, suonoGrandeCombo } from '../audio/suoni.js';
import { vibraEliminazione } from './vibrazione.js';

/** Quanto resta la scritta grande dopo l'ultimo passo del film. */
const CODA_DEL_COLPO = 900;

/** Quanto dura quello che la novita' fa vedere dopo una mossa, in millisecondi. Zero se niente. */
export function durataDelFilm(lastMove) {
  return lastMove?.film?.length ? tempiDelFilm(lastMove.film, lastMove.groups.length > 0).fine : 0;
}

/** La scritta di un passo del film, o null se il passo si capisce da solo. */
export function scrittaDelPasso(p, t) {
  const c = (k, v) => t(`novita.colpi.${k}`, v);
  if (p.tipo === 'carro') return c('carro');
  if (p.tipo === 'chiude') return p.crollo ? c(p.volta > 1 ? 'ancora' : 'crollo') : c('chiuso');
  if (p.tipo === 'siedono') return p.siedono.length === 0 ? c('senzaPosto') : p.siedono.length === 1 ? c('sedutiUno') : c('seduti', { n: p.siedono.length });
  if (p.tipo === 'acqua') return c(p.sale ? 'sale' : 'scende');
  if (p.tipo === 'fontana') return c('fontana');
  if (p.tipo === 'tessere') return p.finito ? c('mosaico') : null;
  if (p.tipo === 'vola') return c('vola');
  if (p.tipo === 'posa') return c('posa');
  if (p.tipo === 'vento' || p.tipo === 'sabbia') return c(p.tipo);
  return null;
}

/**
 * Le novita' delle opere, dopo la mossa: il crollo, il carro, il vento si capiscono solo vedendoli
 * un passo alla volta. Qui stanno la scritta grande, i suoni e, per la grafica leggera, la griglia
 * di quel momento. La grafica in 3D disegna i passi da sola (tavolo.js), con gli stessi tempi.
 *
 * Chi muove prima della fine salta il resto: il gioco non aspetta mai il film.
 * @returns {{colpo:{chiave:string,testo:string}|null, vista:object|null}} `vista` e' il passo a
 *   schermo nella grafica leggera (`grid`, `cadute`, `via`, `ospiti`...), null quando vale lo stato vero
 */
export function useFilm({ partita, animazioni, t }) {
  const [colpo, setColpo] = useState(null);
  const [vista, setVista] = useState(null);
  const visto = useRef(partita.lastMove);
  // La partita e i testi si leggono dal riferimento: non devono far ripartire il film a meta'.
  const ora = useRef(null); ora.current = { partita, t };
  const m = partita.lastMove;

  useEffect(() => {
    if (visto.current === m) return undefined;
    // Una mossa annullata riporta quella di prima: il suo film si e' gia' visto.
    const indietro = (m?.moveNumber ?? 0) <= (visto.current?.moveNumber ?? 0);
    visto.current = m;
    setVista(null); setColpo(null);
    const film = m?.film ?? [];
    if (indietro || !film.length) return undefined;
    const { quando, fine } = tempiDelFilm(film, m.groups.length > 0);
    const { novita } = ora.current.partita;
    const attese = [];
    const chi = film.find((p) => p.tipo === 'siedono');
    const base = {
      ospiti: [...novita.ospiti, ...(chi ? [...chi.siedono, ...chi.persi] : [])],
      seduti: chi ? chi.da : novita.seduti,
      carri: novita.carri - (haNovita(novita, 'carro') && film.some((p) => p.tipo === 'carro') ? 1 : 0),
    };
    if (animazioni) setVista({ ...base, tipo: 'prima', grid: film[0].tipo === 'carro' ? film[0].grid : m.dopoEliminazione });
    film.forEach((p, k) => attese.push(setTimeout(() => {
      const testo = scrittaDelPasso(p, ora.current.t);
      if (testo) setColpo({ chiave: `${m.moveNumber}-${k}`, testo });
      if (animazioni) setVista({ ...base, ...(p.tipo === 'siedono' ? { ospiti: novita.ospiti } : {}), ...p, passo: k });
      if (p.tipo === 'chiude') { suonoEliminazione(Math.min(4, p.gruppi.length + p.volta), 3 + p.volta); vibraEliminazione(2); }
      if (p.tipo === 'carro' || p.tipo === 'fontana' || p.finito || (p.tipo === 'siedono' && p.siedono.length)) suonoGrandeCombo(4);
    }, quando[k])));
    attese.push(setTimeout(() => setVista(null), fine));
    attese.push(setTimeout(() => setColpo(null), fine + CODA_DEL_COLPO));
    return () => attese.forEach(clearTimeout);
  }, [m, animazioni]);

  // Annullata la mossa, o cambiata la partita, il film di prima non vale piu'.
  const vale = visto.current === m;
  return { colpo: vale ? colpo : null, vista: vale ? vista : null };
}
