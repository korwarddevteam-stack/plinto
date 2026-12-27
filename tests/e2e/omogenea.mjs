/**
 * La grafica e' la stessa in tutte le schermate (PO-061): src/styles/cantiere.css.
 *
 * PERCHE' ESISTE. La 2.0.0 ha rifatto la partita e la home nello stile Cantiere, e il
 * proprietario ha aperto gli attrezzi: un pannello bianco liscio con le icone a filo, di un altro
 * gioco. Una schermata dimenticata non rompe niente, quindi nessuna prova la vedeva. Questa apre
 * ogni schermata e ogni finestra e chiede tre cose:
 *  1. ogni riquadro ha il bordo dello stile, e nessuno e' rimasto liscio;
 *  2. ogni pulsante ha lo spessore, ogni attrezzo ha il suo disegno a colori;
 *  3. i testi si leggono (4.5:1, 3:1 se grandi), misurati sui pixel.
 *
 * Uso: npm run e2e-omogenea   (PLINTO_E2E_OUT=cartella salva anche le fotografie)
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { contrasti } from '../../tools/contrasto-pixel.mjs';
import { posizioneMossa } from '../../tools/sequenza-vincente.mjs';
import { quadroNumero } from '../../src/config/quadri.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { createGame, placePiece, serializeGame } from '../../src/core/engine.js';
import { iniziaDuello, giocaNelDuello, codifica } from '../../src/core/duello.js';
import { allPlacements } from '../../src/core/grid.js';
import { createRng } from '../../src/core/rng.js';
import { preferenze, scegliMossa } from '../../src/sim/giocatore-quadri.mjs';
import { chooseMove } from '../../src/sim/player.mjs';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });

const errori = [];

async function risponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}
if (!(await risponde())) {
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'],
    { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true });
  chiudiAllUscita(server);
  const scadenza = Date.now() + 30000;
  while (Date.now() < scadenza && !(await risponde())) await new Promise((r) => setTimeout(r, 400));
}

const browser = await chromium.launch({
  executablePath: ESEGUIBILE,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
// Un'altra misura per guardare a mano: PLINTO_MISURA=360x640 (e PLINTO_LINGUA=en).
const [largo, alto] = (process.env.PLINTO_MISURA ?? '390x844').split('x').map(Number);
const MISURA = { width: largo, height: alto };

/* ---------- partite a una mossa dalla fine, giocate dal motore vero ---------- */

/** Un livello fermo una mossa prima di vincerlo o di perderlo. */
function livelloQuasiFinito(numero, vinto) {
  const quadro = quadroNumero(numero);
  const pref = preferenze(quadro);
  for (let prova = 0; prova < 200; prova += 1) {
    const rng = createRng(500 + prova);
    let partita = iniziaQuadro(quadro, { now: 0 });
    for (let m = 0; m < 80; m += 1) {
      const mosse = partita.hand.flatMap((p, i) => (p ? allPlacements(partita.grid, p.shape).map(([row, col]) => ({ handIndex: i, row, col })) : []));
      const mossa = vinto ? scegliMossa(partita, pref, rng) : mosse[Math.floor(rng.float() * mosse.length)];
      if (!mossa) break;
      const dopo = giocaNelQuadro(quadro, partita, mossa.handIndex, mossa.row, mossa.col, (m + 1) * 1000);
      const stato = statoQuadro(quadro, dopo);
      if (stato.finito) {
        if (Boolean(stato.completato) === vinto) return { partita, mossa, numero };
        break;
      }
      partita = dopo;
    }
  }
  throw new Error(`livello ${numero}: nessuna partita ${vinto ? 'vinta' : 'persa'}`);
}
function liberaQuasiFinita() {
  let stato = createGame({ seed: 3, now: 0 });
  const rng = createRng(77);
  for (let m = 0; m < 2000; m += 1) {
    const mossa = chooseMove(stato, 'principiante', rng) ?? chooseMove(stato, 'esperto', rng);
    const dopo = placePiece(stato, mossa.handIndex, mossa.row, mossa.col, (m + 1) * 2500);
    if (dopo.status === 'over') return { partita: stato, mossa };
    stato = dopo;
  }
  throw new Error('nessuna partita libera finita');
}

/* ---------------------------------------------------------- il giro ---------- */

