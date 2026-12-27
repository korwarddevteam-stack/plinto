/**
 * COLLAUDO MASSIVO DA GIOCATORE: partite intere giocate nell'app, vinte e perse.
 *
 * `npm run livelli` prova che ogni livello si PUO' vincere: gioca una linea gia' nota come
 * vincente, sempre sullo stesso schermo. Un giocatore vero sbaglia, perde, riprova, chiude
 * l'app a meta', gira il telefono. Qui si fa quello, e dopo OGNI mossa si confronta lo
 * schermo col motore: le 81 caselle una per una, il punteggio, le mosse rimaste, i numeri
 * degli obiettivi. Alla fine si confronta l'esito, e se la vittoria e' stata salvata.
 *
 * Profili: ognuno e' uno schermo, un modo di muovere, una lingua e un'abilita'. L'abilita'
 * e' la quota di mosse fatte a caso: 0 e' il giocatore che ha misurato i livelli, 0.35 un
 * distratto, 1 chi appoggia dove capita.
 *
 * Uso: node tools/collaudo-livelli.mjs <profilo> [da] [a]
 *      PLINTO_E2E_URL=http://localhost:4173/ per provare la build invece del sorgente.
 *      COLLAUDO_GIRO=2 per partite diverse da quelle del primo giro.
 * Non sta nel gate: dura decine di minuti. Si lancia prima di pubblicare un'opera nuova.
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { quadroNumero, operaDelQuadro } from '../src/config/quadri.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../src/core/quadro.js';
import { allPlacements, eGradino, eMasso } from '../src/core/grid.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';
import { traduttore } from '../src/i18n/index.js';
import { posizioneMossa } from './sequenza-vincente.mjs';

const PROFILI = {
  esperto:    { w: 412, h: 915, muovi: 'trascina', caso: 0, lingua: 'it' },
  distratto:  { w: 360, h: 640, muovi: 'tocca', caso: 0.35, lingua: 'it', tocco: true },
  acaso:      { w: 320, h: 700, muovi: 'trascina', caso: 1, lingua: 'en' },
  coricato:   { w: 800, h: 360, muovi: 'tocca', caso: 0.1, lingua: 'en', tocco: true },
  animato:    { w: 390, h: 844, muovi: 'trascina', caso: 0.15, lingua: 'it', animazioni: true, tema: 'chiaro' },
  computer:   { w: 1366, h: 768, muovi: 'trascina', caso: 0.05, lingua: 'it', animazioni: true },
};
const nome = process.argv[2];
const P = PROFILI[nome];
if (!P) { console.error(`profili: ${Object.keys(PROFILI).join(', ')}`); process.exit(2); }
const DA = Number(process.argv[3] ?? 201);
const A = Number(process.argv[4] ?? 400);
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-collaudo';
await mkdir(OUT, { recursive: true });
const t = traduttore(P.lingua);
const PERCORSO = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: PERCORSO });
const contesto = await browser.newContext({
  viewport: { width: P.w, height: P.h }, hasTouch: !!P.tocco, isMobile: !!P.tocco,
  locale: P.lingua === 'it' ? 'it-IT' : 'en-GB',
});
const page = await contesto.newPage();
const errori = [];
let dove = 'avvio';
const difetto = async (testo) => {
  errori.push(`${dove}: ${testo}`);
  console.log(`  DIFETTO ${dove}: ${testo}`);
  if (errori.length <= 20) await page.screenshot({ path: `${OUT}/${nome}-difetto-${errori.length}.png` }).catch(() => {});
};
page.on('pageerror', (e) => { difetto(`errore di pagina: ${e.message}`); });
page.on('console', (m) => { if (m.type() === 'error') difetto(`console: ${m.text()}`); });

await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
await page.evaluate(({ lingua, animazioni, tema, n }) => {
  localStorage.clear();
  localStorage.setItem('plinto:settings', JSON.stringify({
    versione: 2, introVista: true, lingua, tema, animazioni, aiutoVisivo: true, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true,
  }));
  const livelli = {};
  for (let i = 1; i <= n; i += 1) livelli[i] = { mosse: 99, punteggio: 1, tentativi: 1 };
  localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
}, { lingua: P.lingua, animazioni: !!P.animazioni, tema: P.tema ?? 'scuro', n: 400 });

/** Quello che si legge a schermo. I blocchi che stanno sparendo non contano: sono un effetto. */
const leggi = () => page.evaluate(() => ({
  caselle: [...document.querySelectorAll('.pl-plancia .pl-cella')].map((c) => {
    const b = [...c.children].find((x) => x.classList.contains('pl-blocco') && !x.classList.contains('pl-blocco--esploso'));
    if (!b) return '0';
    return b.classList.contains('pl-blocco--gradino') ? 'G' : b.classList.contains('pl-blocco--masso') ? 'M' : '1';
  }).join(''),
  punti: Number(document.querySelector('.pl-hud__punteggio .pl-hud__valore')?.textContent.replace(/\D/g, '')),
  mosse: Number(document.querySelector('.pl-obiettivo__mosse strong')?.textContent),
  quote: [...document.querySelectorAll('.pl-obiettivo__quota')].map((q) => q.textContent).join(' '),
}));
const atteso = (quadro, p) => {
  const s = statoQuadro(quadro, p);
  return {
    caselle: [...p.grid].map((v) => (v === 0 ? '0' : eGradino(v) ? 'G' : eMasso(v) ? 'M' : '1')).join(''),
    punti: p.score, mosse: s.mosseRimaste, quote: s.progressi.map((o) => `${o.fatto}/${o.quanti}`).join(' '),
  };
};
/** Aspetta che lo schermo dica quello che dice il motore; dopo due secondi e' un difetto. */
async function confronta(quadro, p) {
  const vuole = JSON.stringify(atteso(quadro, p));
  let vede = '';
  for (let i = 0; i < 50; i += 1) {
    vede = JSON.stringify(await leggi());
    if (vede === vuole) return true;
    await page.waitForTimeout(40);
  }
  await difetto(`lo schermo dice ${vede}, il motore ${vuole}`);
  return false;
}
/** Niente che sporga, griglia intera nello schermo, pezzi raggiungibili. */
async function controllaImpaginazione() {
  const m = await page.evaluate(() => {
    const g = document.querySelector('.pl-plancia').getBoundingClientRect();
    const fuori = [...document.querySelectorAll('.pl-tray__posto, .pl-obiettivo')].filter((e) => {
      const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1;
    }).length;
    const o = document.querySelector('.pl-obiettivo__frase');
    return { sporge: document.documentElement.scrollWidth > innerWidth, griglia: g.left >= -1 && g.top >= -1 && g.right <= innerWidth + 1 && g.bottom <= innerHeight + 1, fuori, tagliato: o.scrollWidth > o.clientWidth + 1 || o.scrollHeight > o.clientHeight + 2 };
  });
  if (m.sporge) await difetto('la pagina sporge di lato');
  if (!m.griglia) await difetto('la griglia esce dallo schermo');
  if (m.fuori) await difetto(`${m.fuori} pezzi o obiettivi fuori dallo schermo`);
  if (m.tagliato) await difetto('la frase dell obiettivo e tagliata');
}
async function fai(m, forma) {
  const p = await posizioneMossa(page, m);
  if (!p) { await difetto(`il pezzo ${m.handIndex} non c'e' nel vassoio`); return false; }
  if (P.muovi === 'tocca') {
    // Prima il pezzo, poi la casella: la stessa scelta di `origineDaCella`.
    await page.touchscreen.tap(p.px, p.py);
    await page.waitForTimeout(20);
    const c = await page.locator('.pl-plancia .pl-cella').nth((m.row + Math.floor((forma.height - 1) / 2)) * 9 + m.col + Math.floor((forma.width - 1) / 2)).boundingBox();
    await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
    return true;
  }
  await page.mouse.move(p.px, p.py);
  await page.mouse.down();
  await page.mouse.move(p.cx, p.cy, { steps: 4 });
  await page.mouse.up();
  return true;
}
page.setDefaultTimeout(8000);
const inPartita = () => page.waitForSelector('.pl-plancia .pl-cella', { timeout: 8000 });

