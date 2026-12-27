/**
 * L'Arena (PO-049): la terza opera nel gioco vero.
 *
 *  A1  Torre finita e Arena a zero: la home annuncia l'Arena una volta, e il pulsante apre
 *      la mappa sulla sua scheda. In italiano e in inglese.
 *  A2  Tutte le schede stanno nella mappa senza far sporgere la pagina e senza testo tagliato,
 *      anche su un telefono stretto, coricato e col testo al doppio.
 *  A3  Un livello si vince col mouse, in verticale e in orizzontale: ogni riga di turno
 *      diventa un gradino che si vede sulla plancia, tanti quanti ne dice il motore.
 *  A4  «Come si gioca» spiega i gradini.
 *  A5  Con la gradinata cominciata gli attrezzi vanno: il piccone non toglie un gradino e
 *      non costa niente, un blocco normale si'; gessetto, carriola e mensola funzionano, e
 *      nessuno sposta la gradinata.
 *
 * Uso: npm run e2e-arena
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { voceDelLivello } from '../../src/state/livelloAMeta.js';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { quadroNumero, OPERE } from '../../src/config/quadri.js';
import { traduttore } from '../../src/i18n/index.js';
import { gradiniPosati } from '../../src/core/grid.js';
import { posizioneMossa, sequenzaVincente } from '../../tools/sequenza-vincente.mjs';
import { iniziaQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { apriVuota } from '../../tools/pagina-vuota.mjs';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM
  ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-arena';
await mkdir(OUT, { recursive: true });
const errori = [];

async function serverRisponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; }
  catch { return false; }
}
if (!(await serverRisponde())) {
  const { spawn } = await import('node:child_process');
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'], {
    cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true,
  });
  chiudiAllUscita(server);
  const scadenza = Date.now() + 30000;
  while (Date.now() < scadenza && !(await serverRisponde())) await new Promise((r) => setTimeout(r, 400));
}

const browser = await chromium.launch({ executablePath: ESEGUIBILE });

/** La home con i livelli da 1 a `fino` superati. */
async function apri({ fino, lingua = 'it', w = 360, h = 640, impostazioni = {} }) {
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: lingua === 'it' ? 'it-IT' : 'en-GB' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(`console: ${m.text()}`); });
  await apriVuota(page, INDIRIZZO);
  await page.evaluate(({ n, l, extra }) => {
    window.localStorage.clear();
    window.localStorage.setItem('plinto:settings', JSON.stringify({
      versione: 2, introVista: true, lingua: l, animazioni: false, avvisoExpert: true, avvisoTorre: true, avvisoPiazza: true, ...extra,
    }));
    const livelli = {};
    for (let i = 1; i <= n; i += 1) livelli[i] = { mosse: 12, punteggio: 300, tentativi: 1 };
    window.localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
  }, { n: fino, l: lingua, extra: impostazioni });
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-home__menu');
  await page.waitForTimeout(250);
  return { contesto, page };
}

for (const lingua of ['it', 'en']) {
  const t = traduttore(lingua);
  console.log(`A1 (${lingua}). Torre finita: l'avviso dell'Arena compare una volta e porta alla sua mappa...`);
  const { contesto, page } = await apri({ fino: 200, lingua });
  const finestra = page.locator('[role="dialog"]');
  const testo = await finestra.count() ? await finestra.innerText() : '';
  await page.screenshot({ path: `${OUT}/a1-avviso-${lingua}.png` });
  if (!testo.includes(t('avvisoOpera.testi.arena'))) errori.push(`A1 (${lingua}): l'avviso non dice «${t('avvisoOpera.testi.arena')}»: «${testo}»`);
  else {
    await page.getByRole('button', { name: t('trionfo.vai.arena') }).click();
    await page.waitForSelector('.pl-tappe');
    const scelta = await page.locator('[role="tab"][aria-selected="true"]').innerText();
    if (!scelta.includes(t('opere.arena'))) errori.push(`A1 (${lingua}): si apre la mappa su «${scelta}», non sull'Arena`);
    await page.screenshot({ path: `${OUT}/a1-mappa-${lingua}.png` });
  }
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-home__menu');
  await page.waitForTimeout(250);
  if (await finestra.count()) errori.push(`A1 (${lingua}): ricaricando, l'avviso torna`);
  await contesto.close();
}

/** Ogni `font-size` dei fogli di stile per due: la stessa simulazione di schermi.mjs. */
function testoDoppio() {
  const giro = (regole) => {
    for (const r of regole) {
      for (const p of ['fontSize', 'font']) {
        if (r.style?.[p]) r.style[p] = r.style[p].replace(/(-?\d*\.?\d+)px/g, (_, n) => `${Number(n) * 2}px`);
      }
      if (r.cssRules) giro(r.cssRules);
    }
  };
  for (const s of document.styleSheets) { try { giro(s.cssRules); } catch { /* altro dominio */ } }
}