async function apri({ superati = 0, dati = {}, impostazioni = {}, ancora = '' } = {}, viewport = MISURA) {
  const contesto = await browser.newContext({ viewport, locale: 'it-IT', deviceScaleFactor: 1 });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`ERRORE DI PAGINA: ${e.message}`));
  const livelli = {};
  for (let n = 1; n <= superati; n += 1) livelli[n] = { mosse: 9, punteggio: 400, tentativi: 1 };
  await page.addInitScript((tutto) => {
    if (sessionStorage.getItem('pronto')) return;
    sessionStorage.setItem('pronto', '1');
    Object.entries(tutto).forEach(([k, v]) => localStorage.setItem(`plinto:${k}`, JSON.stringify(v)));
  }, {
    settings: { introVista: true, lingua: process.env.PLINTO_LINGUA ?? 'it', audio: false, vibrazione: false, animazioni: false, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, torreVista: true, arenaVista: true, grafica: '3d', ...impostazioni },
    quadri: { versione: 1, livelli },
    attrezzi: { versione: 1, disponibili: 0, riscossi: Math.floor(superati / 5) },
    ...dati,
  });
  await page.goto(INDIRIZZO + ancora, { waitUntil: 'networkidle' });
  await page.waitForSelector('.pl-tre', { timeout: 60000 });
  return { page, chiudi: () => contesto.close() };
}

const nome = (page, n) => page.getByRole('button', { name: n });
/** Quando la tela c'e', si aspetta che abbia disegnato. */
async function assesta(page) {
  if (await page.locator('.pl-citta, .pl-tavolo-tre').count()) {
    await page.waitForSelector('[data-pronta] canvas', { timeout: 60000 }).catch(() => {});
  }
  await page.waitForTimeout(700);
}

/** Che cosa e' rimasto fuori dallo stile: riquadri senza bordo, pulsanti lisci, icone a filo. */
const fuoriStile = (page) => page.evaluate(() => {
  const male = [];
  const anello = (s) => s.boxShadow.split(/,(?![^(]*\))/).some((o) => /(^|\s|\))0px 0px 0px (1\.[5-9]|[2-9])/.test(o)) || parseFloat(s.borderTopWidth) >= 2;
  const chi = (n) => `${n.className?.baseVal ?? n.className} «${n.textContent.trim().slice(0, 24)}»`;
  const app = document.querySelector('.pl-app');
  const velo = app.querySelector('.pl-velo');
  let visti = 0;
  for (const n of (velo ?? app).querySelectorAll('*')) {
    if (n.closest('.pl-plancia, .pl-tray, .pl-citta, .pl-tavolo-tre, .pl-pioggia, .pl-mini, .pl-blocco') || !n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = n.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    if (n.tagName === 'svg') {
      const colore = [...n.querySelectorAll('path, circle, rect, ellipse, polygon')].some((e) => { const f = getComputedStyle(e).fill; return f !== 'none' && f !== getComputedStyle(n).color; });
      const filo = r.width >= 18 && !colore && !n.closest('.pl-icona-novita');
      if (filo && !n.closest('.pl-hud__menu')) male.push(`icona a filo: ${chi(n.parentElement)}`);
      if (n.closest('.pl-aiuto__elenco, .pl-attrezzi__icona')) visti += 1;
      continue;
    }
    if (n.closest('svg')) continue;
    const s = getComputedStyle(n);
    const pieno = s.backgroundImage !== 'none' || Number(s.backgroundColor.match(/[\d.]+/g)[3] ?? 1) > 0.4;
    const comando = n.matches('button, a.pl-btn');
    if (comando && r.width >= 40 && r.height >= 40) {
      visti += 1;
      if (!anello(s) && !n.matches('[role="switch"], [role="tab"], .pl-giorno--spento, .pl-testata__plinto, .pl-guida__link')) male.push(`pulsante liscio: ${chi(n)}`);
    } else if (pieno && r.width >= 110 && r.height >= 30 && r.width < innerWidth - 4 && parseFloat(s.borderBottomRightRadius) >= 8) {
      visti += 1;
      if (!anello(s)) male.push(`riquadro senza bordo: ${chi(n)}`);
    }
  }
  return { male, visti };
});

let schermate = 0;
async function guarda(dove, page) {
  await assesta(page);
  schermate += 1;
  const { male, visti } = await fuoriStile(page);
  if (!visti) errori.push(`${dove}: nessun riquadro e nessun pulsante, il controllo non sta guardando niente`);
  male.forEach((m) => errori.push(`${dove}: ${m}`));
  (await contrasti(page)).filter((e) => e.rapporto < e.soglia).forEach((e) => errori.push(`${dove}: «${e.testo}» si legge a ${e.rapporto.toFixed(2)}:1, serve ${e.soglia}`));
  if (OUT) await page.screenshot({ path: `${OUT}/${dove.replace(/[^a-z0-9]+/gi, '-')}.png` });
}

