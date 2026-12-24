/**
 * Le icone delle voci di menu della home (cinque; sei nell'app del Play Store, con
 * «Recensisci», e nel browser di Android, con «Scarica l'app»).
 *
 * PERCHE' ESISTONO. Le voci erano cinque etichette di solo testo dentro una riga che
 * andava a capo: due, due, e "Info" spaiata in mezzo. Il blocco si leggeva come un
 * elenco non finito, e senza nessun appiglio per l'occhio bisognava rileggerle tutte per
 * trovare quella giusta. Un simbolo accanto alla parola si riconosce prima di leggerla,
 * ed e' il motivo per cui ci sono.
 *
 * Stesso disegno delle icone degli attrezzi -- 24 di lato, tratto 1.8, `currentColor` --
 * perche' due grammatiche grafiche nella stessa app si notano subito e non aggiungono
 * niente.
 */
import { useGrafica3D } from './tre/supporto.js';
import { IconaCantiere } from './IconeCantiere.jsx';

const COMUNI = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

/** Come si gioca: un libretto aperto. */
function IconaAiutoAFilo() {
  return (
    <svg {...COMUNI}>
      <path d="M3.5 5.5h6a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2h-6.5z" />
      <path d="M20.5 5.5h-6A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6.5z" />
    </svg>
  );
}

/** Statistiche: tre colonne di altezza diversa. */
function IconaStatisticheAFilo() {
  return (
    <svg {...COMUNI}>
      <path d="M5 19.5v-6" />
      <path d="M12 19.5v-11" />
      <path d="M19 19.5v-8" />
    </svg>
  );
}

/** Profilo di gioco: la mappa degli appoggi, cioe' una griglia con una casella accesa. */
function IconaProfiloAFilo() {
  return (
    <svg {...COMUNI}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 9.5h16M4 14.5h16M9.5 4v16M14.5 4v16" strokeWidth="1.1" />
      <rect x="9.9" y="9.9" width="4.2" height="4.2" rx="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Impostazioni: due cursori. */
function IconaImpostazioniAFilo() {
  return (
    <svg {...COMUNI}>
      <path d="M4 8.5h16M4 15.5h16" />
      <circle cx="9" cy="8.5" r="2.2" />
      <circle cx="15" cy="15.5" r="2.2" />
    </svg>
  );
}

/** Info: la i nel cerchio. */
function IconaInfoAFilo() {
  return (
    <svg {...COMUNI}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 11v5.2" />
      <path d="M12 7.9v.1" strokeWidth="2.4" />
    </svg>
  );
}

/** Recensisci: un cuore (scelto dal proprietario al posto della stella). */
function IconaCuoreAFilo() {
  return (
    <svg {...COMUNI}>
      <path d="M12 19.5s-7.2-4.4-7.2-9.6A4 4 0 0 1 12 7.6a4 4 0 0 1 7.2 2.3c0 5.2-7.2 9.6-7.2 9.6z" />
    </svg>
  );
}

/** Scarica l'app: la freccia verso il basso sul vassoio. */
function IconaScaricaAFilo() {
  return (
    <svg {...COMUNI}>
      <path d="M12 4.5v10" />
      <path d="M7.8 10.6 12 14.8l4.2-4.2" />
      <path d="M5 16.5v2.2h14v-2.2" />
    </svg>
  );
}

/** In 3D le stesse voci hanno il disegno a colori: qui si sceglie quale dei due. */
function colorata(nome, AFilo) {
  return function IconaDelMenu() {
    return useGrafica3D() ? <IconaCantiere nome={nome} /> : <AFilo />;
  };
}
export const IconaAiuto = colorata('aiuto', IconaAiutoAFilo);
export const IconaStatistiche = colorata('statistiche', IconaStatisticheAFilo);
export const IconaProfilo = colorata('profilo', IconaProfiloAFilo);
export const IconaImpostazioni = colorata('impostazioni', IconaImpostazioniAFilo);
export const IconaInfo = colorata('info', IconaInfoAFilo);
export const IconaCuore = colorata('cuore', IconaCuoreAFilo);
export const IconaScarica = colorata('scarica', IconaScaricaAFilo);
