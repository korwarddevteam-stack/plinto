/**
 * LA SIGLA DI PLINTO (PO-100): lo spartito, e nient'altro.
 *
 * E' la musica dei video di gennaio 2027, scelta dal proprietario come sigla del gioco. Qui c'e' la
 * versione da sottofondo: stessi accordi, stessa melodia, stesso tempo, ma SENZA batteria. Nel video
 * deve farsi notare in dodici secondi; nella schermata iniziale deve poter girare per minuti.
 *
 * E' un file PURO, come scala.js: un elenco di note in secondi, senza AudioContext. Lo suona
 * sottofondo.js, e i test lo leggono in Node.
 *
 * Tonalita': Do maggiore, che ha le stesse note della pentatonica minore di La del gioco. Un tocco su un
 * pulsante, sopra la sigla, non stona.
 */

/** Durata di una battuta: quattro tempi a 120 al minuto. */
export const BATTUTA = 2;

/** Do, Sol, La minore, Fa: il basso e le quattro voci, in note MIDI (60 = Do centrale). */
const ACCORDI = {
  do: [48, [60, 64, 67, 72]], sol: [43, [59, 62, 67, 71]], lam: [45, [60, 64, 69, 72]], fa: [41, [60, 65, 69, 72]],
};

/** La melodia di ogni accordo: [tempo, nota]. */
const MELODIA = {
  do: [[0, 76], [0.75, 79], [1.5, 84], [2.5, 83], [3, 79]],
  sol: [[0, 74], [0.75, 79], [1.5, 83], [2.5, 81], [3, 79]],
  lam: [[0, 76], [0.75, 81], [1.5, 84], [2.5, 86], [3, 84]],
  fa: [[0, 84], [0.75, 81], [1.5, 79], [2.5, 77], [3, 79]],
};

/** L'arpeggio: quale voce dell'accordo, a ogni sedicesimo. */
const ARPEGGIO = [0, 2, 1, 3, 2, 1, 3, 2];

/**
 * Due giri uguali di accordi. Nel secondo la melodia tace per due battute: senza quel respiro la stessa
 * frase tornerebbe ogni otto secondi, e dopo un minuto si sente solo quella.
 */
const GIRO = [['lam', 1], ['fa', 1], ['do', 1], ['sol', 1], ['lam', 0], ['fa', 0], ['do', 1], ['sol', 1]];

/** Quanto dura il giro intero, in secondi: alla fine si ricomincia da capo senza stacco. */
export const DURATA = GIRO.length * BATTUTA;

/** Tutte le note della sigla: `{ voce, t, durata, midi, volume }`, in ordine di battuta. */
export function noteDellaSigla() {
  return GIRO.flatMap(([nome, canta], k) => {
    const inizio = k * BATTUTA;
    const [basso, voci] = ACCORDI[nome];
    const suona = (voce, t, durata, midi, volume) => ({ voce, t: inizio + t, durata, midi, volume });
    const note = [voci[0] - 12, voci[1] - 12, voci[2] - 12, voci[1]].map((m) => suona('tappeto', 0, BATTUTA, m, 0.03));
    for (let i = 0; i < 16; i += 1) {
      note.push(suona('marimba', i * 0.125, 0.5, voci[ARPEGGIO[i % 8]] + (i % 4 === 3 ? 12 : 0), i % 2 ? 0.08 : 0.12));
    }
    for (const [t, d] of [[0, 0.34], [0.75, 0.22], [1, 0.3], [1.5, 0.2]]) note.push(suona('basso', t, d, basso - 12, 0.2));
    if (canta) {
      for (const [tempo, m] of MELODIA[nome]) {
        note.push(suona('corda', tempo * 0.5, 0.42, m, 0.1), suona('marimba', tempo * 0.5, 0.6, m, 0.16));
      }
    }
    return note;
  });
}