console.log('A2. Tutte le schede nella mappa, in ogni formato...');
for (const [w, h, doppio, fino = 157] of [[320, 700], [360, 640], [412, 915], [640, 360], [915, 412], [768, 1024], [1366, 768], [360, 800, true], [320, 700, true], [320, 700, true, 47], [320, 700, true, 100]]) {
  for (const lingua of ['it', 'en']) {
    const { contesto, page } = await apri({ fino, lingua, w, h, impostazioni: { avvisoArena: true } });
    if (doppio) await page.evaluate(testoDoppio);
    await page.getByRole('button', { name: lingua === 'it' ? /^Mappa dei livelli/ : /^Level map/ }).click();
    await page.waitForSelector('.pl-tappe');
    await page.waitForTimeout(150);
    const m = await page.evaluate(() => {
      const schede = [...document.querySelectorAll('.pl-opere__scheda')];
      return {
        quante: schede.length,
        sporge: document.documentElement.scrollWidth - window.innerWidth,
        fuori: schede.filter((s) => {
          const r = s.getBoundingClientRect();
          const fila = s.parentElement.getBoundingClientRect();
          return r.left < 0 || r.right > window.innerWidth || r.left < fila.left - 0.5 || r.right > fila.right + 0.5;
        }).length,
        tagliate: schede.filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.innerText.replace(/\s+/g, ' ')),
      };
    });
    const dove = `A2 ${w}x${h}${doppio ? ' testo x2' : ''}${fino === 157 ? '' : `, ${fino} superati`} (${lingua})`;
    await page.screenshot({ path: `${OUT}/a2-${w}x${h}${doppio ? '-x2' : ''}${fino === 157 ? '' : `-${fino}`}-${lingua}.png` });
    if (m.quante !== OPERE.length) errori.push(`${dove}: le schede sono ${m.quante}, non ${OPERE.length}`);
    if (m.sporge > 0) errori.push(`${dove}: la pagina sporge di ${m.sporge} px`);
    if (m.fuori) errori.push(`${dove}: ${m.fuori} schede fuori dallo schermo o dalla loro fila`);
    if (m.tagliate.length) errori.push(`${dove}: testo tagliato in ${m.tagliate.join(' / ')}`);
    await contesto.close();
  }
}

/** Le mosse che vincono un livello, e quanti gradini ci sono dopo ognuna. */
function lineaVincente(quadro) {
  let partita = iniziaQuadro(quadro, { now: 0 });
  return sequenzaVincente(quadro)?.map((m) => {
    partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
    return { ...m, gradini: gradiniPosati(partita.grid) };
  });
}

