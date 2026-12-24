/**
 * Le icone a colori dello stile Cantiere (PO-061): pieni, un contorno blu solo, come i simboli
 * sui blocchi. Prima attrezzi e menu avevano icone a filo, di un altro gioco accanto al 3D.
 * La grafica leggera tiene quelle a filo: sceglie chi disegna (Attrezzi.jsx, IconeMenu.jsx).
 */
const BLU = '#123a86';
const base = { stroke: BLU, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' };

const DISEGNI = {
  carriola: (
    <>
      <path d="M31 23 45 15" stroke="#b9733a" strokeWidth="4.5" /><path d="M31 23 45 15" stroke={BLU} strokeWidth="1.2" />
      <path d="M31 30 36 41" strokeWidth="4" />
      <path d="M5 17 H35 L29 32 H13 Z" fill="#ff7414" /><path d="M9 21 H31" stroke="#ffb27a" strokeWidth="2.6" />
      <path d="M10 16 Q15 8 21 11 Q27 7 31 16 Z" fill="#c9b18a" />
      <circle cx="14" cy="38" r="6" fill="#4a5578" /><circle cx="14" cy="38" r="1.8" fill="#fff6e0" stroke="none" />
    </>
  ),
  gessetto: (
    <>
      <path d="M5 42 Q14 34 20 41 T34 40" fill="none" stroke="#fff" strokeWidth="5" />
      <path d="M5 42 Q14 34 20 41 T34 40" fill="none" strokeWidth="1.4" />
      <path d="M30 6 42 18 24 36 11 38 13 25 Z" fill="#fff" />
      <path d="M30 6 42 18 34 26 22 14 Z" fill="#1c9cf0" /><path d="M27 15 34 22" stroke="#bfe6ff" />
    </>
  ),
  piccone: (
    <>
      <path d="M22 17 32 27 14 45 7 38 Z" fill="#b9733a" transform="translate(-1 -2)" />
      <path d="M8 9 Q27 1 40 14 Q46 22 43 40 Q38 27 30 20 Q21 12 8 9 Z" fill="#a9b6d3" />
      <path d="M17 9 Q31 9 38 21" fill="none" stroke="#eef3ff" strokeWidth="2.6" />
    </>
  ),
  mensola: (
    <>
      <path d="M11 32 V42 L20 32 M37 32 V42 L28 32" fill="#8fa3cf" />
      <rect x="13" y="9" width="17" height="17" rx="4" fill="#22b544" /><path d="M17 13 H25" stroke="#a6f0b6" strokeWidth="2.6" />
      <rect x="4" y="26" width="40" height="7" rx="2.5" fill="#d58b45" />
    </>
  ),
  cassetta: (
    <>
      <path d="M17 15 V10 Q17 7 20 7 H28 Q31 7 31 10 V15" fill="none" strokeWidth="4" />
      <rect x="5" y="15" width="38" height="26" rx="5" fill="#e8202f" /><path d="M5 26 H43" />
      <path d="M10 20 H38" stroke="#ff8a90" strokeWidth="2.6" />
      <rect x="19" y="22" width="10" height="9" rx="2.5" fill="#ffc107" />
    </>
  ),
  aiuto: (
    <>
      <path d="M4 10 Q16 5 24 12 Q32 5 44 10 V38 Q32 34 24 41 Q16 34 4 38 Z" fill="#fff" />
      <path d="M24 12 V41" /><path d="M10 18 H18 M10 25 H18 M30 18 H38 M30 25 H38" stroke="#1c9cf0" strokeWidth="3" />
    </>
  ),
  statistiche: (
    <>
      <rect x="5" y="25" width="10" height="17" rx="2.5" fill="#22b544" /><rect x="19" y="7" width="10" height="35" rx="2.5" fill="#ffc107" />
      <rect x="33" y="17" width="10" height="25" rx="2.5" fill="#e8202f" />
    </>
  ),
  profilo: (
    <>
      <circle cx="24" cy="29" r="15" fill="#ffc21f" /><circle cx="18" cy="30" r="2.3" fill={BLU} stroke="none" /><circle cx="30" cy="30" r="2.3" fill={BLU} stroke="none" />
      <path d="M18 36 Q24 41 30 36" fill="none" />
      <path d="M9 23 Q9 7 24 7 Q39 7 39 23 Z" fill="#ff7414" /><path d="M5 23 H43" strokeWidth="5" /><path d="M6 23 H42" stroke="#ff9a4d" strokeWidth="2" />
    </>
  ),
  impostazioni: (
    <>
      <path d="M20 5 h8 l1.4 5.2 4.8 2.8 5.2-1.6 4 7 -3.8 3.8 v5.6 l3.8 3.8 -4 7 -5.2-1.6 -4.8 2.8 L28 45 h-8 l-1.4-5.2 -4.8-2.8 -5.2 1.6 -4-7 3.8-3.8 v-5.6 l-3.8-3.8 4-7 5.2 1.6 4.8-2.8 Z" fill="#8b35f5" />
      <circle cx="24" cy="25" r="6.5" fill="#fff6e0" />
    </>
  ),
  info: (
    <>
      <circle cx="24" cy="24" r="19" fill="#1c9cf0" /><path d="M24 23 V34" stroke="#fff" strokeWidth="5.5" /><path d="M24 14 V14.2" stroke="#fff" strokeWidth="6" />
    </>
  ),
  cuore: <path d="M24 42 Q5 29 5 17 Q6 7 15 7 Q21 7 24 13 Q27 7 33 7 Q42 7 43 17 Q43 29 24 42 Z" fill="#e8202f" />,
  scarica: (
    <>
      <path d="M6 31 V42 H42 V31" fill="none" strokeWidth="5" /><path d="M18 5 H30 V19 H39 L24 34 9 19 H18 Z" fill="#22b544" />
    </>
  ),
};

/** @param {keyof DISEGNI} nome */
export function IconaCantiere({ nome, misura = 26 }) {
  return (
    <svg className="pl-icona-cantiere" width={misura} height={misura} viewBox="0 0 48 48" aria-hidden="true" fill="none" {...base}>
      {DISEGNI[nome]}
    </svg>
  );
}
