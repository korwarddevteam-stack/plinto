import { useGrafica3D } from './tre/supporto.js';

/**
 * PLINTO, il personaggio.
 *
 * E' un blocco di pietra squadrato che ha preso vita: la stessa forma che il giocatore
 * appoggia sulla plancia cento volte a partita. Non e' un animale ne' una faccina
 * generica, e' il pezzo del gioco. Cosi' il personaggio spiega il gioco anche da solo,
 * e non c'e' niente da giustificare quando qualcuno chiede "ma cosa c'entra".
 *
 * E' disegnato in SVG dentro il codice: nessun file, nessuna licenza da tracciare,
 * nessuna richiesta di rete, e i colori arrivano dai token del tema, quindi Plinto
 * cambia insieme al resto quando si passa al tema chiaro.
 *
 * Le espressioni servono a dire qualcosa, non a fare simpatia: `contento` a un Quadro
 * superato, `dispiaciuto` a uno fallito, `stupito` quando succede qualcosa di grosso.
 *
 * LA FACCIA DEL LIVELLO FALLITO, IN TRE VERSIONI, PERCHE' LE PRIME DUE ERANO SBAGLIATE
 * IN DUE MODI OPPOSTI.
 *
 * `deluso` -- sopracciglia a V e bocca all'ingiu' -- era un personaggio arrabbiato CON il
 * giocatore nel momento in cui ha appena perso. La domanda che il progetto si fa da
 * sempre e' "quando perdi, ti sembra colpa tua?", e quella faccia rispondeva di si'.
 *
 * `incoraggia` correggeva troppo: sorriso aperto e sopracciglia distese, cioe' un
 * personaggio contento mentre tu hai perso. Visto sul telefono al livello 73, con
 * l'obiettivo a 8 su 9, sembrava che la cosa non lo riguardasse.
 *
 * `dispiaciuto` sta in mezzo, ed e' l'unica delle tre che guarda il giocatore invece del
 * risultato: sopracciglia con l'estremo INTERNO alzato -- il segno della dispiacenza, che
 * e' esattamente l'opposto della V della rabbia -- bocca appena arcuata all'ingiu' e
 * pupille un po' abbassate. Dispiaciuto PER te, non DI te.
 *
 * Le altre due sono state tolte invece di lasciate nel vocabolario: una faccia che nessuno
 * usa e' codice morto, e una faccia sbagliata rimasta a disposizione e' un invito a
 * rimetterla.
 */
/**
 * Il sopracciglio: e' quasi tutto quello che decide l'umore di una faccia disegnata.
 *   giu    a V, con l'estremo interno piu' basso: rabbia o delusione.
 *   su     sollevato, con l'estremo interno piu' alto: sorpresa.
 *   dolce  un arco morbido e simmetrico, un po' alzato: attenzione benevola.
 * `i` e' 0 per l'occhio sinistro e 1 per il destro: le forme asimmetriche si specchiano.
 */
function sopracciglio(tipo, cx, i) {
  const x = cx - 7;
  if (tipo === 'giu') return `M ${x} 38 l 14 ${i === 0 ? 4 : -4}`;
  if (tipo === 'su') return `M ${x} ${36 + (i === 0 ? 3 : 0)} l 14 ${i === 0 ? -3 : 3}`;
  // `triste`: l'estremo INTERNO alzato e l'esterno che scende. E' il segno che una faccia
  // usa per dire dispiacere, ed e' il rovescio esatto della V della rabbia.
  if (tipo === 'triste') {
    return i === 0
      ? `M ${x} 39 q 7 -1 14 -3`
      : `M ${x} 36 q 7 0.5 14 3`;
  }
  return `M ${x} 37.5 q 7 -3.5 14 0`;
}

