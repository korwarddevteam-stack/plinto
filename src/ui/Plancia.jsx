import { forwardRef, useMemo } from 'react';
import { GRID_SIZE, QUADRANT_SIZE } from '../config/rules.js';
import { idx, coloreDi, eBomba, eMasso, eGradino, eMattone, ACQUA, SABBIA, FONTANA, CREPATO, PICCIONE } from '../core/grid.js';
import { Bomba } from './Bomba.jsx';
import { Masso } from './Masso.jsx';
import { Gradino } from './Gradino.jsx';
import { NovitaSullaGriglia, Spettatore, Fontana, Mattone, Piccione } from './Novita.jsx';
import { haNovita, rampa } from '../core/novita.js';
import { ritardoOnda } from '../feel/onda.js';

/**
 * La griglia 9x9.
 *
 * Non contiene logica di gioco: riceve la griglia e la descrizione degli effetti in
 * corso, e disegna. Le linee spesse dei quadranti e il canvas delle particelle sono
 * livelli sovrapposti, cosi' non entrano nel flusso delle celle.
 *
 * `cellRefs` viene riempito con i nodi delle celle: servono al trascinamento per
 * misurare con esattezza dove cade il dito, e alle particelle per sapere da dove partire.
 */
/*
 * GRIGLIA_SENZA_CLICK (collaudo dell'Arena, PO-049): il pezzo si appoggia al `pointerup`, ma
 * dopo un tocco il browser manda ancora un `click`, e Chromium lo assegna al pulsante piu'
 * vicino al dito, non per forza a quello sotto. Appoggiando un pezzo nella riga in fondo il
 * click finiva su «Rimetti a posto il pezzo», 30 px piu' giu' e appena comparso: la mossa si
 * annullava da sola. Misurato a 360x640, livello 286, terza mossa: 6 volte su 6. Nell'Arena
 * la riga in fondo e' quella che si gioca di piu'. La griglia ascolta solo i `pointer`, quindi
 * il click dopo un tocco sulla griglia non serve a nessuno: si annulla il `touchend`.
 * Spento, torna il difetto: caso «tocco sulla riga in fondo» di `npm run annulla` rosso.
 */
export const GRIGLIA_SENZA_CLICK = true;
const fermaIlClick = (e) => { if (e.cancelable) e.preventDefault(); };

/** Dove sta la scia di un gruppo, in caselle: prima riga, prima colonna, quante. */
function posizioneScia({ type, index }) {
  if (type === 'row') return { '--r': index, '--c': 0, '--nr': 1, '--nc': GRID_SIZE };
  if (type === 'col') return { '--r': 0, '--c': index, '--nr': GRID_SIZE, '--nc': 1 };
  const lato = QUADRANT_SIZE;
  const perRiga = GRID_SIZE / lato;
  return {
    '--r': Math.floor(index / perRiga) * lato, '--c': (index % perRiga) * lato, '--nr': lato, '--nc': lato,
  };
}

