/** Gioca la prova costruita in un browser vero e fotografa. Uso: node prove/piazza/gioca.mjs <html> <cartella> <id> [livello 0-2] [larghezza] [altezza] [leggera] */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { GRUPPI } from './livelli.js';
import { preferenze, scegliMossa } from '../../src/sim/giocatore-quadri.mjs';
import { deserializeGame } from '../../src/core/engine.js';
import { statoQuadro } from '../../src/core/quadro.js';
import { createRng } from '../../src/core/rng.js';
import { tempiDelFilm } from '../../src/core/novita.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , pagina, cartella, id, quale = 0, larga = 390, alta = 844, leggera = ''] = process.argv;
mkdirSync(cartella, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(larga), height: Number(alta) }, hasTouch: true });
const errori = []; page.on('pageerror', (e) => errori.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
const gruppo = GRUPPI.find((x) => x.id === id); const q = gruppo.livelli[quale];
await page.addInitScript(([k, n]) => localStorage.setItem('plinto:prova-piazza', JSON.stringify({ [k]: n })), [id, Number(quale)]);
await page.goto(`file://${pagina}${leggera ? '?leggera' : ''}`);
await page.waitForSelector('.prova__carta');
const foto = (n) => page.screenshot({ path: `${cartella}/${id}${quale}-${n}.jpg`, type: 'jpeg', quality: 82 });
if (id === 'mosaico' && !Number(quale)) { await foto('menu'); await page.locator('.prova .pl-scroll').evaluate((n) => n.scrollTo(0, 9999)); await foto('menu2'); }
await page.locator(`[data-id=${id}]`).click(); await page.waitForTimeout(1500); await foto('0-regole');
await page.getByRole('button', { name: 'Gioca' }).click();
if (!leggera) await page.waitForSelector('.pl-tavolo-tre[data-pronta] canvas'); await page.waitForTimeout(700);
await foto('1-inizio');
const rng = createRng(5); const pref = preferenze(q); let fatte = 0; const visti = {};
while (fatte < 60 && !(await page.locator('.prova__esito').count())) {
  const s = await page.evaluate(() => { const p = window.partitaDiProva; const z = (x) => x && { ...x }; return { ...p, grid: [...p.grid], hand: p.hand.map(z), manoSuccessiva: p.manoSuccessiva?.map(z), lastMove: null }; });
  const partita = deserializeGame(s); if (statoQuadro(q, partita).finito) break;
  const m = scegliMossa(partita, pref, rng); if (!m) break;
  const pezzo = partita.hand[m.handIndex];
  await page.locator('.pl-tray__posto').nth(m.handIndex).locator('button').click();
  const dove = [m.row + Math.floor((pezzo.shape.height - 1) / 2), m.col + Math.floor((pezzo.shape.width - 1) / 2)];
  await page.locator(`.pl-cella[data-riga="${dove[0]}"][data-colonna="${dove[1]}"]`).click({ force: true });
  await page.waitForTimeout(60);
  const film = await page.evaluate(() => { const l = window.partitaDiProva.lastMove; return l ? { n: l.moveNumber, o: l.origin, chiusi: l.groups.length, film: l.film.map((p) => ({ tipo: p.tipo })) } : null; });
  if (!film || film.n !== partita.stats.moves + 1 || film.o.row !== m.row || film.o.col !== m.col) { errori.push(`${id}: mossa non presa a ${dove}`); break; }
  fatte += 1;
  const nuovo = film.film.find((p) => (visti[p.tipo] ?? 0) < 1);
  if (nuovo) {
    const { quando, fine } = tempiDelFilm(film.film, film.chiusi > 0); const k = film.film.indexOf(nuovo); visti[nuovo.tipo] = 1;
    await page.waitForTimeout(quando[k] + 180); await foto(`2-${nuovo.tipo}`); await page.waitForTimeout(Math.max(100, fine - quando[k]));
  } else await page.waitForTimeout(150);
  if (fatte === 6 || fatte === 12) await foto(`3-mossa${fatte}`);
}
await page.waitForSelector('.prova__esito', { timeout: 8000 }).catch(() => errori.push(`${id}: nessun esito dopo ${fatte} mosse`));
await foto('4-esito');
console.log(id, quale, leggera, fatte, 'mosse,', await page.locator('.prova__esito h2').textContent().catch(() => '-'), errori.length ? errori.join(' | ') : 'nessun errore');
await browser.close();
