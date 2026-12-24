import { memo, useId } from 'react';

/**
 * LE SCENE DELLE OPERE: il ponte, la torre e l'arena, disegnati e costruiti livello per
 * livello (richiesta del proprietario, 24 dicembre 2026: «spingi tanto sulla grafica!»).
 *
 * Prima le tre opere erano solo tre nomi: stesso fondo scuro, stessa mappa, stessi colori.
 * Il gioco dice da sempre che si sta costruendo qualcosa, e non lo mostrava mai. Qui
 * ogni opera ha il suo posto e la sua ora (il ponte di notte sul fiume, la torre al
 * crepuscolo sulla citta', l'arena al tramonto) e CRESCE: dieci parti, una ogni dieci
 * livelli, e dentro la parte in corso un pezzetto a ogni livello superato. Quello che
 * manca e' tratteggiato in ottone, come la casella vuota del marchio.
 *
 * DUE USI, UN DISEGNO:
 *  - `eroe`: in primo piano (home, mappa, festa finale). Niente testo ci sta sopra.
 *  - `fondale`: dietro a tutte le schermate, scurito. Sopra ci passano i testi, quindi la
 *    sua luminosita' ha un tetto, misurato dai pixel da `npm run e2e-scene`.
 *
 * Tutto SVG dentro il codice: nessun file, nessuna richiesta di rete. Le posizioni sono
 * fisse e non tirate a caso: la stessa scena e' uguale a ogni apertura.
 *
 * SCENE_DELLE_OPERE spento: torna il fondo di prima ovunque, e `npm run e2e-scene` e' rosso.
 */
export const SCENE_DELLE_OPERE = true;

/** Parti di ogni opera: una ogni dieci livelli. */
export const PARTI = 10;

/** Terra (o pelo dell'acqua) nel disegno, che e' 1200x400 con l'opera al centro. */
const TERRA = 330;

/** Quante parti sono finite, e quanta parte della prossima (0-1). */
export function costruito(superati, totale = 100) {
  const parti = Math.max(0, Math.min(PARTI, (superati / totale) * PARTI));
  const finite = Math.floor(parti + 1e-9);
  return { finite, parziale: finite >= PARTI ? 0 : Math.max(0, parti - finite) };
}

const STELLE = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 263 + 41) % 1200,
  y: (i * 89 + 17) % 190,
  r: 0.9 + ((i * 7) % 5) * 0.28,
  viva: i % 5 === 0,
}));

function Stelle({ fino = 190 }) {
  return STELLE.filter((s) => s.y < fino).map((s) => (
    <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} className={s.viva ? 'pl-scena__viva' : undefined}
            fill="#fff" opacity={s.viva ? 0.9 : 0.5} style={s.viva ? { animationDelay: `${(s.x % 7) * 300}ms` } : undefined} />
  ));
}

/**
 * Una parte dell'opera nei suoi tre stati: finita, in corso (si vede dal basso fin dove e'
 * arrivata, col resto tratteggiato) o ancora da fare (solo il progetto).
 */
function Parte({ i, stato, id, riquadro, sagoma, children }) {
  const fatta = i < stato.finite;
  const inCorso = i === stato.finite && stato.parziale > 0;
  const [x, y, w, h] = riquadro;
  const alto = h * stato.parziale;
  return (
    <g data-parte={i + 1} data-stato={fatta ? 'fatta' : (inCorso ? 'in-corso' : 'progetto')}>
      {fatta || stato.fondale ? null : <path d={sagoma} className="pl-scena__progetto" />}
      {inCorso ? (
        <clipPath id={`${id}-parte`}><rect x={x} y={y + h - alto} width={w} height={alto + 1} /></clipPath>
      ) : null}
      {fatta ? children : null}
      {inCorso ? <g clipPath={`url(#${id}-parte)`}>{children}</g> : null}
    </g>
  );
}

