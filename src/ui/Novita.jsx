/**
 * I disegni delle novita' delle opere (PO-058) nella grafica leggera, nella presentazione dei
 * livelli e nell'aiuto. Lo stesso disegno in tutti e tre i posti, come per il masso e il gradino.
 */
import { useEffect, useRef } from 'react';
import { GRID_SIZE } from '../config/rules.js';
import { gradiniPosati, rowOf, colOf } from '../core/grid.js';
import { haNovita, rampa, POSTI_PER_GRADINO } from '../core/novita.js';

/** Lo spettatore: una testa con la faccia, leggibile anche a 20 pixel. */
export function Spettatore() {
  return (
    <svg className="pl-novita-segno pl-spettatore" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.2" fill="#ffd9b0" stroke="#3a1d0a" strokeWidth="1.3" />
      <path d="M3.2 8.6 A7 7 0 0 1 16.8 8.6 Q10 5.4 3.2 8.6Z" fill="#5b2f14" />
      <circle cx="7.4" cy="10.6" r="1.1" fill="#2a1408" /><circle cx="12.6" cy="10.6" r="1.1" fill="#2a1408" />
      <path d="M7.2 13 Q10 15.4 12.8 13" fill="none" stroke="#2a1408" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
export function Carro() {
  return (
    <svg className="pl-novita-segno" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M2.5 6 H15 L13.8 12.5 H4Z" fill="#c4742c" stroke="#3a1d0a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M14.6 8.4 H18.4" stroke="#3a1d0a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="6.4" cy="14.4" r="2.6" fill="#ffe2ae" stroke="#3a1d0a" strokeWidth="1.3" />
      <circle cx="12" cy="14.4" r="2.6" fill="#ffe2ae" stroke="#3a1d0a" strokeWidth="1.3" />
    </svg>
  );
}
export function Bandiera() {
  return (
    <svg className="pl-novita-segno" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M6 3 V17.5" stroke="#3a1d0a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6.6 3.6 L16 6.8 L6.6 10.4Z" fill="#e0263c" stroke="#3a1d0a" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}
/** La Piazza (PO-092): fontana, mattone e piccione, per la griglia leggera e per gli esempi. */
export function Fontana({ accesa = false }) {
  return (
    <svg className="pl-novita-segno" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.6" fill="#f1e6d2" stroke="#3a1d0a" strokeWidth="1.2" />
      <circle cx="10" cy="10" r="6" fill={accesa ? '#1f9bff' : '#a99f8f'} />
      <circle cx="10" cy="10" r="2.6" fill={accesa ? '#d8f3ff' : '#f1e6d2'} stroke="#3a1d0a" strokeWidth="0.9" />
      {accesa ? <path d="M10 4.6 V5.6 M10 14.4 V15.4 M4.6 10 H5.6 M14.4 10 H15.4 M6.2 6.2 L6.9 6.9 M13.1 13.1 L13.8 13.8 M13.8 6.2 L13.1 6.9 M6.9 13.1 L6.2 13.8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /> : null}
    </svg>
  );
}
export function Mattone({ crepato = false }) {
  return (
    <svg className="pl-novita-segno" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="0.6" y="0.6" width="18.8" height="18.8" rx="2" fill={crepato ? '#5d4a40' : '#efe2cb'} stroke="#3a1d0a" strokeWidth="1.1" />
      {[[2, 2, 7.4], [10.6, 2, 7.4], [2, 7.8, 3.6], [6.8, 7.8, 6.4], [14.4, 7.8, 3.6], [2, 13.6, 7.4], [10.6, 13.6, 7.4]]
        .filter((_, k) => !crepato || ![1, 3, 5].includes(k))
        .map(([x, y, w]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="4.4" rx="0.8" fill="#b4623f" />)}
    </svg>
  );
}
export function Piccione() {
  return (
    <svg className="pl-novita-segno pl-novita-segno--piccione" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M2 14.5 L7 9 Q12 7 13.6 11.6 Q12.6 16.4 7.4 16 Z" fill="#dfe5f2" stroke="#1d2436" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M5.4 13.4 Q8.6 9.6 11.4 12.4 Q9 14.8 5.4 13.4Z" fill="#8e9cbd" />
      <circle cx="14" cy="7.2" r="3.4" fill="#7f91c0" stroke="#1d2436" strokeWidth="1.1" /><path d="M17 6.8 L19.4 7.8 L17 8.6Z" fill="#ff9a2e" />
      <circle cx="14.7" cy="6.5" r="0.9" fill="#fff" />
    </svg>
  );
}
const TRATTI = {
  fiume: 'M2 8 Q5 5 8 8 T14 8 T20 8 M2 13 Q5 10 8 13 T14 13 T20 13',
  vento: 'M2 7 H12 Q16 7 15 4.4 Q13.6 2.8 12.2 4.4 M2 11 H16 Q19 11.4 17.6 14 M2 15 H10',
  sabbia: 'M4 15 H16 M6.5 12 H13.5 M9 9 H11 M6 5 V5.1 M10 4 V4.1 M14 5.4 V5.5',
  crollo: 'M10 2.5 V11 M6.4 7.8 L10 11.4 L13.6 7.8 M3 16.5 H17',
};
/** L'icona di una novita', per la presentazione del livello e per l'aiuto. */
export function IconaNovita({ tipo }) {
  if (tipo === 'carro') return <span className="pl-icona-novita pl-icona-novita--carro"><Carro /></span>;
  if (tipo === 'spettatori') return <span className="pl-icona-novita pl-icona-novita--spettatori"><Spettatore /></span>;
  return (
    <span className={`pl-icona-novita pl-icona-novita--${tipo}`}>
      <svg className="pl-novita-segno" viewBox="0 0 20 20" aria-hidden="true">
        <path d={TRATTI[tipo]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** La riga sopra la griglia: quando arriva l'imprevisto e quanti posti ci sono. */
export function testoCartello(partita, t) {
  const n = partita.novita;
  if (!n) return null;
  const c = (k, v) => t(`novita.cartello.${k}`, v);
  const conta = (k) => (n.fra === 1 ? c(`${k}Uno`) : c(k, { n: n.fra }));
  const parti = [];
  if (haNovita(n, 'spettatori')) {
    const liberi = gradiniPosati(partita.grid) * POSTI_PER_GRADINO - n.seduti;
    // Con la sabbia la riga deve restare una: a 360 px la frase lunga andava a capo.
    parti.push(liberi > 0 || n.tipi.length > 1 ? c('posti', { n: Math.max(0, liberi) }) : c('postiZero'));
  }
  if (haNovita(n, 'fiume')) parti.push(conta('fiume'));
  if (haNovita(n, 'vento')) parti.push(`${n.verso > 0 ? '→' : '←'} ${conta(n.verso > 0 ? 'ventoDestra' : 'ventoSinistra')}`);
  if (haNovita(n, 'sabbia')) parti.push(conta('sabbia'));
  if (haNovita(n, 'piccioni')) parti.push(conta('piccioni'));
  if (!parti.length) parti.push(c(['carro', 'mosaico', 'fontane', 'mattoni'].find((x) => haNovita(n, x)) ?? 'crollo'));
  return parti.join(' · ');
}

/** Dove sta una casella, in percentuale della griglia. */
const posto = (i) => ({ left: `calc(6px + ${colOf(i)} * (100% - 12px) / ${GRID_SIZE})`, top: `calc(6px + ${rowOf(i)} * (100% - 12px) / ${GRID_SIZE})` });

/**
 * Sopra la griglia della grafica leggera: le due caselle della strada, il carro che passa, gli
 * spettatori seduti. In 3D lo disegna la tela.
 */
export function NovitaSullaGriglia({ novita, vista }) {
  const viaggio = useRef(null);
  const via = vista?.tipo === 'carro' ? vista.via : null;
  useEffect(() => {
    const nodo = viaggio.current;
    if (!via || !nodo?.animate) return undefined;
    const lato = nodo.offsetWidth;
    const passi = via.map((i) => `translate(${colOf(i) * lato}px, ${rowOf(i) * lato}px)`);
    const a = nodo.animate(passi.map((transform) => ({ transform })), { duration: 1100, easing: 'linear', fill: 'both' });
    return () => a.cancel();
  }, [via]);

  const carri = vista?.carri ?? novita.carri;
  const strada = haNovita(novita, 'carro') ? rampa({ ...novita, carri }) : null;
  const seduti = vista && vista.tipo !== 'siedono' ? vista.seduti : novita.seduti;
  return (
    <div className="pl-novita-griglia" aria-hidden="true">
      {strada ? (
        <>
          <span className="pl-rampa" style={posto(strada[0] * GRID_SIZE)}>{via ? null : <Carro />}</span>
          <span className="pl-rampa" style={posto(strada[1] * GRID_SIZE + GRID_SIZE - 1)}><Bandiera /></span>
        </>
      ) : null}
      {via ? <span ref={viaggio} className="pl-carro-in-viaggio"><Carro /></span> : null}
      {haNovita(novita, 'spettatori') ? Array.from({ length: seduti }, (_, k) => {
        const riga = GRID_SIZE - 1 - Math.floor(k / POSTI_PER_GRADINO);
        return <span key={k} className="pl-seduto" style={posto(riga * GRID_SIZE + (k % POSTI_PER_GRADINO))}><Spettatore /></span>;
      }) : null}
    </div>
  );
}
