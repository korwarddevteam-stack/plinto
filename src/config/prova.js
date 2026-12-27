/**
 * LA PROVA: la partita di un minuto con cui comincia chi non ha mai giocato (PO-072).
 *
 * Il test critico della 2.1.3 ha misurato che nei primi livelli, a griglia vuota, la prima
 * riga si chiude all'ottava mossa: chi prova un gioco nuovo deve vederne sparire una subito.
 * I trecento livelli pubblicati pero' non si toccano (tests/opere.test.js), e quindi la prova
 * e' una cosa a parte: non ha un numero, non si salva, non conta nei progressi e non da'
 * gettoni. Vinta la prova si passa al livello 1; persa, si ricomincia.
 *
 * Una sola riga quasi piena per banda di quadranti: cosi' si chiude quella, e non un
 * quadrante che si porta via anche i blocchi delle righe. `mazzo` 2 e' scelto misurando i
 * primi trenta: le prime due mosse possono chiudere una riga ciascuna, nei primi sei pezzi non
 * ci sono bombe, e il giocatore artificiale vince quaranta volte su quaranta in 4-6 mosse
 * (tests/lezioni.test.js).
 */
export const PROVA = {
  numero: 0,
  prova: true,
  obiettivi: [{ tipo: 'righe', quanti: 3 }],
  maxMosse: 10,
  mazzo: 2,
  griglia: [
    '.........',
    '.........',
    '####..###',
    '.........',
    '.........',
    '##..#####',
    '.........',
    '.........',
    '#####..##',
  ].join('\n'),
};
