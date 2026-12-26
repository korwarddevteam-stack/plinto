/**
 * L'ESEMPIO ANIMATO di un obiettivo o di una novita': si vede la mossa e quello che succede dopo.
 *
 * Nasce dal primo giudizio sulla 2.1.0: al livello 3 c'erano tre riquadri di testo, sessanta parole,
 * e il proprietario ha scritto «non c'ho capito una mazza» (24 dicembre 2026). La regola di un carro
 * che attraversa la griglia si capisce guardandolo passare, non leggendola.
 *
 * Una scena e' un elenco di fotogrammi su una griglia larga nove caselle, come quella vera, e alta
 * cinque. Le lettere: 1-6 blocchi, `.` vuota, `~` acqua, `:` sabbia, `G` gradino. Una maiuscola di
 * Per la Piazza (PO-092): `o` fontana, `O` fontana accesa, `m` mattone, `M` crepato, `p` piccione; `t`
 * e' il disegno sotto la griglia (righe di colori) e `T` quante sue righe si vedono gia' finite.
 * PEZZO (A-F) e' il blocco appena appoggiato, che si vede arrivare. `via` sono le righe che
 * spariscono. Con le animazioni spente resta fermo il fotogramma `fermo`, quello che dice di piu'.
 */
import { useEffect, useState } from 'react';
import { Bandiera, Carro, Spettatore, Fontana, Mattone, Piccione } from './Novita.jsx';
import { Gradino } from './Gradino.jsx';

const V = '.........';
const G = 'GGGGGGGGG';
const STRADA = [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [2, 5], [1, 5], [1, 6], [1, 7], [1, 8]];
const strada = [V, '.....3333', '.....E...', '222EEE...', V];
const finita = [V, '.....3333', '.....5...', '222555...', V];

export const SCENE = {
  carri: {
    da: [3, 0], a: [1, 8], fermo: 9,
    foto: [
      { g: [V, V, V, V, V], carro: [3, 0], ms: 1000 },
      { g: [V, V, V, 'BBB......', V], carro: [3, 0], ms: 700 },
      { g: [V, '.....CCCC', V, '222......', V], carro: [3, 0], ms: 700 },
      { g: strada, carro: [3, 0], ms: 800 },
      ...STRADA.slice(1).map((carro) => ({ g: finita, carro, ms: 150 })),
      { g: finita, carro: [1, 8], via: true, ms: 420 },
      { g: [V, V, V, V, V], carro: [1, 8], ms: 900 },
    ],
  },
  crolli: {
    fermo: 3,
    foto: [
      { g: [V, V, '....5....', '33331.222', '4444.6666'], ms: 1100 },
      { g: [V, V, '....5....', '33331A222', '4444.6666'], ms: 600 },
      { g: [V, V, '....5....', '333311222', '4444.6666'], via: [3], ms: 450 },
      { g: [V, V, '....5....', V, '4444.6666'], ms: 350 },
      { g: [V, V, V, '....5....', '4444.6666'], ms: 130 },
      { g: [V, V, V, V, '444456666'], ms: 350 },
      { g: [V, V, V, V, '444456666'], via: [4], ms: 450 },
      { g: [V, V, V, V, V], ms: 900 },
    ],
  },
  spettatori: {
    fermo: 0,
    foto: [
      { g: [V, V, '3333.2222', V, G], persona: [2, 1], ms: 1100 },
      { g: [V, V, '3333A2222', V, G], persona: [2, 1], ms: 600 },
      { g: [V, V, '333312222', V, G], persona: [2, 1], via: [2], ms: 450 },
      { g: [V, V, V, V, G], persona: [2, 1], ms: 150 },
      { g: [V, V, V, V, G], persona: [4, 1], ms: 1400 },
    ],
  },
  gradini: {
    fermo: 2,
    foto: [
      { g: [V, V, V, V, '222..3333'], segno: 4, ms: 1100 },
      { g: [V, V, V, V, '222EE3333'], segno: 4, ms: 700 },
      { g: [V, V, V, V, G], segno: 3, ms: 1100 },
      { g: [V, V, V, '4444.1111', G], segno: 3, ms: 800 },
      { g: [V, V, V, '4444F1111', G], segno: 3, ms: 600 },
      { g: [V, V, V, G, G], segno: 2, ms: 1300 },
    ],
  },
  fiume: {
    fermo: 2,
    foto: [
      { g: [V, '3333.2222', V, '.....1...', '....11...'], ms: 1000 },
      { g: [V, '3333.2222', V, '.....1...', '~~~~11~~~'], ms: 900 },
      { g: [V, '3333.2222', V, '~~~~~1~~~', '~~~~11~~~'], ms: 1100 },
      { g: [V, '3333E2222', V, '~~~~~1~~~', '~~~~11~~~'], ms: 600 },
      { g: [V, '333352222', V, '~~~~~1~~~', '~~~~11~~~'], via: [1], ms: 450 },
      { g: [V, V, V, '.....1...', '~~~~11~~~'], ms: 1200 },
    ],
  },
  vento: {
    fermo: 1,
    foto: [
      { g: ['.22......', '.22..5...', '.....5...', '..333....', '...3..44.'], ms: 900 },
      { g: ['..22.....', '..22..5..', '......5..', '...333...', '....3..44'], soffio: 1, ms: 1300 },
      { g: ['..22.....', '..22..5..', '......5..', '...333...', '....3..44'], ms: 700 },
      { g: ['.22......', '.22..5...', '.....5...', '..333....', '...3..44.'], soffio: -1, ms: 1300 },
    ],
  },
  sabbia: {
    fermo: 2,
    foto: [
      { g: [V, '..22.....', '...2..55.', '......55.', '.333.....'], ms: 1000 },
      { g: [V, '..22.....', '.:.2..55.', '......55.', '.333...:.'], ms: 1100 },
      { g: ['.....:...', '..22.....', '.:.2..55.', '......55.', '.333:..:.'], ms: 1500 },
    ],
  },
  tessere: {
    fermo: 3, disegno: [V, '....4....', '...464...', '....4....', V],
    foto: [
      { g: [V, V, '222...333', V, V], ms: 1300 },
      { g: [V, V, '222EEE333', V, V], ms: 700 },
      { g: [V, V, '222555333', V, V], via: [2], ms: 450 },
      { g: [V, V, V, V, V], messe: [2], ms: 1900 },
    ],
  },
  fontane: {
    fermo: 1,
    foto: [
      { g: [V, '...222...', '...3o....', '...344...', V], ms: 1200 },
      { g: [V, '...222...', '...3oA...', '...344...', V], ms: 800 },
      { g: [V, '...222...', '...3O1...', '...344...', V], via: true, ms: 450 },
      { g: [V, V, '....O....', V, V], ms: 1500 },
    ],
  },
  mattoni: {
    fermo: 2,
    foto: [
      { g: [V, V, '222.m.333', V, V], ms: 1000 },
      { g: [V, V, '222EmE333', V, V], ms: 700 },
      { g: [V, V, '....M....', V, V], ms: 1200 },
      { g: [V, V, '444.M.111', V, V], ms: 800 },
      { g: [V, V, '444BMB111', V, V], ms: 700 },
      { g: [V, V, V, V, V], ms: 1200 },
    ],
  },
  piccioni: {
    fermo: 1,
    foto: [
      { g: [V, '.22......', '.22......', V, V], ms: 900 },
      { g: [V, '.22......', '.22..p...', V, V], ms: 1200 },
      { g: [V, '.22......', '.22.Cp...', '....C....', V], ms: 700 },
      { g: [V, '.22......', '.22.3....', '....3....', V], ms: 1400 },
    ],
  },
  righe: {
    fermo: 1,
    foto: [
      { g: [V, V, '222...333', V, V], ms: 1100 },
      { g: [V, V, '222EEE333', V, V], ms: 700 },
      { g: [V, V, '222555333', V, V], via: [2], ms: 450 },
      { g: [V, V, V, V, V], ms: 900 },
    ],
  },
};
// La regola del crollo e l'obiettivo «Fai un crollo» fanno vedere la stessa cosa.
SCENE.crollo = SCENE.crolli;

