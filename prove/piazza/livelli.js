/** I livelli della prova della Piazza (PO-092). I tetti di mosse vengono da `node prove/piazza/misura.mjs`. */
import { OBIETTIVI } from '../../src/core/quadro.js';
import { eMattone } from '../../src/core/grid.js';

// Stanno qui e non in core/quadro.js finche' il proprietario non ha scelto: li' ogni obiettivo vuole i suoi testi.
Object.assign(OBIETTIVI, {
  tessere: { progresso: (s) => s.novita?.messe?.length ?? 0 },
  fontane: { progresso: (s) => s.novita?.accese?.length ?? 0 },
  // Si leggono dalla griglia, cosi' vale anche il piccone.
  mattoni: { progresso: (s) => (s.novita?.mattoni ?? 0) - s.grid.filter(eMattone).length },
});

const o = (tipo, quanti) => ({ tipo, quanti });
const v = '.........';
const g = (...righe) => righe.join('\n');
const disegno = (...righe) => righe.flatMap((r) => [...r].map((c) => (c === '.' ? 0 : Number(c))));
const mosaico = (numero, maxMosse, d, extra = {}) => ({ numero, maxMosse, novita: { tipi: ['mosaico'], disegno: d }, obiettivi: [o('tessere', d.filter(Boolean).length)], ...extra });
const conta = (griglia, c) => [...griglia].filter((x) => x === c).length;
const fontane = (numero, maxMosse, griglia) => ({ numero, maxMosse, griglia, novita: { tipi: ['fontane'] }, obiettivi: [o('fontane', conta(griglia, 'F'))] });
const mattoni = (numero, maxMosse, griglia) => ({ numero, maxMosse, griglia, novita: { tipi: ['mattoni'] }, obiettivi: [o('mattoni', conta(griglia, 'B'))] });
const piccioni = (numero, maxMosse, ogni, obiettivi, griglia) => ({ numero, maxMosse, ...(griglia ? { griglia } : {}), novita: { tipi: ['piccioni'], ogni }, obiettivi });

export const GRUPPI = [
  { id: 'mosaico', livelli: [
    mosaico(301, 16, disegno(v, v, v, '...464...', '...616...', '...464...', v, v, v)),
    mosaico(302, 22, disegno(v, v, '....5....', '...545...', '..54645..', '...545...', '....5....', v, v)),
    mosaico(303, 32, disegno(v, '.66...66.', '.64...46.', '...434...', '...353...', '...434...', '.64...46.', '.66...66.', v)),
  ] },
  { id: 'fontane', livelli: [
    fontane(304, 14, g(v, v, '..F......', v, v, v, '......F..', v, v)),
    fontane(305, 18, g(v, '......F..', v, v, '..F......', v, v, '......F..', v)),
    fontane(306, 24, g(v, '..F...F..', v, '....#....', '...#.#...', '....#....', v, '..F...F..', v)),
  ] },
  { id: 'mattoni', livelli: [
    mattoni(307, 18, g(v, v, v, '....B....', '...B.B...', '....B....', v, v, v)),
    mattoni(308, 20, g(v, v, v, '...BBB...', '...B.B...', '...BBB...', v, v, v)),
    mattoni(309, 44, g(v, '.B.....B.', '..B...B..', v, '....B....', v, '..B...B..', '.B.....B.', v)),
  ] },
  { id: 'piccioni', livelli: [
    piccioni(310, 19, 4, [o('gruppi', 4)]),
    piccioni(311, 27, 3, [o('righe', 3)]),
    piccioni(312, 28, 2, [o('gruppi', 8)], g('##.....##', '#.......#', v, v, v, v, v, '#.......#', '##.....##')),
  ] },
];
for (const { livelli } of GRUPPI) for (const q of livelli) q.atto = 'fondamenta';
