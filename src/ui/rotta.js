import { useEffect, useState } from 'react';
import { giornoValido } from '../core/sfida.js';
import { ANCORA_NON_E_INDIETRO } from './useTastoIndietro.js';

/**
 * L'unico indirizzo che questo gioco riconosce: `#/sfida/AAAA-MM-GG`.
 *
 * PERCHE' NELL'ANCORA (`#`) E NON NEL PERCORSO. Un indirizzo come
 * `/Plinto/sfida/2026-09-06` richiede che il server risponda con la pagina del gioco a
 * QUALUNQUE percorso. GitHub Pages non lo fa: restituisce 404. E il service worker che
 * rende il gioco installabile e utilizzabile senza rete non salverebbe la situazione,
 * perche' anche lui va in rete per primo sul documento. L'ancora invece non arriva
 * nemmeno al server: la pagina e' sempre la stessa, ed e' il gioco a leggerla. Meno
 * elegante da guardare, e l'unica che funziona da una sottocartella, offline e da
 * un'applicazione installata.
 *
 * QUESTO NON E' UN ROUTER, ed e' voluto: il gioco ha una schermata sola e uno stato
 * interno. L'ancora serve a UNA cosa, aprire la sfida di un giorno preciso da un
 * collegamento. Tutto il resto della navigazione resta dove sta.
 */

/** Il collegamento alla sfida di un giorno. */
export function rottaSfida(giorno) {
  return `#/sfida/${giorno}`;
}

/**
 * Il collegamento a un duello: dentro c'e' tutta la partita da battere.
 *
 * La pagina davanti all'ancora serve solo a chi disegna l'anteprima in chat: `duello.html` e
 * `duel.html` sono la stessa pagina del gioco con altri tag (vite.config.js), perche' l'ancora ai
 * server di WhatsApp non arriva e la home direbbe «puzzle a blocchi» invece di «ti sfidano».
 * Chi risponde usa `duello-finito` e `duel-finished`: «ti sfidano» sarebbe falso.
 * @param {'duello'|'duel'|'duello-finito'|'duel-finished'|''} pagina
 */
export const rottaDuello = (codice, pagina = '') => `${pagina}#/duello/${codice}`;

/** Letto il duello, l'indirizzo torna quello del gioco. */
const senzaPaginaDuello = (percorso) => percorso.replace(/\/(duello|duel|duello-finito|duel-finished)(\.html)?$/, '/');

/** Interruttore per la prova rosso/verde in `tests/duello.test.js`. */
export const DUELLO_CON_LA_CODA = true;

/**
 * Che cosa chiede l'indirizzo corrente.
 * @returns {{nome:'sfida', giorno:string}|null} null se non chiede niente di sensato
 */
export function leggiRotta(ancora) {
  const testo = String(ancora ?? '').replace(/^#/, '');
  // Quello che una chat attacca in fondo (un punto, una parentesi, `?fbclid=...`) non e' il codice.
  // Un codice che manca si dice, invece di aprire la home come se niente fosse.
  const d = (DUELLO_CON_LA_CODA ? /^\/duello(?:\/([A-Za-z0-9_-]*).*)?$/s : /^\/duello\/([A-Za-z0-9_-]{1,140})$/).exec(testo);
  if (d) return { nome: 'duello', codice: d[1] ?? '' };
  const m = /^\/sfida\/([0-9-]{1,20})$/.exec(testo);
  if (!m) return null;
  // La data si valida QUI: l'indirizzo lo puo' scrivere chiunque a mano, e una data
  // inventata deve fermarsi sulla soglia invece di arrivare al motore.
  return giornoValido(m[1]) ? { nome: 'sfida', giorno: m[1] } : null;
}

/**
 * Scrive l'indirizzo senza aggiungere una voce alla cronologia del browser.
 *
 * Lo stato della voce resta quello che c'era (G1, collaudo 1.21.10): e' il gradino del
 * tasto Indietro (`useTastoIndietro.js`), e una voce senza gradino si riconosce come un
 * cambio d'ancora fatto dal browser. Riscriverlo con `null` faceva sembrare tale ogni
 * voce su cui il gioco aveva scritto l'ancora.
 */
export function scriviRotta(ancora) {
  try {
    const nuovo = `${senzaPaginaDuello(window.location.pathname)}${window.location.search}${ancora || ''}`;
    window.history.replaceState(ANCORA_NON_E_INDIETRO ? window.history.state : null, '', nuovo);
  } catch {
    // Un browser che non permette di riscrivere l'indirizzo non deve rompere il gioco:
    // la navigazione interna funziona lo stesso, si perde solo il collegamento diretto.
  }
}

/**
 * La rotta corrente, aggiornata quando l'ancora cambia.
 *
 * Serve anche il caso in cui l'ancora cambia mentre il gioco e' gia' aperto: un
 * collegamento a una sfida ricevuto e aperto con la scheda gia' viva non ricarica la
 * pagina, cambia solo l'ancora, e senza `hashchange` non succederebbe niente.
 */
export function usaRotta() {
  const [rotta, setRotta] = useState(() => {
    try {
      return leggiRotta(window.location.hash);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const aggiorna = () => setRotta(leggiRotta(window.location.hash));
    window.addEventListener('hashchange', aggiorna);
    return () => window.removeEventListener('hashchange', aggiorna);
  }, []);

  return rotta;
}
