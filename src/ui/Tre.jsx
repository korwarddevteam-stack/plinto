import { useEffect, useRef, useState } from 'react';
import { useStile } from './tre/stili.js';
import { superatiNellOpera } from '../persistence/progressi.js';
import { OPERE } from '../config/quadri.js';

/**
 * Il ponte fra React e il 3D (PO-054). Three.js si scarica solo se serve: chi ha la grafica
 * leggera non lo scarica nemmeno, a parte la copia che il service worker tiene per giocare
 * senza rete.
 */
const carica = () => import('./tre/palcoscenico.js');

/** Che cosa fare quando il 3D si rompe o non sta dietro: lo sa App. */
let avvisaApp = () => {};
export function alGuasto(fn) { avvisaApp = fn; }

/** Quanti livelli superati in ogni opera, per costruire la citta'. */
export function avanzamentoCitta() {
  return Object.fromEntries(OPERE.map((o) => [o.id, superatiNellOpera(o)]));
}

function useTela(quale, stato, onPronta) {
  const host = useRef(null);
  const palco = useRef(null);
  const ultimo = useRef(stato);
  ultimo.current = stato;
  useEffect(() => {
    let vivo = true;
    carica().then(({ apri }) => {
      if (!vivo || !host.current) return;
      palco.current = apri(host.current, quale, { onRotto: (perche) => avvisaApp(perche) });
      palco.current.stato(ultimo.current);
      host.current.dataset.pronta = 'si';
      onPronta?.(palco.current);
      // Le prove devono poter disegnare un fotogramma senza aspettare lo schermo.
      host.current.plAdesso = palco.current.adesso;
    }).catch(() => { if (vivo) avvisaApp('rotto'); });
    return () => { vivo = false; palco.current?.chiudi(); palco.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quale]);
  useEffect(() => { palco.current?.stato(stato); });
  return [host, palco];
}

/**
 * La citta'. Con `onOpera` e' la mappa: si gira col dito, si ingrandisce con due, e toccando
 * un'opera la si sceglie. Senza, e' uno sfondo che si muove piano.
 */
export function Citta({ opera, vinto = false, centro = 0, distanza = 1, animazioni = true, className = '', onOpera = null }) {
  const stile = useStile();
  const [host, palco] = useTela('citta', {
    stile,
    opera, avanzamento: avanzamentoCitta(), sguardo: 'opera', centro, distanza, vinto, animazioni, interattiva: Boolean(onOpera),
  });
  const dita = useRef(new Map());
  const gesto = useRef({ mosso: 0, larghezza: 0 });
  const muovi = (e) => {
    const p = dita.current.get(e.pointerId);
    const v = palco.current?.vista;
    if (!p || !v) return;
    const [dx, dy] = [e.clientX - p[0], e.clientY - p[1]];
    dita.current.set(e.pointerId, [e.clientX, e.clientY]);
    gesto.current.mosso += Math.abs(dx) + Math.abs(dy);
    if (dita.current.size === 1) v.gira(dx, dy);
    else {
      const [a, b] = [...dita.current.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gesto.current.larghezza) v.avvicina(gesto.current.larghezza / d);
      gesto.current.larghezza = d;
    }
    palco.current.sveglia();
  };
  const lascia = (e) => {
    if (!dita.current.delete(e.pointerId)) return;
    gesto.current.larghezza = 0;
    if (e.type !== 'pointerup' || gesto.current.mosso > 8) return;
    const r = host.current.getBoundingClientRect();
    const o = palco.current?.vista.operaSotto(e.clientX - r.left, e.clientY - r.top);
    if (o) onOpera(o);
  };
  const eventi = onOpera ? {
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (dita.current.size === 0) gesto.current.mosso = 0;
      dita.current.set(e.pointerId, [e.clientX, e.clientY]);
    },
    onPointerMove: muovi, onPointerUp: lascia, onPointerCancel: lascia,
    onWheel: (e) => { palco.current?.vista.avvicina(1 + e.deltaY * 0.001); palco.current?.sveglia(); },
  } : {};
  return <div ref={host} className={`pl-citta ${onOpera ? 'pl-citta--viva' : ''} ${className}`} data-opera={opera} aria-hidden="true" {...eventi} />;
}

/** La griglia in rilievo: sta dietro alla schermata di gioco e disegna quello che lei contiene. */
export function Tavolo(props) {
  // I progressi si leggono una volta: durante la partita la citta' dietro non cambia.
  const [avanzamento] = useState(avanzamentoCitta);
  const [host, palco] = useTela('tavolo', { ...props, avanzamento, stile: useStile() });
  // La pagina puo' muoversi senza che cambi niente nella partita: un font che arriva, la
  // barra del browser che si ritira, il pezzo nuovo che entra con la sua animazione.
  useEffect(() => {
    const sveglia = () => palco.current?.sveglia();
    const schermo = host.current?.parentElement;
    const eventi = ['transitionrun', 'transitionend', 'animationstart', 'animationend'];
    eventi.forEach((n) => schermo?.addEventListener(n, sveglia));
    window.addEventListener('resize', sveglia);
    return () => {
      eventi.forEach((n) => schermo?.removeEventListener(n, sveglia));
      window.removeEventListener('resize', sveglia);
    };
  }, [host, palco]);
  return <div ref={host} className="pl-tavolo-tre" aria-hidden="true" />;
}
