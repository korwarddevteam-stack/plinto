/**
 * La Piazza (PO-092): la quarta opera nel gioco vero.
 *
 *  P1  Un livello per ogni regola, e uno con tutte e tre, si vince col mouse in verticale, su un
 *      telefono basso e coricato: a ogni mossa la griglia mostra le fontane, i mattoni e le tessere
 *      che conta il motore, e la vittoria si salva.
 *  P2  Il piccone toglie un mattone e scopre il mosaico; su una fontana non fa niente e non costa.
 *  P3  «Come si gioca» spiega le tre regole e PLINTO Expert, in due lingue.
 *
 * Uso: npm run e2e-piazza
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { quadroNumero, OPERE, QUADRI } from '../../src/config/quadri.js';
import { traduttore } from '../../src/i18n/index.js';
import { FONTANA, eMattone, rowOf, colOf } from '../../src/core/grid.js';
import { posizioneMossa, sequenzaVincente } from '../../tools/sequenza-vincente.mjs';
import { iniziaQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { scavaCella } from '../../src/core/engine.js';
import { voceDelLivello } from '../../src/state/livelloAMeta.js';
import { avvisiVistiConExpert } from '../../src/persistence/progressi.js';
import { apriVuota } from '../../tools/pagina-vuota.mjs';

const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome']
  .find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-piazza';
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
const PIAZZA = OPERE.find((o) => o.id === 'piazza');

async function apri({ fino, lingua = 'it', w = 360, h = 640, gettoni = 0 }) {
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: lingua === 'it' ? 'it-IT' : 'en-GB' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(`console: ${m.text()}`); });
  await apriVuota(page, INDIRIZZO);
  await page.evaluate(({ n, l, visti, g }) => {
    window.localStorage.clear();
    window.localStorage.setItem('plinto:settings', JSON.stringify({
      versione: 2, introVista: true, lingua: l, animazioni: false, audio: false, grafica: 'leggera', operaInCorso: 'piazza',
      ...Object.fromEntries(visti.map((k) => [k, true])),
    }));
    const livelli = {};
    for (let i = 1; i <= n; i += 1) livelli[i] = { mosse: 12, punteggio: 300, tentativi: 1 };
    window.localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
    if (g) window.localStorage.setItem('plinto:attrezzi', JSON.stringify({ versione: 1, disponibili: g, riscossi: Math.floor(n / 5) }));
  }, { n: fino, l: lingua, visti: avvisiVistiConExpert(), g: gettoni });
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-home__menu');
  return { contesto, page };
}

async function entra(page, n) {
  await page.getByRole('button', { name: new RegExp(`^Livello ${n}$`, 'i') }).click();
  await page.waitForSelector('.pl-apertura');
  await page.getByRole('button', { name: /^Gioca/ }).first().click();
  await page.waitForSelector('.pl-plancia .pl-cella');
}
/** Quello che si legge sulla griglia, dalle etichette delle caselle: e' anche quello che sente chi non vede. */
const t = traduttore('it');
const conta = (page, chiave) => page.locator(`.pl-plancia .pl-cella[aria-label*="${t(`a11y.${chiave}`)}"]`).count();

