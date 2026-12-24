/** La prova giocabile delle novita' (PO-059): si sceglie una novita', si giocano tre livelli. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles/app.css';
import '../../src/styles/finiture.css';
import '../../src/styles/animazioni.css';
import '../../src/styles/mondi.css';
import '../../src/styles/tre.css';
import '../../src/styles/cantiere.css';
import './prova.css';
import { SchermoGioco } from '../../src/ui/SchermoGioco.jsx';
import { Telaio } from '../../src/ui/Telaio.jsx';
import { Plinto } from '../../src/ui/Plinto.jsx';
import { vuole3D } from '../../src/ui/tre/supporto.js';
import { alGuasto } from '../../src/ui/Tre.jsx';
import { traduttore } from '../../src/i18n/index.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { deadPieces, handHasMove } from '../../src/core/engine.js';
import { gradiniPosati } from '../../src/core/grid.js';
import { haNovita, tempiDelFilm, POSTI_PER_GRADINO } from '../../src/core/novita.js';
import { useAnnulla } from '../../src/state/useAnnulla.js';
import { suonoEliminazione, suonoGrandeCombo, suonoBottone, sbloccaAudio } from '../../src/audio/suoni.js';
import { vibraEliminazione } from '../../src/feel/vibrazione.js';
import { PROPOSTE } from './livelli.js';
import { NOMI, OBIETTIVI, OPERE, COLPI } from './testi.js';

const base = traduttore('it');
const t = (chiave, dati) => {
  const m = /^quadri\.obiettivi\.(\w+)$/.exec(chiave);
  return (m && OBIETTIVI[m[1]]) || base(chiave, dati);
};
document.documentElement.classList.add('pl-a-capo');

const fra = (n) => (n === 1 ? 'alla prossima mossa' : `fra ${n} mosse`);
/** La riga sopra la griglia: a che punto e' la novita'. */
function cartello(p) {
  const n = p.novita;
  if (haNovita(n, 'carro')) return 'Unisci le due caselle arancioni con i blocchi';
  if (haNovita(n, 'crollo')) return 'Chiudi qualcosa: tutti i blocchi cadono';
  if (haNovita(n, 'spettatori')) {
    const liberi = gradiniPosati(p.grid) * POSTI_PER_GRADINO - n.seduti;
    return liberi > 0 ? `Posti liberi: ${liberi}` : 'Nessun posto: costruisci un gradino';
  }
  if (haNovita(n, 'fiume')) return `Il fiume sale ${fra(n.fra)}`;
  if (haNovita(n, 'vento')) return `${n.verso > 0 ? '➜ Vento verso destra' : '⬅ Vento verso sinistra'} ${fra(n.fra)}`;
  return `Arriva la sabbia ${fra(n.fra)}`;
}

/** I blocchi di partenza a colori misti: tutti uguali sembravano un muro solo. */
function inizia(quadro) {
  const p = iniziaQuadro(quadro);
  return { ...p, grid: p.grid.map((v, i) => (v >= 1 && v <= 6 ? 1 + ((Math.floor(i / 9) * 2 + Math.floor((i % 9) / 2) * 5) % 6) : v)) };
}

function Scelta({ onApri, fatti }) {
  return (
    <div className="pl-screen prova"><div className="pl-scroll">
      <header className="prova__testa"><Plinto dimensione={76} className="pl-plinto--vivo" />
        <div><h1>Un gioco nuovo per ogni opera</h1><p>Prova le due idee, poi dimmi quale vuoi. Tre livelli l'una, dal facile al difficile.</p></div></header>
      {[['regole', 'A', 'Ogni opera si gioca in un modo diverso', 'Consigliata'], ['imprevisti', 'B', 'Il cantiere si ribella']].map(([id, lettera, titolo, segno]) => (
        <section key={id} className="prova__gruppo">
          <h2><b>{lettera}</b> {titolo}{segno ? <i>{segno}</i> : null}</h2>
          {PROPOSTE[id].map((g) => (
            <button type="button" key={g.id} className="prova__carta" data-id={g.id} onClick={() => onApri(g, Math.min(2, fatti[g.id] ?? 0))}>
              <small>{OPERE[g.opera]}</small><strong>{NOMI[g.id].nome}</strong><span>{NOMI[g.id].breve}</span>
              <em>{fatti[g.id] ? `${fatti[g.id]} di 3 superati` : 'Prova'}</em>
            </button>
          ))}
        </section>
      ))}
      <section className="prova__gruppo"><h2><b>C</b> La squadra del cantiere</h2>
        <p className="prova__testo">Questa non si prova qui: è solo descritta. Ogni opera ha un operaio che ti aiuta. Si carica quando chiudi righe, colonne e quadranti, e quando è carico scegli tu dove farlo lavorare. Nel Ponte il carpentiere riempie i buchi di una riga. Nella Torre la gruista sposta un blocco. Nell'Arena lo scalpellino spezza una casella e quelle intorno.</p></section>
    </div></div>
  );
}

function Apertura({ gruppo, quale, onVia, onIndietro }) {
  const n = NOMI[gruppo.id];
  return (
    <div className="pl-screen prova"><div className="pl-scroll">
      <p className="prova__opera">{OPERE[gruppo.opera]} · prova {quale + 1} di 3</p>
      <h1 className="prova__nome">{n.nome}</h1>
      <div className="prova__plinto"><Plinto dimensione={96} className="pl-plinto--vivo" /></div>
      <ol className="prova__regole">{n.regole.map((r) => <li key={r}>{r}</li>)}</ol>
    </div>
      <div className="prova__azioni">
        <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={onVia}>Gioca</button>
        <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={onIndietro}>Tutte le prove</button>
      </div></div>
  );
}