const SEGNI = { o: <Fontana />, O: <Fontana accesa />, m: <Mattone />, M: <Mattone crepato />, p: <Piccione /> };
const PEZZO = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6 };
const dove = ([r, c]) => ({ left: `calc(${c} * var(--passo))`, top: `calc(${r} * var(--passo))` });

export function Esempio({ tipo, animazioni = true }) {
  const scena = SCENE[tipo];
  const fermo = !animazioni || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [k, setK] = useState(0);
  useEffect(() => {
    if (fermo || !scena) return undefined;
    const attesa = setTimeout(() => setK((n) => (n + 1) % scena.foto.length), scena.foto[k].ms);
    return () => clearTimeout(attesa);
  }, [k, fermo, scena]);
  if (!scena) return null;
  const f = scena.foto[fermo ? scena.fermo : k];
  const sparisce = (r, ch) => ch !== '.' && !SEGNI[ch] && (f.via === true || f.via?.includes(r));
  return (
    <div className={`pl-esempio${fermo ? ' pl-esempio--fermo' : ''}`} data-esempio={tipo} aria-hidden="true">
      <div className="pl-esempio__griglia">
        {f.g.map((riga, r) => [...riga].map((ch, c) => {
          const nome = PEZZO[ch] ?? { '~': 'acqua', ':': 'sabbia', G: 'gradino' }[ch] ?? ch;
          return (
            <span key={`${r}-${c}`} className={`pl-esempio__casella${f.segno === r ? ' pl-esempio__casella--segno' : ''}${[scena.da, scena.a].some((x) => x?.[0] === r && x[1] === c) ? ' pl-esempio__casella--capo' : ''}`}>
              {scena.disegno?.[r][c] > 0 ? <span className={`pl-tessera pl-blocco--${scena.disegno[r][c]}${f.messe?.includes(r) ? ' pl-tessera--messa' : ''}`} /> : null}
              {SEGNI[ch] ? <span className="pl-esempio__cosa">{SEGNI[ch]}</span> : ch === '.' ? null : (
                <span className={`pl-blocco pl-blocco--${nome}${PEZZO[ch] && f.via !== true ? ' pl-esempio__arriva' : ''}${sparisce(r, ch) ? ' pl-esempio__via' : ''}`}>
                  {ch === 'G' ? <Gradino /> : null}
                </span>
              )}
            </span>
          );
        }))}
        {scena.a ? <span className="pl-esempio__segno pl-esempio__segno--meta" style={dove(scena.a)}><Bandiera /></span> : null}
        {f.carro ? <span className="pl-esempio__segno pl-esempio__segno--carro" style={dove(f.carro)}><Carro /></span> : null}
        {f.persona ? <span className="pl-esempio__segno pl-esempio__segno--persona" style={dove(f.persona)}><Spettatore /></span> : null}
        {f.soffio ? <span className={`pl-esempio__soffio${f.soffio < 0 ? ' pl-esempio__soffio--sinistra' : ''}`}>{'➜'}</span> : null}
      </div>
    </div>
  );
}
