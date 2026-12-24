/** Gioca la prova costruita, in un browser vero, e fotografa. Uso: node prove/novita/gioca.mjs <html> <cartella> [id] [larghezza] [altezza] */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { PROPOSTE } from './livelli.js';
import { scegli } from './misura.mjs';
import { preferenze } from '../../src/sim/giocatore-quadri.mjs';
import { deserializeGame } from '../../src/core/engine.js';
import { statoQuadro } from '../../src/core/quadro.js';
import { createRng } from '../../src/core/rng.js';
import { tempiDelFilm } from '../../src/core/novita.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , pagina, cartella, solo, larga = 390, alta = 844] = process.argv;
mkdirSync(cartella, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(larga), height: Number(alta) }, hasTouch: true });
const errori = []; page.on('pageerror', (e) => errori.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await page.goto(`file://${pagina}`);
await page.waitForSelector('.prova__carta');
const foto = (n) => page.screenshot({ path: `${cartella}/${n}.jpg`, type: 'jpeg', quality: 82 });
if (!solo) { await foto('menu'); await page.locator('.prova .pl-scroll').evaluate((n) => n.scrollTo(0, 9999)); await foto('menu-2'); }
for (const g of Object.values(PROPOSTE).flat().filter((x) => !solo || x.id === solo)) {
  await page.locator(`[data-id=${g.id}]`).click(); await foto(`${g.id}-0-regole`);
  await page.getByRole('button', { name: 'Gioca' }).click();
  await page.waitForSelector('.pl-tavolo-tre[data-pronta] canvas'); await page.waitForTimeout(700);
  await foto(`${g.id}-1-inizio`);
  const q = g.livelli[0]; const rng = createRng(5); let visti = 0; const pref = preferenze(q); let fatte = 0;
  while (fatte < 40 && !(await page.locator('.prova__esito').count())) {
    const s = await page.evaluate(() => { const p = window.partitaDiProva; const z = (x) => x && { ...x }; return { ...p, grid: [...p.grid], hand: p.hand.map(z), manoSuccessiva: p.manoSuccessiva?.map(z), lastMove: null }; });
    const partita = deserializeGame(s); const m = scegli(partita, q, pref, rng);
    if (!m || statoQuadro(q, partita).finito) break;
    const pezzo = partita.hand[m.i];
    await page.locator('.pl-tray__posto').nth(m.i).locator('button').click();
    // Il tocco appoggia il pezzo col centro sulla casella: si prova finche' l'origine e' quella voluta.
    const dove = [m.r + Math.floor((pezzo.shape.height - 1) / 2), m.c + Math.floor((pezzo.shape.width - 1) / 2)];
    await page.locator(`.pl-cella[data-riga="${dove[0]}"][data-colonna="${dove[1]}"]`).click({ force: true });
    await page.waitForTimeout(60);
    const film = await page.evaluate(() => { const l = window.partitaDiProva.lastMove; return l ? { n: l.moveNumber, o: l.origin, tipi: l.film.map((p) => p.tipo), chiusi: l.groups.length, film: l.film.map((p) => ({ tipo: p.tipo })) } : null; });
    if (!film || film.n !== partita.stats.moves + 1) { errori.push(`${g.id}: mossa non presa a ${dove}`); break; }
    if (film.o.row !== m.r || film.o.col !== m.c) errori.push(`${g.id}: origine ${film.o.row},${film.o.col} invece di ${m.r},${m.c}`);
    fatte += 1;
    if (film.tipi.length && visti < 3) {
      const { quando, fine } = tempiDelFilm(film.film, film.chiusi > 0); let ora = 60;
      for (let k = 0; k < Math.min(3, film.tipi.length); k += 1) { const voluto = quando[k] + 260; if (voluto > ora) { await page.waitForTimeout(voluto - ora); ora = voluto; } await foto(`${g.id}-2-${visti}${k}-${film.tipi[k]}`); }
      visti += 1; await page.waitForTimeout(Math.max(100, fine - ora));
    } else await page.waitForTimeout(250);
    if (fatte === 5) await foto(`${g.id}-3-a-meta`);
    await page.waitForTimeout(film.tipi.length ? 500 : 100);
  }
  await page.waitForSelector('.prova__esito', { timeout: 6000 }).catch(() => errori.push(`${g.id}: nessun esito dopo ${fatte} mosse`));
  await foto(`${g.id}-4-esito`);
  console.log(g.id, fatte, 'mosse,', await page.locator('.prova__esito h2').textContent().catch(() => '-'));
  await page.getByRole('button', { name: 'Tutte le prove' }).click();
}
console.log(errori.length ? errori.join('\n') : 'nessun errore'); await browser.close();