/** Tutta la pagina, a scatti: quello che sta sotto si guarda come quello che sta sopra. */
async function guardaTutta(dove, page) {
  await guarda(dove, page);
  for (let i = 2; i < 12; i += 1) {
    const mosso = await page.evaluate(() => {
      const n = [...document.querySelectorAll('.pl-scroll, .pl-screen')].find((e) => e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY !== 'visible');
      if (!n) return false;
      const prima = n.scrollTop;
      n.scrollTop += n.clientHeight - 90;
      return n.scrollTop > prima + 4;
    });
    if (!mosso) return;
    await guarda(`${dove} ${i}`, page);
  }
}

async function posa(page, mossa) {
  const p = await posizioneMossa(page, mossa);
  await page.mouse.move(p.px, p.py);
  await page.mouse.down();
  await page.mouse.move(p.cx, p.cy, { steps: 6 });
  await page.waitForTimeout(80);
  await page.mouse.up();
}

async function entra(page) {
  await page.locator('.pl-home__azioni .pl-btn--primario').click();
  const gioca = page.locator('.pl-apertura__azioni .pl-btn--primario');
  await page.waitForTimeout(200);
  if (await gioca.count()) await gioca.click();
  await page.waitForSelector('.pl-plancia');
}

/** La fine di un livello, vinto o perso, ripreso a una mossa dalla fine. */
async function fineLivello(dove, numero, vinto, superati = numero - 1, dati = {}) {
  const { partita, mossa } = livelloQuasiFinito(numero, vinto);
  const { page, chiudi } = await apri({ superati, dati });
  await entra(page);
  // La voce del livello a meta' la scrive il gioco: qui le si cambia solo la partita.
  await page.evaluate((p) => {
    const voce = JSON.parse(localStorage.getItem('plinto:partita-quadro'));
    sessionStorage.setItem('voce', JSON.stringify({ ...voce, partita: p }));
  }, serializeGame(partita));
  await page.addInitScript(() => {
    const v = sessionStorage.getItem('voce');
    if (v) { localStorage.setItem('plinto:partita-quadro', v); sessionStorage.removeItem('voce'); }
  });
  await page.reload({ waitUntil: 'networkidle' });
  if (await page.locator('.pl-home').count()) await entra(page);
  await page.waitForSelector('.pl-plancia');
  await assesta(page);
  await posa(page, mossa);
  // Sul runner carico il gesto puo' passare fra un fotogramma e l'altro e non posare niente (corsa 52161734370):
  // si riprova una volta, e lo si scrive. Che la presa funzioni lo controlla `npm run precisione`.
  const esito = '.pl-quadro-esito, .pl-trionfo';
  if (!(await page.waitForSelector(esito, { timeout: 20000 }).catch(() => null))) {
    console.log(`  ${dove}: la mossa non ha chiuso il livello, si riprova`);
    await posa(page, mossa).catch(() => {});
    await page.waitForSelector(esito, { timeout: 40000 });
  }
  await guardaTutta(dove, page);
  await chiudi();
}

/**
 * La punta del fumetto di Plinto sta attaccata al bordo dritto, con una riga come con quattro. Il PO
 * l'ha vista staccata (24 dicembre 2026): era a un'altezza fissa, e nel fumetto basso cadeva
 * sull'angolo rotondo.
 */
async function punta(dove, page) {
  const staccata = await page.evaluate(() => {
    const fumetto = document.querySelector('.pl-apertura__fumetto');
    const testo = fumetto.querySelector('.pl-apertura__obiettivo'); const vero = testo.textContent;
    const male = [];
    for (const righe of [1, 2, 4]) {
      testo.innerHTML = Array(righe).fill('Riga').join('<br>');
      const alto = fumetto.clientHeight;
      const stile = getComputedStyle(fumetto, '::before');
      const lato = parseFloat(stile.height) + (stile.boxSizing === 'content-box' ? parseFloat(stile.borderTopWidth) + parseFloat(stile.borderBottomWidth) : 0);
      const centro = parseFloat(stile.top) + lato / 2;
      const meta = (lato / 2) * Math.SQRT2;
      const raggio = Math.min(parseFloat(getComputedStyle(fumetto).borderTopLeftRadius), alto / 2);
      // Quanto il bordo rientra dove la punta lo tocca: oltre lo spessore del bordo (3 px) si stacca.
      const rientra = Math.max(...[centro - meta, centro + meta].map((y) => {
        const d = Math.max(raggio - y, y - (alto - raggio), 0);
        return d >= raggio ? raggio : raggio - Math.sqrt(raggio ** 2 - d ** 2);
      }));
      if (rientra > 3 || Math.abs(centro - alto / 2) > 1.5) male.push(`${righe} righe: centro ${centro.toFixed(0)} su ${alto}, il bordo rientra di ${rientra.toFixed(1)} px`);
    }
    testo.textContent = vero;
    return male;
  });
  staccata.forEach((m) => errori.push(`${dove}: la punta del fumetto e' staccata, ${m}`));
}