export const Plancia = forwardRef(function Plancia(
  {
    grid, anteprima, anteprimaColore, anteprimaValida, incandidate,
    appoggiate, esplosioni, celleEsplose, svuotata, intreccio, cursore, pezzoInMano,
    // Le caselle segnate col gesso: dove il gessetto dice di appoggiare.
    segnate,
    // L'Arena: la riga che, completata, diventa un gradino. null fuori dall'Arena.
    rigaDiTurno = null,
    // Le caselle che con questa mossa diventerebbero un gradino.
    inPietra,
    // Le novita' dell'opera, e il passo del loro film che si sta vedendo (solo grafica leggera).
    novita = null, vista = null, disegnaNovita = false,
    cellRefs, canvasRef, onCellPointerUp, t,
  },
  ref,
) {
  const celle = useMemo(() => {
    const out = [];
    const cadute = new Map(vista?.cadute?.map(([da, a]) => [a, da]));
    const ospiti = haNovita(novita, 'spettatori') ? new Set(vista?.ospiti ?? novita.ospiti) : null;
    const disegno = disegnaNovita && haNovita(novita, 'mosaico') ? novita.disegno : null;
    const messe = new Set(novita?.messe); const accese = new Set(novita?.accese);
    const [da, a] = haNovita(novita, 'carro') ? rampa(novita) : [];
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        const i = idx(r, c);
        // Chi ascolta sente la griglia vera, chi guarda vede il passo del film.
        const vero = grid[i];
        const valore = vista ? vista.grid[i] : vero;
        const speciale = valore === ACQUA ? 'acqua' : valore === SABBIA ? 'sabbia' : null;
        const caduta = cadute.get(i);
        const inAnteprima = anteprima?.has(i);
        const daEliminare = incandidate?.has(i);
        const appenaPosata = appoggiate?.has(i);
        const inEsplosione = valore === 0 && esplosioni?.celle.has(i);
        const sottoCursore = cursore && cursore.row === r && cursore.col === c;
        const colore = coloreDi(valore);
        const bomba = eBomba(valore);
        const masso = eMasso(valore);
        const gradino = eGradino(valore);
        const saltata = valore === 0 && celleEsplose?.has(i);

        const classi = ['pl-cella'];
        if (sottoCursore) classi.push('pl-cella--cursore');
        if (inAnteprima) classi.push('pl-cella--anteprima');
        if (inAnteprima && !anteprimaValida) classi.push('pl-cella--vietata');
        if (daEliminare) classi.push('pl-cella--incandidata');
        if (inPietra?.has(i)) classi.push('pl-cella--in-pietra');
        if (segnate?.has(i)) classi.push('pl-cella--segnata');

        out.push(
          <div
            key={i}
            ref={(node) => { if (cellRefs) cellRefs.current[i] = node; }}
            className={classi.join(' ')}
            data-riga={r}
            data-colonna={c}
            role="gridcell"
            aria-label={t
              ? `${t('a11y.cella').replace('{r}', r + 1).replace('{c}', c + 1)}, ${
                vero === 0 ? t('a11y.cellaLibera') : (eMasso(vero) ? t('a11y.cellaMasso')
                  : (eGradino(vero) ? t('a11y.cellaGradino') : vero === ACQUA ? t('a11y.cellaAcqua')
                    : vero === FONTANA ? t('a11y.cellaFontana') : vero === PICCIONE ? t('a11y.cellaPiccione') : eMattone(vero) ? (vero === CREPATO ? t('a11y.cellaCrepato') : t('a11y.cellaMattone'))
                    : vero === SABBIA ? t('a11y.cellaSabbia') : novita?.ospiti?.includes(i) ? t('a11y.cellaSpettatore')
                      : t('a11y.cellaOccupata')))}${
                c === 0 && r === da ? `, ${t('a11y.partenza')}` : c === GRID_SIZE - 1 && r === a ? `, ${t('a11y.arrivo')}` : ''}`
              : undefined}
            onPointerUp={onCellPointerUp ? (e) => onCellPointerUp(e, r, c) : undefined}
          >
            {disegno?.[i] ? <span className={`pl-tessera pl-blocco--${disegno[i]}${messe.has(i) ? ' pl-tessera--messa' : ''}`} aria-hidden="true" /> : null}
            {valore === FONTANA ? <div className="pl-blocco pl-blocco--cosa"><Fontana accesa={accese.has(i)} /></div> : null}
            {eMattone(valore) ? <div className="pl-blocco pl-blocco--cosa"><Mattone crepato={valore === CREPATO} /></div> : null}
            {valore === PICCIONE ? <div className="pl-blocco pl-blocco--cosa"><Piccione /></div> : null}
            {/* Il masso della Torre non ha colore (`coloreDi` da' zero), quindi non puo'
                passare dal ramo dei blocchi: avrebbe la classe di un colore che non c'e'
                e nessun fondo. Ha un disegno suo, grigio e scolpito, che si distingue dai
                sei colori anche per forma e non solo per tinta. */}
            {masso ? (
              <div className="pl-blocco pl-blocco--masso"><Masso /></div>
            ) : null}
            {gradino ? (
              <div className="pl-blocco pl-blocco--gradino"><Gradino /></div>
            ) : null}
            {speciale ? <div className={`pl-blocco pl-blocco--${speciale}`} /> : null}
            {colore !== 0 ? (
              <div
                className={`pl-blocco pl-blocco--${colore} ${appenaPosata ? 'pl-blocco--posato' : ''}${caduta !== undefined ? ' pl-blocco--caduto' : ''}`}
                style={caduta !== undefined ? { '--dx': (caduta % GRID_SIZE) - c, '--dy': Math.floor(caduta / GRID_SIZE) - r } : undefined}
              >
                {bomba ? <Bomba /> : null}
                {disegnaNovita && ospiti?.has(i) ? <Spettatore /> : null}
              </div>
            ) : null}
            {valore === 0 && inAnteprima ? (
              <div className={`pl-blocco pl-blocco--${anteprimaColore}`} />
            ) : null}
            {/* Il blocco che sta sparendo viene ridisegnato per una frazione di secondo
                dopo essere gia' uscito dallo stato: senza, l'eliminazione sarebbe uno
                scatto e la mossa piu' soddisfacente del gioco passerebbe inosservata. */}
            {inEsplosione ? (
              <div
                className={[
                  'pl-blocco', 'pl-blocco--esploso',
                  saltata ? 'pl-blocco--saltato' : '',
                  // La Tinta e' scattata: il blocco se ne va con un alone del proprio
                  // colore invece di sbiancare e basta. Succede una eliminazione su
                  // dieci, quindi si nota senza diventare rumore.
                  esplosioni.tinta ? 'pl-blocco--tinta' : '',
                ].filter(Boolean).join(' ')}
                style={{ '--esploso': esplosioni.colore, '--ritardo': `${ritardoOnda(i, esplosioni.origine)}ms` }}
              />
            ) : null}
          </div>,
        );
      }
    }
    return out;
  }, [grid, segnate, inPietra, anteprima, anteprimaColore, anteprimaValida, incandidate, appoggiate, esplosioni,
      celleEsplose, cursore, cellRefs, onCellPointerUp, t, novita, vista, disegnaNovita]);

  return (
    <div
      className={`pl-plancia${intreccio ? ' pl-plancia--scossa' : ''}`}
      ref={ref}
      role="grid"
      aria-label="PLINTO"
      data-in-mano={pezzoInMano ? 'si' : 'no'}
      onTouchEnd={GRIGLIA_SENZA_CLICK ? fermaIlClick : undefined}
    >
      {/* La scacchiera dei quadranti sta PRIMA delle celle, e non e' un dettaglio:
          le celle sono `position: relative`, quindi fra elementi posizionati decide
          l'ordine nel DOM. Messa qui resta SOTTO le caselle -- che hanno un fondo
          semitrasparente e la lasciano trasparire -- e sotto i blocchi, che sono opachi:
          cambia il colore del vuoto e non tocca il contrasto dei pezzi. */}
      <div className="pl-plancia__scacchi" aria-hidden="true" />
      {celle}
      <div className="pl-plancia__quadranti" />
      {novita && disegnaNovita ? <NovitaSullaGriglia novita={novita} vista={vista} /> : null}
      {rigaDiTurno !== null ? (
        <div className="pl-riga-di-turno" style={{ '--r': rigaDiTurno }} aria-hidden="true" />
      ) : null}
      {/* Il lampo dello svuotamento. E' un elemento a se' e non uno sfondo della
          plancia perche' deve stare SOPRA le caselle e sotto le particelle, e perche'
          rimontandolo a ogni svuotamento l'animazione riparte davvero: una classe
          rimessa sullo stesso nodo, in CSS, non fa ripartire niente. */}
      {svuotata ? <div key={svuotata} className="pl-plancia__lampo" aria-hidden="true" /> : null}
      <canvas className="pl-plancia__particelle" ref={canvasRef} aria-hidden="true" />
      {/* Le scie: una striscia di luce che corre lungo ogni riga o colonna chiusa, un
          lampo dal centro per ogni quadrante. La posizione si calcola qui, in caselle,
          e non in CSS con mod()/round(): i browser un po' vecchi non li conoscono. */}
      {esplosioni?.gruppi?.map((g) => (
        <div
          key={`${g.type}${g.index}`}
          aria-hidden="true"
          className={`pl-scia pl-scia--${g.type}`}
          style={{ '--colore': esplosioni.colore, ...posizioneScia(g) }}
        />
      ))}
      {/* L'Intreccio: due o piu' gruppi con una mossa. Nascosto ai lettori di schermo,
          che i punti della mossa li sentono gia' dall'annuncio. */}
      {intreccio ? (
        <div key={intreccio.chiave} className="pl-colpo" aria-hidden="true">
          <span className="pl-colpo__testo">{t('plancia.intreccio')}</span>
          <span className="pl-colpo__per">{`\u00d7${intreccio.n}!`}</span>
        </div>
      ) : null}
    </div>
  );
});