const tipi = (q) => q.novita?.tipi ?? [];
const primo = (prova) => QUADRI.find((q) => q.numero >= PIAZZA.da && prova(tipi(q)))?.numero;
const casi = [
  [primo((x) => x.join() === 'mattoni'), 360, 640],
  [primo((x) => x.join() === 'mosaico'), 412, 915],
  [primo((x) => x.join() === 'fontane'), 800, 360],
  [primo((x) => x.length === 3), 360, 640],
  [PIAZZA.a, 412, 915],
];
await Promise.all(casi.map(async ([n, w, h]) => {
  const dove = `P1 livello ${n} a ${w}x${h}`;
  const quadro = quadroNumero(n);
  const mosse = quadro && sequenzaVincente(quadro);
  if (!mosse) { errori.push(`${dove}: il motore non lo supera: la prova non prova nulla`); return; }
  const { contesto, page } = await apri({ fino: n - 1, w, h });
  await entra(page, n);
  await page.screenshot({ path: `${OUT}/p1-${n}-${w}x${h}-inizio.png` });
  let partita = iniziaQuadro(quadro, { now: 0 });
  for (const [i, mossa] of mosse.entries()) {
    const p = await posizioneMossa(page, mossa);
    if (!p) { errori.push(`${dove}: alla mossa ${i + 1} il pezzo non si trova`); break; }
    await page.mouse.move(p.px, p.py);
    await page.mouse.down();
    await page.mouse.move(p.cx, p.cy, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(60);
    partita = giocaNelQuadro(quadro, partita, mossa.handIndex, mossa.row, mossa.col, 0);
    if (i === mosse.length - 1) break;
    const [fontane, mattoni] = [await conta(page, 'cellaFontana'), await conta(page, 'cellaMattone')];
    const attese = [partita.grid.filter((v) => v === FONTANA).length, partita.grid.filter(eMattone).length];
    if (fontane !== attese[0] || mattoni !== attese[1]) {
      errori.push(`${dove}: dopo la mossa ${i + 1} si leggono ${fontane} fontane e ${mattoni} mattoni, il motore ne conta ${attese}`);
      break;
    }
    if (i === Math.floor(mosse.length / 2)) await page.screenshot({ path: `${OUT}/p1-${n}-${w}x${h}-meta.png` });
  }
  await page.waitForSelector('.pl-quadro-esito, .pl-trionfo', { timeout: 8000 }).catch(() => {});
  if (!(await page.locator('.pl-quadro-esito, .pl-trionfo').count())) errori.push(`${dove}: finite le mosse, il livello non risulta vinto`);
  await page.screenshot({ path: `${OUT}/p1-${n}-${w}x${h}-fine.png` });
  if (!(await page.evaluate((k) => JSON.parse(window.localStorage.getItem('plinto:quadri')).livelli[k]?.mosse, n))) errori.push(`${dove}: la vittoria non e' stata salvata`);
  await contesto.close();
  console.log(`${dove}: ${tipi(quadro).join(', ')}, vinto in ${mosse.length} mosse`);
}));

console.log('P2. Il piccone: il mattone se ne va, la fontana no e non costa...');
{
  const n = primo((x) => x.includes('mattoni') && x.includes('fontane'));
  const quadro = quadroNumero(n);
  const { grid } = iniziaQuadro(quadro, { now: 0 });
  const { contesto, page } = await apri({ fino: n - 1, w: 390, h: 844, gettoni: 3 });
  await entra(page, n);
  const gettoni = () => page.evaluate(() => window.localStorage.getItem('plinto:attrezzi'));
  const scava = async (i) => {
    await page.locator('.pl-attrezzi__pastiglia').click();
    await page.getByRole('button', { name: new RegExp(t('attrezzi.piccone')) }).click();
    await page.locator('.pl-plancia .pl-cella').nth(i).click();
    await page.waitForTimeout(150);
  };
  const prima = [await conta(page, 'cellaFontana'), await conta(page, 'cellaMattone'), await gettoni()];
  const fontana = grid.indexOf(FONTANA);
  await scava(fontana);
  if (await conta(page, 'cellaFontana') !== prima[0]) errori.push('P2: il piccone ha tolto una fontana');
  if (await gettoni() !== prima[2]) errori.push('P2: il piccone sulla fontana ha speso un gettone');
  // Il piccone e' ancora in mano: si tocca direttamente il mattone.
  const mattone = grid.findIndex(eMattone);
  await page.locator('.pl-plancia .pl-cella').nth(mattone).click();
  await page.waitForTimeout(150);
  if (await conta(page, 'cellaMattone') !== prima[1] - 1) errori.push(`P2: il piccone non ha tolto il mattone in riga ${rowOf(mattone) + 1}, colonna ${colOf(mattone) + 1}`);
  if (await gettoni() === prima[2]) errori.push('P2: il piccone sul mattone non ha speso il gettone');
  await contesto.close();
}

console.log('P2. L\'ultimo mattone tolto col piccone: il livello e\' vinto e si salva...');
{
  const n = QUADRI.find((q) => q.numero >= PIAZZA.da && tipi(q).join() === 'mattoni' && q.obiettivi.every((o) => o.tipo === 'mattoni')).numero;
  const quadro = quadroNumero(n);
  let partita = iniziaQuadro(quadro, { now: 0 });
  const mattoni = [...partita.grid.keys()].filter((i) => eMattone(partita.grid[i]));
  const ultimo = mattoni.pop();
  for (const i of mattoni) partita = scavaCella(partita, i);
  const { contesto, page } = await apri({ fino: n - 1, w: 390, h: 844, gettoni: 3 });
  await page.evaluate((v) => window.localStorage.setItem('plinto:partita-quadro', JSON.stringify(v)), voceDelLivello(quadro, partita));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: new RegExp(`Livello ${n}$`, 'i') }).first().click();
  await page.waitForSelector('.pl-plancia .pl-cella');
  await page.locator('.pl-attrezzi__pastiglia').click();
  await page.getByRole('button', { name: new RegExp(t('attrezzi.piccone')) }).click();
  await page.locator('.pl-plancia .pl-cella').nth(ultimo).click();
  await page.waitForSelector('.pl-quadro-esito', { timeout: 6000 }).catch(() => errori.push('P2: tolto l\'ultimo mattone col piccone, il livello non finisce'));
  await page.screenshot({ path: `${OUT}/p2-ultimo-mattone.png` });
  if (!(await page.evaluate((k) => JSON.parse(window.localStorage.getItem('plinto:quadri')).livelli[k], n))) errori.push('P2: la vittoria col piccone non e\' stata salvata');
  await contesto.close();
}

console.log('P3. «Come si gioca» spiega le tre regole e PLINTO Expert...');
for (const lingua of ['it', 'en']) {
  const tt = traduttore(lingua);
  const { contesto, page } = await apri({ fino: 3, lingua });
  await page.getByRole('button', { name: tt('aiuto.titolo') }).click();
  const testo = await page.locator('.pl-scroll').innerText();
  for (const k of ['aiuto.mosaico', 'aiuto.fontane', 'aiuto.mattoni']) if (!testo.includes(tt(k))) errori.push(`P3 (${lingua}): manca ${k}`);
  if (!testo.includes('PLINTO Expert')) errori.push(`P3 (${lingua}): manca PLINTO Expert`);
  if (/\{\w+\}/.test(testo)) errori.push(`P3 (${lingua}): un segnaposto e' rimasto a schermo: ${testo.match(/.{20}\{\w+\}/)?.[0]}`);
  await contesto.close();
}

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi:`);
  errori.forEach((e) => console.error(` - ${e}`));
  process.exit(1);
}
console.log('\nTutto a posto: le regole della Piazza si giocano, si leggono e si spiegano.');