const GIRI = {
  async guida() {
    const { page, chiudi } = await apri({ impostazioni: { introVista: false } });
    await guardaTutta('guida', page);
    // «Gioca» porta nel livello 1, con la mano che fa vedere la prima mossa (PO-072).
    await page.locator('.pl-guida__navigazione .pl-btn--primario').click();
    await page.waitForSelector('.pl-plancia');
    await guarda('primo livello guidato', page);
    await chiudi();
  },
  async home() {
    const { page, chiudi } = await apri({ superati: 100, impostazioni: { avvisoTorre: false, torreVista: false } });
    await guarda('avviso opera nuova', page);
    await chiudi();
    const b = await apri({ superati: 57, dati: { partita: serializeGame(liberaQuasiFinita().partita) } });
    await guarda('home con partita', b.page);
    await b.chiudi();
  },
  async mappa() {
    const { page, chiudi } = await apri({ superati: 57 });
    await nome(page, /^Mappa dei livelli/).click();
    await guarda('mappa', page);
    await nome(page, 'Tutti i livelli').click();
    await guardaTutta('elenco', page);
    await nome(page, 'Ricomincia dal livello 1').click();
    await guarda('azzera 1', page);
    await page.locator('.pl-azzera .pl-btn--fantasma').click();
    await guarda('azzera 2', page);
    await chiudi();
  },
  async livello() {
    const { page, chiudi } = await apri({ superati: 57, dati: { attrezzi: { versione: 1, disponibili: 2, riscossi: 11 } } });
    await page.locator('.pl-home__azioni .pl-btn--primario').click();
    await page.waitForSelector('.pl-apertura');
    await guardaTutta('apertura', page);
    await punta('apertura', page);
    await page.locator('.pl-apertura__azioni .pl-btn--primario').click();
    await page.waitForSelector('.pl-plancia');
    await guarda('livello', page);
    await page.locator('.pl-attrezzi__pastiglia').click();
    await guarda('attrezzi', page);
    await page.locator('.pl-attrezzi__scelta').first().click();
    await guarda('attrezzi carriola', page);
    await page.keyboard.press('Escape');
    if (await page.locator('.pl-attrezzi__annulla').count()) await page.locator('.pl-attrezzi__annulla').click();
    await page.locator('.pl-testata__plinto').click();
    await guarda('menu', page);
    await page.keyboard.press('Escape');
    await posa(page, await page.evaluate(() => ({ handIndex: 0, row: 0, col: 0 })));
    await chiudi();
    const v = await apri({ superati: 3 });
    await entra(v.page);
    await v.page.locator('.pl-attrezzi__pastiglia').click();
    await guarda('attrezzi senza gettoni', v.page);
    await v.chiudi();
  },
  async novita() {
    for (const n of [41, 141, 241]) {
      const { page, chiudi } = await apri({ superati: n - 1 });
      await page.locator('.pl-home__azioni .pl-btn--primario').click();
      await guardaTutta(`apertura ${n}`, page);
      await page.locator('.pl-apertura__azioni .pl-btn--primario').click();
      await page.waitForSelector('.pl-plancia');
      await guarda(`livello ${n}`, page);
      await chiudi();
    }
  },
  async esiti() {
    await fineLivello('livello vinto', 4, true);
    await fineLivello('livello perso', 12, false);
    await fineLivello('atto chiuso e gettone', 10, true);
  },
  async festa() {
    await fineLivello('festa finale', 100, true);
  },
  async domanda() {
    const { page, chiudi } = await apri({ superati: 57 });
    await entra(page);
    const q = quadroNumero(58);
    const p = iniziaQuadro(q, { now: 0 });
    await posa(page, scegliMossa(p, preferenze(q), createRng(1)));
    await page.waitForTimeout(500);
    await page.locator('.pl-testata__plinto').click();
    await nome(page, /^Riprova/).click();
    await guarda('domanda', page);
    await chiudi();
  },
  async libera() {
    const { partita, mossa } = liberaQuasiFinita();
    const { page, chiudi } = await apri({ superati: 3, dati: { partita: serializeGame(partita), records: { best: 50, bestChain: 2, bestMove: 40, bestGroupsInOneMove: 1 } } });
    await page.locator('.pl-sfida-avvio__riprendi').click();
    await page.waitForSelector('.pl-plancia');
    await guarda('libera', page);
    await posa(page, mossa);
    await page.waitForSelector('.pl-fine', { timeout: 9000 });
    await guardaTutta('libera finita', page);
    await chiudi();
  },
  async sfida() {
    const { page, chiudi } = await apri({ superati: 3 });
    await page.locator('.pl-sfida-avvio--sfida').click();
    await page.waitForSelector('.pl-plancia');
    await guarda('sfida', page);
    await chiudi();
  },
  async duello() {
    const seme = 20261225;
    let p = iniziaDuello(seme, 0);
    const rng = createRng(3);
    while (p.status === 'playing') { const m = chooseMove(p, 'normale', rng); p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0); }
    const { page, chiudi } = await apri({ superati: 3, dati: { duello: { versione: 1, seme, chi: 'amico', sue: p.mosse, mosse: p.mosse.slice(0, 9) } } });
    await nome(page, /^Duello/).click();
    await guardaTutta('duello', page);
    await nome(page, /^Riprendi il duello/).click();
    await page.waitForSelector('.pl-plancia');
    await guarda('duello in corso', page);
    await page.evaluate((c) => { window.location.hash = `#/duello/${c}`; }, codifica(seme, p.mosse));
    await page.waitForSelector('.pl-piccola--media');
    await guardaTutta('duello, invito', page);
    await page.evaluate((c) => { window.location.hash = `#/duello/${c}`; }, codifica(seme, p.mosse, p.mosse));
    await nome(page, /^Guarda il film/).waitFor();
    await guardaTutta('duello, risposta', page);
    await chiudi();
    const fine = await apri({ superati: 3, dati: { duello: { versione: 1, seme, chi: 'amico', sue: p.mosse, mosse: p.mosse } } });
    await nome(fine.page, /^Duello/).click();
    await nome(fine.page, /^Rivedi l/).click();
    await fine.page.waitForSelector('.pl-duello-lati');
    await guardaTutta('duello finito', fine.page);
    await fine.chiudi();
    const manda = await apri({ superati: 3, dati: { duello: { versione: 1, seme, chi: null, sue: null, mosse: p.mosse, mandato: false } } });
    await nome(manda.page, /^Duello/).click();
    await guardaTutta('duello da mandare', manda.page);
    await nome(manda.page, /^Duello da mandare/).click();
    await manda.page.waitForSelector('.pl-duello-lati');
    await guardaTutta('duello, manda', manda.page);
    await manda.chiudi();
  },
  async pagine() {
    const stat = { partite: 84, punteggioTotale: 268400, mosseTotali: 9120, gruppiTotali: 3180, griglieSvuotate: 6, tempoTotaleMs: 27_600_000 };
    const { page, chiudi } = await apri({ superati: 57, dati: { statistiche: stat, records: { best: 18740, bestChain: 7, bestMove: 612, bestGroupsInOneMove: 3 } } });
    for (const [voce, dove] of [[/^Come si gioca/, 'aiuto'], [/^Statistiche/, 'statistiche'], [/^Il tuo profilo|^Profilo|gioco$/, 'profilo'], [/^Impostazioni/, 'impostazioni'], [/^Info/, 'info'], [/^Sfide passate|^Archivio|giorni/i, 'archivio']]) {
      await nome(page, voce).first().click();
      await guardaTutta(dove, page);
      if (dove === 'info') {
        const s = nome(page, /sostieni/i);
        if (await s.count()) { await s.first().click(); await guardaTutta('sostieni', page); await page.locator('.pl-pagina__testata .pl-hud__menu').click(); }
      }
      await page.locator('.pl-pagina__testata .pl-hud__menu').click();
      await page.waitForSelector('.pl-home');
    }
    await chiudi();
  },
};

const solo = process.argv[2];
const daFare = Object.entries(GIRI).filter(([k]) => !solo || solo.split(',').includes(k));
// Tre alla volta: qui il 3D lo disegna il processore, e con piu' giri insieme la tela non parte.
await Promise.all([1, 2, 3].map(async () => {
  while (daFare.length) {
    const [k, giro] = daFare.shift();
    try { await giro(); } catch (e) { errori.push(`giro «${k}» interrotto: ${e.message.split('\n').slice(0, 4).join(' ')}`); }
  }
}));

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi con la grafica omogenea:`);
  errori.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
if (!solo && schermate < 40) { console.error(`solo ${schermate} schermate guardate`); process.exit(1); }
console.log(`\nGrafica omogenea: ${schermate} schermate con lo stesso stile, e i testi si leggono.`);
process.exit(0);