function Partita({ gruppo, quale, onFine, onEsci }) {
  const quadro = gruppo.livelli[quale];
  const [partita, setPartita] = useState(() => inizia(quadro));
  const [colpo, setColpo] = useState(null);
  const [esito, setEsito] = useState(null);
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);
  const stato = useMemo(() => statoQuadro(quadro, partita), [quadro, partita]);
  const visto = useRef(null);
  useEffect(() => { window.partitaDiProva = partita; }, [partita]);   // lo legge gioca.mjs
  const morti = useMemo(() => (handHasMove(partita.grid, partita.hand) || partita.status === 'over' ? deadPieces(partita) : []), [partita]);

  useEffect(() => {
    const m = partita.lastMove;
    if (!m || visto.current === m) return undefined;
    visto.current = m;
    const { quando, fine } = tempiDelFilm(m.film, m.groups.length > 0);
    const attese = [];
    m.film.forEach((p, k) => attese.push(setTimeout(() => {
      const testo = COLPI[p.tipo]?.(p);
      if (testo) setColpo({ chiave: `${m.moveNumber}-${k}`, testo });
      if (p.tipo === 'chiude') { suonoEliminazione(Math.min(4, p.gruppi.length + p.volta), 3 + p.volta); vibraEliminazione(2); }
      if (p.tipo === 'carro' || (p.tipo === 'siedono' && p.siedono.length)) suonoGrandeCombo(4);
    }, quando[k])));
    attese.push(setTimeout(() => setColpo(null), fine + 900));
    return () => attese.forEach(clearTimeout);
  }, [partita]);

  useEffect(() => {
    if (!stato.finito) { setEsito(null); return undefined; }
    const m = partita.lastMove;
    const x = setTimeout(() => { setEsito(stato); if (stato.completato) suonoGrandeCombo(8); }, tempiDelFilm(m?.film ?? [], true).fine + 700);
    return () => clearTimeout(x);
  }, [stato, partita]);

  return (
    <>
      <SchermoGioco
        partita={partita} record={{ best: 0 }} pezziMorti={morti} animazioni t={t}
        onGioca={(h, r, c) => { sbloccaAudio(); setPartita((p) => giocaNelQuadro(quadro, p, h, r, c)); }}
        onMenu={onEsci} quadro={quadro} statoQuadro={stato} cartello={cartello(partita)}
        siPuoAnnullare={siPuoAnnullare && !stato.finito} onAnnulla={annulla} coperto={Boolean(esito)}
      />
      {colpo ? <p key={colpo.chiave} className="prova__colpo" aria-live="polite">{colpo.testo}</p> : null}
      {esito ? (
        <div className="prova__velo" role="dialog" aria-modal="true"><div className="prova__esito">
          <Plinto dimensione={90} espressione={esito.completato ? 'contento' : 'normale'} className="pl-plinto--vivo" />
          <h2>{esito.completato ? 'Livello superato!' : esito.motivo === 'mosse' ? 'Hai finito le mosse.' : 'Nessun pezzo entra più.'}</h2>
          {esito.completato && quale < 2 ? <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={() => onFine(true)}>Il prossimo</button> : null}
          {esito.completato ? null : <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={() => setPartita(inizia(quadro))}>Riprova</button>}
          {!esito.completato && quale < 2 ? <button type="button" className="pl-btn pl-btn--largo" onClick={() => onFine(false)}>Salta al prossimo</button> : null}
          <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={() => { if (esito.completato) onFine(true, true); else onEsci(); }}>Tutte le prove</button>
        </div></div>
      ) : null}
    </>
  );
}

function Prova() {
  const [dove, setDove] = useState(null);
  const [fatti, setFatti] = useState({});
  const [tre, setTre] = useState(() => vuole3D('3d'));
  useEffect(() => { alGuasto((perche) => { if (perche !== 'lento') setTre(false); }); }, []);
  if (!tre) return <p className="prova__guasto">Questa prova ha bisogno della grafica in 3D, e su questo dispositivo non parte. Prova a chiudere e riaprire la pagina.</p>;
  const opera = dove?.gruppo.opera ?? 'ponte';
  const avanti = (vinto, esci) => {
    if (vinto) setFatti((f) => ({ ...f, [dove.gruppo.id]: Math.max(f[dove.gruppo.id] ?? 0, dove.quale + 1) }));
    setDove(esci ? null : { ...dove, quale: dove.quale + 1, gioca: false });
  };
  return (
    <Telaio opera={opera} superati={60} totale={100} tre>
      {!dove ? <Scelta fatti={fatti} onApri={(gruppo, quale) => { sbloccaAudio(); suonoBottone(); setDove({ gruppo, quale, gioca: false }); }} />
        : !dove.gioca ? <Apertura {...dove} onVia={() => setDove({ ...dove, gioca: true })} onIndietro={() => setDove(null)} />
          : <Partita key={`${dove.gruppo.id}${dove.quale}`} {...dove} onFine={avanti} onEsci={() => setDove(null)} />}
    </Telaio>
  );
}
createRoot(document.getElementById('root')).render(<Prova />);
