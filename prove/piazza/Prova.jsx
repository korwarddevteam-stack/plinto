/** La prova giocabile della Piazza (PO-092): quattro regole candidate, tre livelli l'una. Non fa parte del gioco. */
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles/app.css';
import '../../src/styles/finiture.css';
import '../../src/styles/animazioni.css';
import '../../src/styles/mondi.css';
import '../../src/styles/tre.css';
import '../../src/styles/cantiere.css';
import '../../src/styles/cantiere-pagine.css';
import '../../src/styles/novita.css';
import './prova.css';
import { SchermoGioco } from '../../src/ui/SchermoGioco.jsx';
import { AperturaQuadro } from '../../src/ui/schermate/AperturaQuadro.jsx';
import { Esempio } from '../../src/ui/Esempio.jsx';
import { Telaio } from '../../src/ui/Telaio.jsx';
import { Plinto } from '../../src/ui/Plinto.jsx';
import { vuole3D } from '../../src/ui/tre/supporto.js';
import { alGuasto } from '../../src/ui/Tre.jsx';
import { traduttore } from '../../src/i18n/index.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { deadPieces, handHasMove } from '../../src/core/engine.js';
import { durataDelFilm } from '../../src/feel/useFilm.js';
import { useAnnulla } from '../../src/state/useAnnulla.js';
import { suonoGrandeCombo, suonoBottone, sbloccaAudio } from '../../src/audio/suoni.js';
import { GRUPPI } from './livelli.js';
import { NOMI, TESTI } from './testi.js';

const base = traduttore('it');
const t = (chiave, dati) => {
  if (!(chiave in TESTI)) return base(chiave, dati);
  return Object.entries(dati ?? {}).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), TESTI[chiave]);
};
document.documentElement.classList.add('pl-a-capo');
const CHIAVE = 'plinto:prova-piazza';
const FIGURA = { mosaico: 'tessere' };

function Scelta({ onApri, fatti }) {
  return (
    <div className="pl-screen prova"><div className="pl-scroll">
      <header className="prova__testa"><Plinto dimensione={76} className="pl-plinto--vivo" />
        <div><h1>Le regole della Piazza</h1><p>Provale tutte e quattro, poi dimmi quali due ti piacciono di più. Tre livelli l'una, dal facile al difficile.</p></div></header>
      <section className="prova__gruppo">
        {GRUPPI.map((g) => (
          <button type="button" key={g.id} className="prova__carta" data-id={g.id} onClick={() => onApri(g, Math.min(2, fatti[g.id] ?? 0))}>
            <strong>{NOMI[g.id].nome}</strong><span>{NOMI[g.id].breve}</span>
            <em>{fatti[g.id] ? `${fatti[g.id]} di 3 superati` : 'Prova'}</em>
            <div className="prova__figura"><Esempio tipo={FIGURA[g.id] ?? g.id} /></div>
          </button>
        ))}
        <p className="prova__testo">È solo una prova delle regole: lo sfondo è ancora quello dell'Arena, la Piazza si disegna dopo la tua scelta. Il gioco vero e i tuoi livelli non cambiano.</p>
      </section>
    </div></div>
  );
}

function Partita({ gruppo, quale, onFine, onEsci }) {
  const quadro = gruppo.livelli[quale];
  const [partita, setPartita] = useState(() => iniziaQuadro(quadro));
  const [esito, setEsito] = useState(null);
  const { siPuoAnnullare, annulla } = useAnnulla(partita, setPartita);
  const stato = useMemo(() => statoQuadro(quadro, partita), [quadro, partita]);
  useEffect(() => { window.partitaDiProva = partita; }, [partita]);   // lo legge gioca.mjs
  const morti = useMemo(() => (handHasMove(partita.grid, partita.hand) || partita.status === 'over' ? deadPieces(partita) : []), [partita]);
  useEffect(() => {
    if (!stato.finito) { setEsito(null); return undefined; }
    const x = setTimeout(() => { setEsito(stato); if (stato.completato) suonoGrandeCombo(8); }, durataDelFilm(partita.lastMove) + 900);
    return () => clearTimeout(x);
  }, [stato, partita]);

  return (
    <>
      <SchermoGioco
        partita={partita} record={{ best: 0 }} pezziMorti={morti} animazioni t={t}
        onGioca={(h, r, c) => { sbloccaAudio(); setPartita((p) => giocaNelQuadro(quadro, p, h, r, c)); }}
        onMenu={onEsci} quadro={quadro} statoQuadro={stato}
        siPuoAnnullare={siPuoAnnullare && !stato.finito} onAnnulla={annulla} coperto={Boolean(esito)}
      />
      {esito ? (
        <div className="prova__velo" role="dialog" aria-modal="true"><div className="prova__esito">
          <Plinto dimensione={90} espressione={esito.completato ? 'contento' : 'normale'} className="pl-plinto--vivo" />
          <h2>{esito.completato ? 'Livello superato!' : esito.motivo === 'mosse' ? 'Hai finito le mosse.' : 'Nessun pezzo entra più.'}</h2>
          {esito.completato && quale < 2 ? <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={() => onFine(true)}>Il prossimo</button> : null}
          {esito.completato ? null : <button type="button" className="pl-btn pl-btn--primario pl-btn--largo" onClick={() => setPartita(iniziaQuadro(quadro))}>Riprova</button>}
          {!esito.completato && quale < 2 ? <button type="button" className="pl-btn pl-btn--largo" onClick={() => onFine(false)}>Salta al prossimo</button> : null}
          <button type="button" className="pl-btn pl-btn--fantasma pl-btn--largo" onClick={() => { if (esito.completato) onFine(true, true); else onEsci(); }}>Tutte le prove</button>
        </div></div>
      ) : null}
    </>
  );
}

function Prova() {
  const [dove, setDove] = useState(null);
  const [fatti, setFatti] = useState(() => { try { return JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { return {}; } });
  // `?leggera` prova la grafica leggera, che serve anche ai telefoni dove il 3D non parte.
  const [tre, setTre] = useState(() => !window.location.search.includes('leggera') && vuole3D('3d'));
  useEffect(() => { alGuasto((perche) => { if (perche !== 'lento') setTre(false); }); }, []);
  const avanti = (vinto, esci) => {
    if (vinto) setFatti((f) => {
      const nuovi = { ...f, [dove.gruppo.id]: Math.max(f[dove.gruppo.id] ?? 0, dove.quale + 1) };
      localStorage.setItem(CHIAVE, JSON.stringify(nuovi));
      return nuovi;
    });
    setDove(esci ? null : { ...dove, quale: dove.quale + 1, gioca: false });
  };
  return (
    <Telaio opera="arena" superati={100} totale={100} tre={tre}>
      {!dove ? <Scelta fatti={fatti} onApri={(gruppo, quale) => { sbloccaAudio(); suonoBottone(); setDove({ gruppo, quale, gioca: false }); }} />
        : !dove.gioca ? <AperturaQuadro quadro={dove.gruppo.livelli[dove.quale]} onGioca={() => setDove({ ...dove, gioca: true })} onElenco={() => setDove(null)} t={t} />
          : <Partita key={`${dove.gruppo.id}${dove.quale}`} {...dove} onFine={avanti} onEsci={() => setDove(null)} />}
    </Telaio>
  );
}
createRoot(document.getElementById('root')).render(<Prova />);