export function Plinto({ espressione = 'normale', dimensione = 72, className = '' }) {
  const occhi = {
    normale:  { rx: 5.4, ry: 6.2, pupillaY: 0, sopracciglia: null },
    contento: { rx: 5.4, ry: 3.2, pupillaY: -1, sopracciglia: null },
    dispiaciuto: { rx: 5.2, ry: 5.9, pupillaY: 1.4, sopracciglia: 'triste' },
    stupito:  { rx: 6.6, ry: 7.4, pupillaY: 0, sopracciglia: 'su' },
    dorme:    { rx: 5.4, ry: 0.8, pupillaY: 0, sopracciglia: null },
  }[espressione] ?? {};

  const bocca = {
    normale:  'M 40 66 Q 50 72 60 66',
    contento: 'M 36 62 Q 50 78 64 62 Z',
    // Appena arcuata all'ingiu': un broncio profondo tornerebbe a dare la colpa a chi
    // guarda, una bocca dritta non direbbe niente.
    dispiaciuto: 'M 40 69 Q 50 64.5 60 69',
    stupito:  null,
    dorme:    'M 43 68 h 14',
  }[espressione];

  // In 3D e' lo stesso Plinto della partita: casco, occhi bianchi, guance.
  if (useGrafica3D()) return <PlintoCapomastro {...{ espressione, dimensione, className }} />;

  return (
    <svg
      className={`pl-plinto ${className}`}
      width={dimensione}
      height={dimensione}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Plinto"
    >
      {/* Ombra a terra: appoggia il personaggio invece di lasciarlo galleggiare. */}
      <ellipse cx="50" cy="92" rx="26" ry="4.5" fill="rgba(0,0,0,0.28)" />

      {/* Corpo: il blocco. Stesso raggio d'angolo dei pezzi sulla plancia. */}
      <rect x="16" y="20" width="68" height="68" rx="16" fill="var(--pl-brand)" />
      {/* Faccia leggermente incassata, come il rilievo dei blocchi. */}
      <rect x="16" y="20" width="68" height="10" rx="16" fill="rgba(255,255,255,0.30)" />
      <rect x="16" y="80" width="68" height="8" rx="14" fill="rgba(0,0,0,0.18)" />

      {/* Piedini: due tacche, quel tanto che basta a farlo stare in piedi. */}
      <rect x="28" y="86" width="14" height="7" rx="3.5" fill="var(--pl-brand-deep)" />
      <rect x="58" y="86" width="14" height="7" rx="3.5" fill="var(--pl-brand-deep)" />

      {/* Occhi */}
      {['38', '62'].map((cx, i) => (
        <g key={cx}>
          <ellipse cx={cx} cy="48" rx={occhi.rx} ry={occhi.ry} fill="#12151d" />
          {espressione !== 'dorme' ? (
            <circle cx={Number(cx) + 1.4} cy={46.4 + (occhi.pupillaY ?? 0)} r="1.7" fill="#fff" opacity="0.9" />
          ) : null}
          {occhi.sopracciglia ? (
            <path
              d={sopracciglio(occhi.sopracciglia, Number(cx), i)}
              stroke="#12151d"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          ) : null}
        </g>
      ))}

      {/* Bocca */}
      {bocca ? (
        <path
          d={bocca}
          stroke="#12151d"
          strokeWidth="3"
          strokeLinecap="round"
          fill={espressione === 'contento' ? '#12151d' : 'none'}
        />
      ) : (
        <ellipse cx="50" cy="68" rx="6" ry="7.5" fill="#12151d" />
      )}
    </svg>
  );
}

const NERO = '#241a10';
const BOCCHE = {
  normale: <path d="M41 70 Q50 78 59 70" />,
  contento: <path d="M38 67 Q50 85 62 67 Z" fill="#7a2130" />,
  dispiaciuto: <path d="M41 76 Q50 69 59 76" />,
  stupito: <ellipse cx="50" cy="73" rx="5" ry="6" fill="#7a2130" />,
  dorme: <path d="M44 72 H56" />,
};
/** Le ciglia dicono l'umore: su per lo stupore, spioventi per il dispiacere. */
const CIGLIA = {
  stupito: ['M30 41 Q36 36 42 40', 'M58 40 Q64 36 70 41'],
  dispiaciuto: ['M29 46 Q35 43 42 40', 'M58 40 Q65 43 71 46'],
};

/** Plinto col casco, il personaggio che sta in cima alla partita in 3D (tavolo.js). */
function PlintoCapomastro({ espressione, dimensione, className }) {
  const chiusi = espressione === 'dorme';
  const [su, giu] = CIGLIA[espressione] ?? ['M30 43 Q36 40 42 43', 'M58 43 Q64 40 70 43'];
  return (
    <svg className={`pl-plinto pl-plinto--casco ${className}`} width={dimensione} height={dimensione} viewBox="0 0 100 100" role="img" aria-label="Plinto"
         fill="none" stroke={NERO} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="50" cy="95" rx="28" ry="4" fill="rgba(10,40,90,0.25)" stroke="none" />
      <circle cx="16" cy="66" r="7" fill="#f3a90c" stroke="none" /><circle cx="84" cy="66" r="7" fill="#f3a90c" stroke="none" />
      <rect x="18" y="26" width="64" height="67" rx="17" fill="#ffc21f" stroke="none" />
      <path d="M18 74 V76 Q18 93 35 93 H65 Q82 93 82 76 V74 Q80 86 65 86 H35 Q20 86 18 74 Z" fill="#e39a06" stroke="none" />
      <ellipse cx="28" cy="67" rx="6" ry="4" fill="#ff8a5c" stroke="none" /><ellipse cx="72" cy="67" rx="6" ry="4" fill="#ff8a5c" stroke="none" />
      {chiusi ? <path d="M30 55 Q36 60 42 55 M58 55 Q64 60 70 55" /> : (
        <g stroke="none">
          <ellipse cx="36" cy="55" rx="8.5" ry="10" fill="#fff" /><ellipse cx="64" cy="55" rx="8.5" ry="10" fill="#fff" />
          <ellipse cx="37" cy="56" rx="4.8" ry="6" fill={NERO} /><ellipse cx="63" cy="56" rx="4.8" ry="6" fill={NERO} />
          <circle cx="38.6" cy="53.4" r="1.8" fill="#fff" /><circle cx="64.6" cy="53.4" r="1.8" fill="#fff" />
        </g>
      )}
      <g stroke="#9a5b12"><path d={su} /><path d={giu} /></g>
      {BOCCHE[espressione] ?? BOCCHE.normale}
      <g stroke="none">
        <path d="M17 35 Q17 5 50 5 Q83 5 83 35 Z" fill="#ff7414" />
        <path d="M25 31 Q26 13 41 9 Q33 17 32 31 Z" fill="#ffa35c" />
        <path d="M44 3.5 Q50 1 56 3.5 L57 34 H43 Z" fill="#ff8f3d" />
        <rect x="9" y="31" width="82" height="8.5" rx="4.2" fill="#e85f05" /><rect x="11" y="31" width="78" height="3.4" rx="1.7" fill="#ff9a4d" />
      </g>
    </svg>
  );
}
