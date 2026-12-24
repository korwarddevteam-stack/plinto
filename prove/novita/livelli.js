/** I livelli della prova giocabile (PO-059). Le mosse vengono da `node prove/novita/misura.mjs`. */
import { OBIETTIVI } from '../../src/core/quadro.js';

Object.assign(OBIETTIVI, {
  carri: { progresso: (s) => s.novita?.carri ?? 0 },
  crolli: { progresso: (s) => s.novita?.crolli ?? 0 },
  spettatori: { progresso: (s) => s.novita?.seduti ?? 0 },
});

const g = (...righe) => righe.join('\n');
const o = (tipo, quanti) => ({ tipo, quanti });
const v = '.........';

const TORRE = [
  g(v, v, v, v, '.##...##.', '##.....##', '##.#.#.##', '#..###..#', '##.###.##'),
  g(v, v, v, '..#...#..', '.##.M.##.', '##.....##', '#.##.##.#', '##.#.#.##', '#.##.##.#'),
  g(v, v, '...M.M...', '.#.....#.', '##..#..##', '#..###..#', '#.#.#.#.#', '##..M..##', '#.##.##.#'),
];

export const PROPOSTE = {
  regole: [
    { id: 'carro', opera: 'ponte', livelli: [
      { numero: 1, novita: { tipi: ['carro'], rampe: [[4, 4], [5, 3]] }, obiettivi: [o('carri', 2)], maxMosse: 12 },
      { numero: 2, novita: { tipi: ['carro'], rampe: [[6, 3], [2, 5], [4, 4]] }, obiettivi: [o('carri', 3)], maxMosse: 22 },
      { numero: 3, novita: { tipi: ['carro'], rampe: [[7, 1], [1, 7], [4, 4]] }, griglia: g(v, '..##.....', v, '......#..', '...#.....', '......#..', v, '.....##..', v), obiettivi: [o('carri', 3), o('gruppi', 2)], maxMosse: 34 },
    ] },
    { id: 'crollo', opera: 'torre', livelli: [
      { numero: 101, novita: { tipi: ['crollo'] }, griglia: TORRE[0], obiettivi: [o('righe', 4)], maxMosse: 26 },
      { numero: 102, novita: { tipi: ['crollo'] }, griglia: TORRE[1], obiettivi: [o('crolli', 2)], maxMosse: 22 },
      { numero: 103, novita: { tipi: ['crollo'] }, griglia: TORRE[2], obiettivi: [o('crolli', 2), o('righe', 5)], maxMosse: 34 },
    ] },
    { id: 'spettatori', opera: 'arena', livelli: [
      { numero: 201, novita: { tipi: ['spettatori'], ospiti: [] }, obiettivi: [o('gradini', 1), o('spettatori', 3)], maxMosse: 20 },
      { numero: 202, novita: { tipi: ['spettatori'], ospiti: [20, 24] }, griglia: g(v, v, '..#...#..', '..#...#..', v, v, v, v, v), obiettivi: [o('gradini', 2), o('spettatori', 4)], maxMosse: 34 },
      { numero: 203, novita: { tipi: ['spettatori'], ospiti: [9, 17, 27, 35] }, griglia: g(v, '##.....##', v, '##.....##', v, v, '...###...', v, v), obiettivi: [o('gradini', 3), o('spettatori', 4)], maxMosse: 42 },
    ] },
  ],
  imprevisti: [
    { id: 'fiume', opera: 'ponte', livelli: [
      { numero: 1, novita: { tipi: ['fiume'], ogni: 4 }, obiettivi: [o('gruppi', 5)], maxMosse: 18 },
      { numero: 2, novita: { tipi: ['fiume'], ogni: 3, livello: 1 }, obiettivi: [o('gruppi', 9)], maxMosse: 24 },
      { numero: 3, novita: { tipi: ['fiume'], ogni: 2, livello: 2 }, obiettivi: [o('colonne', 5), o('gruppi', 12)], maxMosse: 26 },
    ] },
    { id: 'vento', opera: 'torre', livelli: [
      { numero: 101, novita: { tipi: ['vento'], ogni: 4 }, griglia: g(v, v, v, '...M.....', v, v, '.....M...', v, v), obiettivi: [o('gruppi', 4)], maxMosse: 18 },
      { numero: 102, novita: { tipi: ['vento'], ogni: 3 }, griglia: g(v, '..M......', v, v, '....M....', v, v, '......M..', v), obiettivi: [o('righe', 3)], maxMosse: 20 },
      { numero: 103, novita: { tipi: ['vento'], ogni: 2 }, griglia: g(v, '.M.....M.', v, v, '....M....', v, v, '.M.....M.', v), obiettivi: [o('gruppi', 8)], maxMosse: 28 },
    ] },
    { id: 'sabbia', opera: 'arena', livelli: [
      { numero: 201, novita: { tipi: ['sabbia'], ogni: 4 }, obiettivi: [o('gradini', 1)], maxMosse: 17 },
      { numero: 202, novita: { tipi: ['sabbia'], ogni: 3 }, obiettivi: [o('gradini', 2), o('gruppi', 6)], maxMosse: 22 },
      { numero: 203, novita: { tipi: ['sabbia'], ogni: 3 }, obiettivi: [o('gradini', 3)], maxMosse: 40 },
    ] },
  ],
};

for (const gruppo of Object.values(PROPOSTE).flat()) gruppo.livelli.forEach((q, i) => Object.assign(q, { atto: 'fondamenta', griglia: q.griglia ?? null, grado: i }));
for (const gruppo of Object.values(PROPOSTE).flat()) for (const q of gruppo.livelli) if (!q.griglia) delete q.griglia;