/** Plinto muratore, seduto sulla parte che si sta costruendo. `y` e' dove appoggia. */
function PlintoMuratore({ x, y, stato }) {
  if (stato.fondale) return null;
  return (
    <g transform={`translate(${x} ${y})`} data-muratore="">
      <rect x="-10" y="-4" width="7" height="5" rx="2" fill="#c9922a" />
      <rect x="3" y="-4" width="7" height="5" rx="2" fill="#c9922a" />
      <rect x="-15" y="-31" width="30" height="29" rx="7" fill="#f2c14e" />
      <rect x="-15" y="-31" width="30" height="7" rx="5" fill="#fff" opacity="0.35" />
      <ellipse cx="-5.5" cy="-18" rx="2.4" ry="2.9" fill="#12151d" />
      <ellipse cx="5.5" cy="-18" rx="2.4" ry="2.9" fill="#12151d" />
      <path d="M-4.5 -10.5 Q0 -7 4.5 -10.5" fill="none" stroke="#12151d" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

/* ------------------------------------------------------------- il ponte --- */

const PONTE = { x0: 250, passo: 70, alto: 150 };

function Ponte({ id, stato }) {
  const { x0, passo, alto } = PONTE;
  const impalcato = TERRA - alto;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1230" /><stop offset="0.55" stopColor="#17406b" />
          <stop offset="1" stopColor="#3f93a3" />
        </linearGradient>
        <linearGradient id={`${id}-pietra`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0dcb4" /><stop offset="1" stopColor="#a98b62" />
        </linearGradient>
        <linearGradient id={`${id}-acqua`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f7f94" /><stop offset="1" stopColor="#0c2140" />
        </linearGradient>
        <radialGradient id={`${id}-alone`}>
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" /><stop offset="0.25" stopColor="#ffc95c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc95c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="400" fill={`url(#${id}-cielo)`} />
      <Stelle />
      {stato.fondale ? null : (
        <>
          <circle cx="770" cy="72" r="64" fill="#dff3ff" opacity="0.1" />
          <circle cx="770" cy="72" r="34" fill="#eef8ff" />
          <circle cx="760" cy="64" r="6" fill="#c9dfec" /><circle cx="782" cy="82" r="8" fill="#c9dfec" />
        </>
      )}
      <path d="M0 250 L90 180 L170 230 L290 140 L400 226 L510 170 L620 236 L740 150 L850 222 L960 166 L1080 232 L1200 176 V340 H0Z" fill="#1d4c70" />
      <path d="M0 290 L120 226 L240 276 L360 214 L470 282 L640 240 L780 288 L900 224 L1040 280 L1200 230 V340 H0Z" fill="#143a59" />
      <rect y={TERRA} width="1200" height="70" fill={`url(#${id}-acqua)`} />
      {/* Il riflesso della luna. */}
      {[0, 1, 2, 3, 4].map((k) => (
        <rect key={k} className="pl-scena__viva" style={{ animationDelay: `${k * 400}ms` }}
              x={770 - 46 + k * 7} y={TERRA + 8 + k * 11} width={92 - k * 14} height="2.6" rx="1.3" fill="#e6f7ff" opacity="0.6" />
      ))}
      {[[60, 12], [180, 30], [330, 18], [470, 40], [600, 24], [960, 16], [1080, 34]].map(([x, y]) => (
        <rect key={x} x={x} y={TERRA + y} width="54" height="2" rx="1" fill="#8fd3dc" opacity="0.4" />
      ))}
      {Array.from({ length: PARTI }, (_, i) => {
        const x = x0 + i * passo;
        const d = `M${x} ${TERRA + 8} V${impalcato} H${x + passo} V${TERRA + 8} H${x + passo - 9}`
          + ` V${TERRA - 58} a26 26 0 0 0 -52 0 V${TERRA + 8} Z`;
        return (
          <Parte key={i} i={i} stato={stato} id={id} sagoma={d} riquadro={[x - 6, impalcato - 26, passo + 12, alto + 34]}>
            <path d={d} fill={`url(#${id}-pietra)`} />
            {/* La ghiera dell'arco e lo spessore in ombra. */}
            <path d={`M${x + 9} ${TERRA + 8} V${TERRA - 58} a26 26 0 0 1 52 0`} fill="none" stroke="#7d6240" strokeWidth="4" />
            <path d={`M${x + 5} ${TERRA - 58} a30 30 0 0 1 60 0`} fill="none" stroke="#fff0cc" strokeWidth="2.5" opacity="0.7" />
            {/* Gli archetti del secondo ordine. */}
            {[14, 42].map((dx) => (
              <path key={dx} d={`M${x + dx} ${impalcato + 46} v-14 a7 7 0 0 1 14 0 v14Z`} fill="#54422f" />
            ))}
            <rect x={x} y={impalcato + 51} width={passo} height="4" fill="#fff0cc" opacity="0.55" />
            <rect x={x - 1} y={impalcato - 5} width={passo + 2} height="9" rx="1.5" fill="#f8e7c3" />
            <rect x={x - 1} y={impalcato + 4} width={passo + 2} height="4" fill="#6d5539" opacity="0.7" />
            <path d={`M${x + passo / 2} ${impalcato - 5} v-17`} stroke="#3b3022" strokeWidth="2.6" />
            <circle className="pl-scena__viva" style={{ animationDelay: `${i * 170}ms` }}
                    cx={x + passo / 2} cy={impalcato - 24} r="22" fill={`url(#${id}-alone)`} />
            <circle cx={x + passo / 2} cy={impalcato - 24} r="3.6" fill="#fff6d8" />
            {/* La luce della lanterna sull'acqua. */}
            <rect x={x + 26} y={TERRA + 18} width="18" height="2.4" rx="1.2" fill="#ffd57a" opacity="0.8" />
            <rect x={x + 30} y={TERRA + 28} width="10" height="2.2" rx="1.1" fill="#ffd57a" opacity="0.5" />
          </Parte>
        );
      })}
      {/* Le due sponde. */}
      <path d={`M0 ${impalcato + 6} H${x0 - 40} Q${x0 + 6} ${impalcato + 4} ${x0 + 4} ${TERRA + 14} Q${x0 - 90} ${TERRA + 26} 0 ${TERRA + 30}Z`} fill="#0f2b3f" />
      <path d={`M1200 ${impalcato + 6} H990 Q944 ${impalcato + 4} 946 ${TERRA + 14} Q1040 ${TERRA + 26} 1200 ${TERRA + 30}Z`} fill="#0f2b3f" />
      {stato.finite < PARTI
        ? <PlintoMuratore stato={stato} x={x0 + stato.finite * passo - (stato.finite ? 16 : 24)} y={impalcato - (stato.finite ? 4 : -6)} /> : null}
    </>
  );
}

/* ------------------------------------------------------------- la torre --- */

const PIANO = 27;
const larghezzaPiano = (i) => 134 - i * 5;

const CASE = [
  [0, 70, 60], [58, 50, 92], [104, 66, 48], [168, 44, 110], [208, 74, 66], [280, 40, 84], [318, 62, 54],
  [378, 46, 96], [424, 60, 62], [482, 38, 40], [690, 44, 46], [732, 58, 88], [788, 40, 58], [826, 70, 104],
  [894, 52, 64], [944, 42, 92], [984, 72, 50], [1054, 48, 98], [1100, 100, 66],
];

function Torre({ id, stato }) {
  const cima = TERRA - PARTI * PIANO;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150f38" /><stop offset="0.45" stopColor="#4a2a78" />
          <stop offset="0.8" stopColor="#c2588f" /><stop offset="1" stopColor="#ffab7a" />
        </linearGradient>
        <linearGradient id={`${id}-pietra`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe2c4" /><stop offset="0.45" stopColor="#d99f86" />
          <stop offset="1" stopColor="#7c4a63" />
        </linearGradient>
        <radialGradient id={`${id}-alone`}>
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" /><stop offset="1" stopColor="#ffb54a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="400" fill={`url(#${id}-cielo)`} />
      <Stelle fino={130} />
      {[[380, 118, 150], [760, 92, 190], [540, 176, 120], [860, 190, 150], [240, 196, 130]].map(([x, y, w]) => (
        <g key={x} fill="#ffc3b0" opacity="0.32">
          <rect x={x} y={y} width={w} height="7" rx="3.5" /><rect x={x + 26} y={y + 11} width={w * 0.6} height="5" rx="2.5" />
        </g>
      ))}
      <path d="M0 276 Q150 214 320 262 T640 246 T940 258 T1200 232 V340 H0Z" fill="#7d3f7c" />
      {CASE.map(([x, w, h], i) => (
        <g key={x}>
          <path d={i % 3 === 0
            ? `M${x} ${TERRA + 4} V${TERRA - h} l${w / 2} -16 l${w / 2} 16 V${TERRA + 4}Z`
            : `M${x} ${TERRA + 4} V${TERRA - h} H${x + w} V${TERRA + 4}Z`} fill={i % 2 ? '#3a2358' : '#2d1b49'} />
          {[0, 1, 2].map((k) => (h > 30 + k * 20 && (i + k) % 4 !== 1 ? (
            <rect key={k} x={x + 9 + ((i + k) % 2) * (w - 27)} y={TERRA - h + 12 + k * 20} width="8" height="10" rx="1.5" fill="#ffcf7a" opacity="0.85" />
          ) : null))}
        </g>
      ))}
      <rect y={TERRA} width="1200" height="70" fill="#1e1236" />
      <path d={`M480 ${TERRA + 4} q120 -16 240 0Z`} fill="#4a2c5c" />
      {Array.from({ length: PARTI }, (_, i) => {
        const w = larghezzaPiano(i);
        const x = 600 - w / 2;
        const y = TERRA - (i + 1) * PIANO;
        const merli = i === PARTI - 1;
        const d = merli
          ? `M${x} ${y + PIANO} V${y - 9} h14 v9 h11 v-9 h14 v9 h${(w - 78) / 1} v-9 h14 v9 h11 v-9 h14 V${y + PIANO}Z`
          : `M${x} ${y} H${x + w} V${y + PIANO} H${x}Z`;
        const finestre = i % 2 ? [0.3, 0.7] : [0.18, 0.5, 0.82];
        return (
          <Parte key={i} i={i} stato={stato} id={id} sagoma={d} riquadro={[x - 8, y - 10, w + 16, PIANO + 10]}>
            <path d={d} fill={`url(#${id}-pietra)`} />
            <path d={`M${x} ${y + 14} H${x + w} M${x + w * 0.35} ${y + 1} v13 M${x + w * 0.62} ${y + 14} v12 M${x + w * 0.9} ${y + 1} v13`} stroke="#5d3550" strokeWidth="1.2" opacity="0.35" />
            {i === 0 ? (
              <path d={`M588 ${y + PIANO} v-12 a12 12 0 0 1 24 0 v12Z`} fill="#3a2038" />
            ) : finestre.map((q) => (
              <g key={q}>
                <circle cx={x + w * q} cy={y + 14} r="13" fill={`url(#${id}-alone)`} />
                <path d={`M${x + w * q - 4} ${y + 22} v-9 a4 4 0 0 1 8 0 v9Z`} fill="#ffe08a" />
              </g>
            ))}
            {/* La cornice fra un piano e l'altro. */}
            <rect x={x - 4} y={y + PIANO - 3} width={w + 8} height="4.5" rx="1.5" fill="#ffe9cf" />
          </Parte>
        );
      })}
      {stato.finite >= PARTI ? (
        <g data-bandiera="">
          <path d={`M600 ${cima - 2} v-40`} stroke="#ffe9cf" strokeWidth="3" />
          <path className="pl-scena__bandiera" d={`M601 ${cima - 41} q14 -7 27 0 t27 0 v17 q-14 7 -27 0 t-27 0Z`} fill="#f2c14e" />
        </g>
      ) : <PlintoMuratore stato={stato} x={600} y={TERRA - stato.finite * PIANO - stato.parziale * PIANO} />}
    </>
  );
}

/* ------------------------------------------------------------- l'arena --- */

const ARENA = { x0: 310, passo: 58, ordine: 52 };
/** L'anello visto di fronte: la base e la cima si incurvano, come un ovale. */
const curva = (x) => 20 * (((x - 600) / 290) ** 2);

function Arena({ id, stato }) {
  const { x0, passo, ordine } = ARENA;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c1440" /><stop offset="0.4" stopColor="#8d3150" />
          <stop offset="0.75" stopColor="#f07a3e" /><stop offset="1" stopColor="#ffd27a" />
        </linearGradient>
        <linearGradient id={`${id}-pietra`} gradientUnits="userSpaceOnUse" x1="310" y1="0" x2="890" y2="0">
          <stop offset="0" stopColor="#b98457" /><stop offset="0.4" stopColor="#ffe6bb" />
          <stop offset="0.65" stopColor="#e6bb86" /><stop offset="1" stopColor="#8f5a45" />
        </linearGradient>
        <linearGradient id={`${id}-fornice`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a2430" /><stop offset="1" stopColor="#ff9d45" />
        </linearGradient>
        <radialGradient id={`${id}-sole`}>
          <stop offset="0" stopColor="#fff1c2" stopOpacity="0.9" /><stop offset="0.4" stopColor="#ffc46a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb14a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="400" fill={`url(#${id}-cielo)`} />
      {stato.fondale ? null : (
        <>
          <circle className="pl-scena__viva" cx="720" cy="172" r="170" fill={`url(#${id}-sole)`} />
          <circle cx="720" cy="172" r="40" fill="#fff0c0" />
        </>
      )}
      {[[330, 70, 170], [600, 48, 130], [800, 104, 180], [220, 130, 150], [950, 60, 120]].map(([x, y, w]) => (
        <g key={x} fill="#ffd0a0" opacity="0.36">
          <rect x={x} y={y} width={w} height="7" rx="3.5" /><rect x={x + 30} y={y + 11} width={w * 0.55} height="5" rx="2.5" />
        </g>
      ))}
      <path d="M0 290 Q130 238 300 276 T620 262 T930 274 T1200 244 V350 H0Z" fill="#a8483f" />
      <path d="M0 316 Q200 286 420 308 T820 304 T1200 296 V350 H0Z" fill="#7a2f3b" />
      <rect y={TERRA} width="1200" height="70" fill="#4a1d2e" />
      <ellipse cx="600" cy={TERRA + 14} rx="380" ry="26" fill="#6b2d35" />
      {Array.from({ length: PARTI }, (_, i) => {
        const x = x0 + i * passo;
        const x2 = x + passo;
        const [a, b] = [curva(x), curva(x2)];
        const base = TERRA + 18;
        const tetto = base - 3 * ordine - 14;
        const d = `M${x} ${base - a} L${x} ${tetto + a * 0.5} L${x2} ${tetto + b * 0.5} L${x2} ${base - b}Z`;
        return (
          <Parte key={i} i={i} stato={stato} id={id} sagoma={d} riquadro={[x - 3, tetto - 16, passo + 6, 3 * ordine + 34]}>
            <path d={d} fill={`url(#${id}-pietra)`} stroke="#fff0d0" strokeOpacity="0.25" strokeWidth="1" />
            {[0, 1, 2].map((k) => {
              const m = (a + b) / 2;
              // Dal basso si vede la base che scende al centro e la cima che ci sale.
              const piega = 1 - k * 0.55;
              const piede = base - m * piega - k * ordine - 4;
              return (
                <g key={k}>
                  <path d={`M${x + 12} ${piede} v-22 a17 17 0 0 1 34 0 v22Z`} fill={`url(#${id}-fornice)`} />
                  <path d={`M${x + 10} ${piede - 22} a19 19 0 0 1 38 0`} fill="none" stroke="#fff3d6" strokeWidth="2.4" opacity="0.65" />
                  <path d={`M${x - 1} ${piede - 45 + (m - a) * piega} L${x2 + 1} ${piede - 45 + (m - b) * piega}`} stroke="#fff0cf" strokeWidth="4" />
                  <rect x={x - 2.5} y={piede - 42} width="5" height="42" fill="#fff0cf" opacity="0.5" />
                </g>
              );
            })}
          </Parte>
        );
      })}
      {/* I pini: larghi in cima, come quelli di Roma. */}
      {[[120, 1.1], [215, 0.8], [985, 0.85], [1090, 1.15]].map(([x, s]) => (
        <g key={x} transform={`translate(${x} ${TERRA + 16}) scale(${s})`} fill="#35162a">
          <path d="M-4 0 L-2 -74 H3 L5 0Z" />
          <ellipse cx="0" cy="-84" rx="46" ry="17" /><ellipse cx="-14" cy="-94" rx="28" ry="13" /><ellipse cx="17" cy="-95" rx="25" ry="12" />
        </g>
      ))}
      {stato.finite >= PARTI ? [0, 2, 4, 6, 8, 10].map((k) => {
        const x = x0 + k * passo;
        const y = TERRA + 18 - 3 * ordine - 14 + curva(x) * 0.5;
        return (
          <g key={k} data-bandiera="">
            <path d={`M${x} ${y} v-28`} stroke="#fff0cf" strokeWidth="2.4" />
            <path className="pl-scena__bandiera" d={`M${x + 1} ${y - 28} l20 6 l-20 7Z`} fill="#f2c14e" />
          </g>
        );
      }) : (
        <PlintoMuratore stato={stato} x={x0 + (stato.finite + 0.5) * passo}
                        y={TERRA + 18 - curva(x0 + (stato.finite + 0.5) * passo) - (3 * ordine + 14) * stato.parziale} />
      )}
    </>
  );
}

const DISEGNI = { ponte: Ponte, torre: Torre, arena: Arena };

/**
 * @param {object} p
 * @param {'ponte'|'torre'|'arena'} p.opera
 * @param {number} p.superati livelli superati in quest'opera
 * @param {number} [p.totale]
 * @param {'eroe'|'fondale'} [p.uso]
 * @param {boolean} [p.animazioni] stelle, lanterne e bandiere che si muovono (solo `eroe`)
 */
export const Scena = memo(function Scena({
  opera, superati, totale = 100, uso = 'eroe', animazioni = true, className = '',
}) {
  // I due punti di useId non sono validi dentro url(#...).
  const id = `scena${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (!SCENE_DELLE_OPERE) return null;
  const Disegno = DISEGNI[opera] ?? Ponte;
  // Nel fondale niente tratteggi, niente Plinto, niente luna e sole: passano sotto ai testi.
  const stato = { ...costruito(superati, totale), fondale: uso === 'fondale' };
  return (
    <div
      className={`pl-scena pl-scena--${uso}${animazioni && uso === 'eroe' ? ' pl-scena--viva' : ''} ${className}`}
      data-opera={opera}
      data-finite={stato.finite}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" focusable="false">
        <Disegno id={id} stato={stato} />
      </svg>
    </div>
  );
});