const conti = { partite: 0, vinte: 0, perse: 0, bloccate: 0, mosse: 0, ricariche: 0, uscite: 0, riprove: 0 };
const righe = [];
const FINE = '.pl-quadro-esito, .pl-trionfo';

async function apri(n) {
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: P.lingua === 'it' ? /^Mappa dei livelli/ : /^Level map/ }).click();
  await page.waitForSelector('.pl-tappe');
  const opera = operaDelQuadro(n);
  await page.getByRole('tab', { name: t(`opere.${opera.id}`) }).click();
  await page.locator('.pl-tappa').nth(n - opera.da).click();
  await page.waitForSelector('.pl-apertura');
  await page.getByRole('button', { name: t('home.gioca'), exact: true }).click();
  await inPartita();
}

for (let n = DA; n <= A; n += 1) {
  const quadro = quadroNumero(n);
  const pref = preferenze(quadro);
  dove = `${nome}, livello ${n}`;
  try {
    // Il livello si gioca da non superato, per vedere se la vittoria viene scritta; gli
    // altri tornano superati, o una sconfitta chiuderebbe quelli dopo.
    await page.evaluate((k) => {
      const q = { versione: 1, livelli: {} };
      for (let i = 1; i <= 400; i += 1) if (i !== k) q.livelli[i] = { mosse: 99, punteggio: 1, tentativi: 1 };
      localStorage.setItem('plinto:quadri', JSON.stringify(q)); localStorage.removeItem('plinto:partita-quadro');
    }, n);
    await apri(n);
    await controllaImpaginazione();
    for (let giro = 0; giro < 2; giro += 1) {
      const rng = createRng(seedFromString(`collaudo${process.env.COLLAUDO_GIRO ?? ''}-${nome}-${n}-${giro}`));
      let p = iniziaQuadro(quadro, { now: 0 });
      if (!(await confronta(quadro, p))) break;
      let rotto = false;
      while (!statoQuadro(quadro, p).finito) {
        dove = `${nome}, livello ${n}, giro ${giro + 1}, mossa ${p.stats.moves + 1}`;
        let m = null;
        if (rng.float() < P.caso) {
          const tutte = p.hand.flatMap((x, i) => (x ? allPlacements(p.grid, x.shape).map(([row, col]) => ({ handIndex: i, row, col })) : []));
          if (tutte.length) m = tutte[rng.int(tutte.length)];
        }
        m = m ?? scegliMossa(p, pref, rng);
        if (!m) break;
        const forma = p.hand[m.handIndex].shape;
        const dopo = giocaNelQuadro(quadro, p, m.handIndex, m.row, m.col, 0);
        if (!(await fai(m, forma))) { rotto = true; break; }
        p = dopo;
        conti.mosse += 1;
        if (statoQuadro(quadro, p).finito) break;
        if (!(await confronta(quadro, p))) { rotto = true; break; }
        // Ogni tanto si chiude l'app a meta', o si torna alla mappa e si rientra.
        const caso = rng.float();
        if (caso < 0.02) {
          conti.ricariche += 1;
          await page.reload({ waitUntil: 'domcontentloaded' });
          await inPartita();
          if (!(await confronta(quadro, p))) { rotto = true; break; }
        } else if (caso < 0.03) {
          conti.uscite += 1;
          await page.goBack();
          await page.waitForSelector('.pl-tappe', { timeout: 8000 });
          await page.locator('.pl-tappa').nth(n - operaDelQuadro(n).da).click();
          await inPartita();
          if (!(await confronta(quadro, p))) { rotto = true; break; }
        }
      }
      if (rotto) break;
      const s = statoQuadro(quadro, p);
      dove = `${nome}, livello ${n}, giro ${giro + 1}, esito`;
      await page.waitForSelector(FINE, { timeout: 9000 }).catch(() => {});
      if (!(await page.locator(FINE).count())) { await difetto(`finita (${s.completato ? 'vinta' : s.motivo}), ma l'esito non compare`); break; }
      conti.partite += 1;
      conti[s.completato ? 'vinte' : s.motivo === 'bloccato' ? 'bloccate' : 'perse'] += 1;
      const salvato = await page.evaluate((k) => JSON.parse(localStorage.getItem('plinto:quadri')).livelli[k] ?? null, n);
      const superato = !!salvato && Number.isFinite(salvato.mosse);
      if (superato !== s.completato) await difetto(`il motore dice ${s.completato ? 'vinta' : 'persa'}, in memoria c'e' ${JSON.stringify(salvato)}`);
      if (superato && salvato.mosse !== p.stats.moves) await difetto(`salvate ${salvato.mosse} mosse, erano ${p.stats.moves}`);
      if (await page.locator('.pl-plancia--errore, .pl-errore').count()) await difetto('schermata di errore');
      righe.push(`${n};${giro + 1};${s.completato ? 'vinta' : s.motivo};${p.stats.moves}/${quadro.maxMosse}`);
      if (s.completato) break;
      // Perso: si riprova, come farebbe chiunque. La seconda partita parte da zero.
      if (giro === 0) {
        conti.riprove += 1;
        await page.getByRole('button', { name: t('quadri.riprova'), exact: true }).click();
        await page.waitForTimeout(150);
        const gioca = page.getByRole('button', { name: t('home.gioca'), exact: true });
        if (await gioca.count()) await gioca.click();
        await inPartita();
      }
    }
  } catch (e) {
    await difetto(`il pilota si e' fermato: ${e.message.split('\n')[0]}`);
  }
  if ((n - DA) % 10 === 9) console.log(`${nome}: fino al ${n}, ${JSON.stringify(conti)}`);
}
await writeFile(`${OUT}/${nome}-${DA}.csv`, `${righe.join('\n')}\n`);
console.log(`\n${nome} ${DA}-${A}: ${JSON.stringify(conti)}\n${errori.length} difetti`);
await browser.close();
process.exit(errori.length ? 1 : 0);
