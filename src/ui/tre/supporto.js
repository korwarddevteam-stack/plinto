/**
 * Il 3D c'e' o non c'e': la decisione, senza caricare niente (PO-054).
 *
 * TRE_DIMENSIONI spento: il gioco e' quello della 1.24.0 ovunque, e `npm run e2e-tre` e' rosso.
 *
 * TRE STRADE portano alla grafica leggera, che resta il gioco intero e non un ripiego monco:
 *  - il giocatore la sceglie nelle impostazioni;
 *  - il telefono non ha una scheda grafica vera (`failIfMajorPerformanceCaveat`): disegnare
 *    in 3D col processore vuol dire pochi fotogrammi al secondo e batteria che scende. E'
 *    anche il caso di un browser di prova senza GPU, quindi le prove di sempre continuano a
 *    provare la grafica leggera, e il 3D ha la sua (`tests/e2e/tre.mjs`, che lo chiede);
 *  - il 3D parte ma non sta dietro al dito: lo misura `palcoscenico.js` mentre si gioca, e
 *    lo si ricorda, per non farlo riscoprire al giocatore a ogni apertura.
 */
import { createContext, useContext } from 'react';
import { read, write } from '../../persistence/storage.js';

export const TRE_DIMENSIONI = true;

export const GRAFICHE = ['auto', '3d', 'leggera'];

/** Chi disegna in 3D lo legge da qui: App lo decide una volta per tutti. */
export const Grafica3D = createContext(false);
export const useGrafica3D = () => useContext(Grafica3D);

const LENTA = 'grafica-lenta';

const COL_PROCESSORE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

let esitoProva = null;
/** C'e' una scheda grafica capace? Si prova una volta sola: il contesto costa. */
function schedaCapace(anchePiano) {
  const quale = anchePiano ? 'piano' : 'capace';
  esitoProva ??= {};
  if (esitoProva[quale] === undefined) {
    try {
      const gl = document.createElement('canvas')
        .getContext('webgl2', { failIfMajorPerformanceCaveat: !anchePiano });
      // Alcuni browser non ammettono il disegno col processore: lo tradisce il nome.
      const chi = gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) ?? '';
      esitoProva[quale] = Boolean(gl) && (anchePiano || !COL_PROCESSORE.test(chi));
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      esitoProva[quale] = false;
    }
  }
  return esitoProva[quale];
}

/** @param {'auto'|'3d'|'leggera'} scelta l'impostazione del giocatore */
export function vuole3D(scelta) {
  if (!TRE_DIMENSIONI || scelta === 'leggera') return false;
  // Chi sceglie «In 3D» di persona lo ottiene anche su un telefono lento: e' una scelta sua.
  if (scelta === '3d') return schedaCapace(true);
  return !read(LENTA, false) && schedaCapace(false);
}

export function ricordaLenta() { write(LENTA, true); }
