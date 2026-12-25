import { useEffect, useRef, useState } from 'react';
import { lezioneDaDare } from '../core/lezioni.js';
import { TINTA_SOGLIA } from '../config/rules.js';
import { Plinto } from './Plinto.jsx';

/** Quanto resta: due frasi brevi si leggono in quattro o cinque secondi. */
export const DURATA_LEZIONE = 6500;

/**
 * Prima della prima mossa non si spiega niente (PO-079): si sta leggendo l'obiettivo, e la scheda gli
 * andava sopra appena aperto il livello 1. Interruttore per la prova rosso/verde in `npm run guida`.
 */
const LEZIONE_DOPO_LA_PRIMA_MOSSA = true;

/**
 * Quale lezione e' a schermo (PO-072). `viste` null vuol dire «non spiegare niente»: e' chi
 * giocava gia' prima, e ha letto la guida lunga. Una per mossa: due di fila sulla stessa
 * mossa sarebbero di nuovo la pagina di regole che si voleva togliere.
 */
export function useLezione({ partita, conPunti, viste, onVista, ferma }) {
  const [aSchermo, setASchermo] = useState(null);
  const ultima = useRef(null);
  useEffect(() => {
    if (!viste || aSchermo || ferma || ultima.current === partita.stats.moves) return;
    if (LEZIONE_DOPO_LA_PRIMA_MOSSA && partita.stats.moves === 0) return;
    const nome = lezioneDaDare(partita, conPunti, viste);
    if (!nome) return;
    ultima.current = partita.stats.moves;
    setASchermo(nome);
    onVista(nome);
  }, [partita, conPunti, viste, onVista, ferma, aSchermo]);
  useEffect(() => {
    if (!aSchermo) return undefined;
    const timer = window.setTimeout(() => setASchermo(null), DURATA_LEZIONE);
    return () => window.clearTimeout(timer);
  }, [aSchermo]);
  return aSchermo;
}

/**
 * La scheda. Sta sopra la testata e NON prende i tocchi: si puo' continuare a giocare mentre
 * la si legge, e chi non la vuole leggere non deve chiudere niente.
 */
export function Lezione({ nome, animazioni, t }) {
  return (
    <div className={`pl-lezione${animazioni ? '' : ' pl-lezione--ferma'}`} role="status" data-lezione={nome}>
      <Plinto espressione="contento" dimensione={46} />
      <p>
        <strong>{t(`lezione.${nome}Titolo`)}</strong>
        {t(`lezione.${nome}`, { soglia: TINTA_SOGLIA })}
      </p>
    </div>
  );
}