for (const [n, w, h] of [[201, 360, 640], [225, 412, 915], [225, 800, 360], [300, 360, 640]]) {
  console.log(`A3. Il livello ${n} si vince col mouse a ${w}x${h}...`);
  const dove = `A3 livello ${n} a ${w}x${h}`;
  const quadro = quadroNumero(n);
  const mosse = lineaVincente(quadro);
  if (!mosse) { errori.push(`${dove}: il motore non lo supera: la prova non prova nulla`); continue; }
  const { contesto, page } = await apri({ fino: n - 1, w, h, impostazioni: { avvisoArena: true } });
  await page.getByRole('button', { name: new RegExp(`^Livello ${n}$`, 'i') }).click();
  const gioca = page.getByRole('button', { name: /^Gioca/ });
  if (await gioca.count()) await gioca.first().click();
  await page.waitForSelector('.pl-plancia .pl-cella');
  let visti = 0;
  for (const [i, mossa] of mosse.entries()) {
    const p = await posizioneMossa(page, mossa);
    if (!p) { errori.push(`${dove}: alla mossa ${i + 1} il pezzo non si trova`); break; }
    await page.mouse.move(p.px, p.py);
    await page.mouse.down();
    await page.mouse.move(p.cx, p.cy, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(60);
    if (i === mosse.length - 1) break;
    const caselle = await page.locator('.pl-plancia .pl-blocco--gradino').count();
    if (caselle !== mossa.gradini * 9) {
      errori.push(`${dove}: dopo la mossa ${i + 1} si vedono ${caselle} caselle di gradino, il motore ne conta ${mossa.gradini * 9}`);
      break;
    }
    if (mossa.gradini > visti) { visti = mossa.gradini; await page.screenshot({ path: `${OUT}/a3-${n}-${w}x${h}-${visti}.png` }); }
  }
  await page.waitForSelector('.pl-quadro-esito, .pl-trionfo', { timeout: 6000 }).catch(() => {});
  if (!(await page.locator('.pl-quadro-esito, .pl-trionfo').count())) errori.push(`${dove}: finite le mosse, il livello non risulta vinto`);
  await page.screenshot({ path: `${OUT}/a3-${n}-${w}x${h}-fine.png` });
  const salvato = await page.evaluate((k) => JSON.parse(window.localStorage.getItem('plinto:quadri')).livelli[k], n);
  if (!salvato) errori.push(`${dove}: la vittoria non e' stata salvata`);
  await contesto.close();
}

console.log('A4. «Come si gioca» spiega i gradini...');
{
  const t = traduttore('it');
  const { contesto, page } = await apri({ fino: 3 });
  await page.getByRole('button', { name: /^Come si gioca/ }).click();
  const titolo = page.getByRole('heading', { name: t('aiuto.gradiniTitolo'), exact: true });
  if (!(await titolo.count())) errori.push('A4: la sezione dei gradini non c\'e\'');
  else { await titolo.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${OUT}/a4-aiuto.png` }); }
  await contesto.close();
}

console.log('A5. Gli attrezzi con la gradinata cominciata...');
{
  const t = traduttore('it');
  const quadro = quadroNumero(226);
  const { contesto, page } = await apri({ fino: 225, w: 390, h: 844, impostazioni: { avvisoArena: true } });
  // Si parte da una partita vera con un gradino gia' costruito, salvata come fa il gioco.
  let partita = iniziaQuadro(quadro, { now: 0 });
  for (const m of sequenzaVincente(quadro)) {
    partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
    if (gradiniPosati(partita.grid) >= 1 && partita.hand.filter(Boolean).length > 1) break;
  }
  await page.evaluate((v) => {
    window.localStorage.setItem('plinto:partita-quadro', JSON.stringify(v));
    window.localStorage.setItem('plinto:attrezzi', JSON.stringify({ versione: 1, disponibili: 3, riscossi: 45 }));
  }, voceDelLivello(quadro, partita));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Livello 226$/i }).first().click();
  await page.waitForSelector('.pl-plancia .pl-cella');
  const gradini = () => page.locator('.pl-plancia .pl-blocco--gradino').count();
  const blocchi = () => page.locator('.pl-plancia .pl-blocco:not(.pl-blocco--gradino)').count();
  const gettoni = () => page.locator('.pl-attrezzi__posto--pieno').count();
  const prendi = async (nome) => {
    await page.locator('.pl-attrezzi__pastiglia').click();
    await page.getByRole('button', { name: new RegExp(t(`attrezzi.${nome}`)) }).click();
    await page.waitForTimeout(150);
  };
  const voluti = gradiniPosati(partita.grid) * 9;
  const verifica = async (che, vero) => { if (!vero) errori.push(`A5: ${che}`); };
  await verifica(`la partita ripresa mostra ${await gradini()} caselle di gradino, non ${voluti}: la prova non prova nulla`, voluti > 0 && await gradini() === voluti);
  const prima = await blocchi();
  await prendi('piccone');
  if (!(await page.locator('body').innerText()).includes(t('attrezzi.picconeScegliGradini'))) errori.push('A5: il piccone non dice che i gradini non si toccano');
  await page.locator('.pl-plancia .pl-cella').nth(80).click();
  await page.waitForTimeout(150);
  await verifica('il piccone ha tolto un gradino', await gradini() === voluti);
  await page.screenshot({ path: `${OUT}/a5-piccone.png` });
  await page.locator('.pl-plancia .pl-cella').filter({ has: page.locator('.pl-blocco:not(.pl-blocco--gradino)') }).first().click();
  await page.waitForTimeout(200);
  await verifica('il piccone non ha tolto un blocco normale', await blocchi() === prima - 1);
  await verifica(`dopo il piccone restano ${await gettoni()} gettoni, non 2`, await gettoni() === 2);
  await prendi('carriola');
  await page.locator('.pl-tray .pl-pezzo-presa').first().click();
  await page.waitForTimeout(200);
  await verifica(`dopo la carriola restano ${await gettoni()} gettoni, non 1`, await gettoni() === 1);
  const mano = await page.locator('.pl-tray .pl-pezzo-presa').count();
  await prendi('mensola');
  await page.locator('.pl-tray .pl-pezzo-presa').first().click();
  await page.waitForTimeout(200);
  await verifica('la mensola non ha preso il pezzo', await page.locator('.pl-mensola').count() === 1 && await page.locator('.pl-tray .pl-pezzo-presa').count() === mano - 1);
  await page.locator('.pl-mensola').click();
  await page.evaluate(() => window.localStorage.setItem('plinto:attrezzi', JSON.stringify({ versione: 1, disponibili: 1, riscossi: 45 })));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-plancia .pl-cella');
  await prendi('gessetto');
  await verifica(`dopo il gessetto restano ${await gettoni()} gettoni, non 0`, await gettoni() === 0);
  await page.screenshot({ path: `${OUT}/a5-gessetto.png` });
  await verifica('un attrezzo ha spostato la gradinata', await gradini() === voluti);
  await contesto.close();
}

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`);
  process.exit(1);
}
console.log('\nOK: l\'Arena si apre, si gioca e si spiega.');
process.exit(0);
