/**
 * PROVA DEGLI STILI (PO-054, 24 dicembre 2026). Il PO sulla prima prova in 3D: «Va fluido, ma
 * non vedo una nuova era». Tre facce del gioco davvero diverse, da confrontare sulla stessa
 * partita. Scelta una, le altre due e questo selettore si tolgono.
 *
 * PROVA_STILI spento (cosi' sta nel gioco): non cambia niente. Lo accende solo la copia di
 * prova che si manda al PO.
 */
import { createContext, useContext } from 'react';
import { read, write } from '../../persistence/storage.js';

export const PROVA_STILI = false;
export const STILI = ['cantiere', 'plinti', 'gemme'];
export const NOMI = { cantiere: 'Cantiere', plinti: 'Plinti', gemme: 'Gemme' };

export const Stile = createContext(null);
export const useStile = () => useContext(Stile);

export const stileSalvato = () => (PROVA_STILI ? read('stile-prova', STILI[0]) : null);
export const ricordaStile = (s) => write('stile-prova', s);
