/**
 * LA SIGLA IN SOTTOFONDO NELLA SCHERMATA INIZIALE (PO-100).
 *
 * SI SUONA UNA VOLTA, POI SI RIPETE. Un giro sono piu' di duecento note: accenderle dal vivo a ogni giro
 * terrebbe occupato il telefono proprio mentre disegna la citta' in 3D. Il giro si calcola una volta sola
 * in un OfflineAudioContext, fuori dal filo che disegna, e poi si ripete da un blocco di memoria.
 *
 * QUANDO SUONA. Solo se qualcuno l'ha chiesta (`accendi`), l'audio e' acceso, e c'e' gia' stato un tocco:
 * prima, i browser non fanno uscire suoni, e partire da soli sarebbe comunque scorretto. In secondo piano
 * tace da sola, perche' suoni.js sospende l'intero contesto.
 */

import { contestoAcceso, sbloccaAudio } from './suoni.js';
import { frequenzaDiSemitoni } from './scala.js';
import { noteDellaSigla, DURATA } from './sigla.js';

/** Sotto i suoni del gioco: un tocco su un pulsante si deve sentire sopra la musica. */
const VOLUME = 0.2;
const ENTRATA = 1.2;
const USCITA = 0.4;
/**
 * Campioni al secondo del giro. La nota piu' acuta sta sotto i 5 kHz: a 24.000 non si perde niente, e
 * rispetto ai 48.000 dell'uscita il calcolo e la memoria (1,5 MB) sono la meta'.
 */
const FREQUENZA = 24000;
/** Quanto aspettare che l'ultima nota si spenga: la coda si somma all'inizio del giro. */
const CODA = 1;

let voluta = false;
let inCorso = null; // { sorgente, volume }
let giro = null; // la promessa del giro calcolato

/** Una voce: oscillatori, un eventuale filtro, un inviluppo. */
function suona(c, { voce, t, durata, midi, volume }) {
  const f = frequenzaDiSemitoni(midi - 69);
  const parziale = (forma, freq, v, picchiata, stonato = 0, taglio = 0) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = forma;
    o.frequency.value = freq;
    o.detune.value = stonato;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + (picchiata ? 0.004 : 0.06));
    if (picchiata) g.gain.setTargetAtTime(0.0001, t + 0.004, 1 / picchiata);
    else g.gain.setValueAtTime(v, t + durata - 0.12);
    g.gain.linearRampToValueAtTime(0.0001, t + durata);
    if (taglio) {
      const filtro = c.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = taglio;
      o.connect(filtro).connect(g);
    } else o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + durata + 0.02);
  };
  if (voce === 'marimba') {
    parziale('sine', f, volume, 6);
    parziale('sine', f * 4, volume * 0.35, 18);
  } else if (voce === 'corda') {
    parziale('sawtooth', f, volume, 9, 0, 3400);
    parziale('sawtooth', f, volume, 9, 10, 3400);
  } else if (voce === 'basso') {
    parziale('sine', f, volume, 3);
    parziale('sawtooth', f, volume * 0.35, 5, 0, 600);
  } else {
    parziale('sawtooth', f, volume, 0, -8, 1500);
    parziale('sawtooth', f, volume, 0, 8, 1500);
  }
}

/** Il giro pronto da ripetere. La coda dell'ultima nota finisce sull'inizio: il ritorno non si sente. */
export async function calcolaIlGiro(frequenza = FREQUENZA) {
  const lungo = Math.round(DURATA * frequenza);
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const c = new Offline(1, lungo + Math.round(CODA * frequenza), frequenza);
  noteDellaSigla().forEach((n) => suona(c, n));
  const intero = (await c.startRendering()).getChannelData(0);
  const giroFinito = c.createBuffer(1, lungo, frequenza);
  const dati = giroFinito.getChannelData(0);
  let massimo = 0.0001;
  for (let i = 0; i < lungo; i += 1) {
    dati[i] = intero[i] + (i + lungo < intero.length ? intero[i + lungo] : 0);
    massimo = Math.max(massimo, Math.abs(dati[i]));
  }
  for (let i = 0; i < lungo; i += 1) dati[i] /= massimo;
  return giroFinito;
}

/** Prova a partire. Se manca il tocco, o nel frattempo non la vuole piu' nessuno, non fa niente. */
async function prova() {
  const uscita = contestoAcceso();
  if (!voluta || inCorso || !uscita) return;
  try {
    giro ??= calcolaIlGiro();
    const buffer = await giro;
    // Il calcolo dura un attimo, e in quell'attimo il giocatore puo' essere gia' entrato in un livello.
    if (!voluta || inCorso) return;
    const { ctx, master } = uscita;
    const sorgente = ctx.createBufferSource();
    const volume = ctx.createGain();
    sorgente.buffer = buffer;
    sorgente.loop = true;
    volume.gain.setValueAtTime(0.0001, ctx.currentTime);
    volume.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + ENTRATA);
    sorgente.connect(volume).connect(master);
    sorgente.start();
    inCorso = { sorgente, volume, ctx };
    ascolta(false);
  } catch {
    giro = null; // Senza sigla si gioca lo stesso.
  }
}

/** Il primo tocco (o tasto) sblocca l'audio, e la sigla parte da li'. */
async function alTocco() {
  await sbloccaAudio();
  prova();
}
let inAscolto = false;
function ascolta(si) {
  if (si === inAscolto) return;
  inAscolto = si;
  // `pointerup` e non `pointerdown`: col dito e' quello il gesto che i browser accettano.
  for (const evento of ['pointerup', 'keydown']) {
    if (si) window.addEventListener(evento, alTocco); else window.removeEventListener(evento, alTocco);
  }
}

/** La sigla si vuole sentire: parte subito se l'audio e' gia' sbloccato, altrimenti al primo tocco. */
export function accendiSottofondo() {
  voluta = true;
  if (inCorso) return;
  ascolta(true);
  prova();
}

/** Si esce dalla schermata iniziale, o la musica e' stata spenta: sfuma in mezzo secondo scarso. */
export function spegniSottofondo() {
  voluta = false;
  ascolta(false);
  if (!inCorso) return;
  const { sorgente, volume, ctx } = inCorso;
  inCorso = null;
  const ora = ctx.currentTime;
  volume.gain.cancelScheduledValues(ora);
  volume.gain.setValueAtTime(volume.gain.value, ora);
  volume.gain.linearRampToValueAtTime(0.0001, ora + USCITA);
  sorgente.stop(ora + USCITA + 0.05);
  sorgente.onended = () => { try { sorgente.disconnect(); volume.disconnect(); } catch { /* gia' scollegati */ } };
}
