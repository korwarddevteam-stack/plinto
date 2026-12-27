/**
 * Le scene delle opere (src/ui/Scena.jsx, src/styles/mondi.css).
 *
 * PERCHE' ESISTE. Una scena disegnata dietro ai testi e' il modo piu' facile di rendere
 * illeggibile un gioco senza accorgersene: `npm run contrasti` legge i colori dal foglio di
 * stile, e un disegno non e' un colore. Qui si misurano i PIXEL: si nascondono le scritte, si
 * fotografa cosa hanno sotto e si calcola il contrasto col loro colore vero.
 *
 * Tre domande:
 *  1. ogni opera ha la sua scena, e cresce con i livelli (una parte ogni dieci);
 *  2. i testi restano sopra 4.5:1 (3:1 se grandi) sul punto piu' chiaro che hanno dietro;
 *  3. la home non scorre, e la scena non si prende i tocchi;
 *  4. in home e in cima alla mappa l'opera si vede intera o non si vede, in ogni formato
 *     (collaudo 1.24.0: a 360x740 della Torre restava la base).
 *
 * Fatta fallire di proposito: con SCENE_DELLE_OPERE spento manca la scena (domanda 1); con
 * l'opacita' del fondale a 0.75 i testi scendono sotto soglia (domanda 2).
 *
 * Uso: npm run e2e-scene
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { contrasti } from '../../tools/contrasto-pixel.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';

const errori = [];
const controlla = (cosa, ok) => { if (!ok) errori.push(cosa); };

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

const browser = await chromium.launch({ executablePath: ESEGUIBILE });

/** Il gioco con i primi `superati` livelli fatti, in un contesto pulito. */
async function apri(superati, viewport) {
  const contesto = await browser.newContext({ viewport, locale: 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`ERRORE DI PAGINA: ${e.message}`));
  const livelli = {};
  for (let n = 1; n <= superati; n += 1) livelli[n] = { mosse: 9, punteggio: 400, tentativi: 1 };
  await page.addInitScript((quadri) => {
    if (sessionStorage.getItem('pronto')) return;
    sessionStorage.setItem('pronto', '1');
    localStorage.setItem('plinto:settings', JSON.stringify({
      introVista: true, lingua: 'it', audio: false, vibrazione: false, animazioni: false,
      torreVista: true, arenaVista: true,
    }));
    localStorage.setItem('plinto:quadri', JSON.stringify(quadri));
  }, { versione: 1, livelli });
  await page.goto(INDIRIZZO, { waitUntil: 'networkidle' });
  await page.waitForSelector('.pl-home');
  // Gli avvisi di un'opera nuova stanno sopra la home: qui non interessano.
  const nonOra = page.getByRole('button', { name: /^Non ora$/ });
  if (await nonOra.count()) await nonOra.click();
  return { page, chiudi: () => contesto.close() };
}

async function misura(dove, page) {
  const esiti = await contrasti(page);
  controlla(`${dove}: nessun testo misurato, il controllo non sta guardando niente`, esiti.length > 0);
  const sotto = esiti.filter((e) => e.rapporto < e.soglia);
  sotto.forEach((e) => errori.push(`${dove}: «${e.testo}» ${e.rapporto.toFixed(2)}:1, serve ${e.soglia}`));
  const peggiore = esiti.reduce((a, b) => (b.rapporto / b.soglia < a.rapporto / a.soglia ? b : a), esiti[0]);
  console.log(`  ${dove.padEnd(28)} ${String(esiti.length).padStart(3)} testi, il peggiore ${peggiore?.rapporto.toFixed(2)}:1 «${peggiore?.testo}»`);
}

const GRANDE = { width: 390, height: 844 };
await Promise.all([['ponte', 0], ['torre', 100], ['arena', 200], ['piazza', 300]].map(async ([opera, base]) => {
  for (const fatti of [0, 47, 95]) {
    const { page, chiudi } = await apri(base + fatti, GRANDE);
    const dove = `${opera} ${fatti}`;
    const eroe = page.locator('.pl-home .pl-scena--eroe');
    if (await eroe.count() !== 1) { errori.push(`${dove}: la home non ha la scena`); await chiudi(); continue; }
    controlla(`${dove}: la home mostra la scena di un'altra opera`, await eroe.getAttribute('data-opera') === opera);
    controlla(`${dove}: ${await eroe.locator('[data-stato="fatta"]').count()} parti fatte invece di ${Math.floor(fatti / 10)}`,
      await eroe.locator('[data-stato="fatta"]').count() === Math.floor(fatti / 10));
    controlla(`${dove}: la parte in corso non si vede`,
      await eroe.locator('[data-stato="in-corso"]').count() === (fatti % 10 ? 1 : 0));
    const alta = (await eroe.boundingBox()).height;
    controlla(`${dove}: la scena della home e' alta ${alta} px, troppo poco per leggersi`, alta >= 110);
    await misura(`${dove}, home`, page);

    await page.getByRole('button', { name: /^Mappa dei livelli/ }).click();
    await page.waitForSelector('.pl-tappa--qui');
    controlla(`${dove}: la mappa non ha la scena`, await page.locator('.pl-mappa__scena').getAttribute('data-opera') === opera);
    await misura(`${dove}, mappa`, page);
    await page.evaluate(() => { document.querySelector('.pl-scroll').scrollTop = 0; });
    await misura(`${dove}, mappa in cima`, page);
    if (fatti === 0 && base === 0) {
      await page.getByRole('tab', { name: /Arena/ }).click();
      controlla('scheda Arena: il mondo dietro alla mappa non cambia', await page.locator('.pl-mondo--arena').count() === 1);
      await page.getByRole('tab', { name: /Ponte/ }).click();
    }
    await page.locator('.pl-tappa--qui').click();
    await page.waitForSelector('.pl-apertura');
    await misura(`${dove}, apertura`, page);
    await page.getByRole('button', { name: /^Gioca$/ }).click();
    await page.waitForSelector('.pl-plancia');
    controlla(`${dove}: il gioco non ha il mondo di ${opera}`, await page.locator(`.pl-mondo--${opera} .pl-plancia`).count() === 1);
    await misura(`${dove}, gioco`, page);
    await chiudi();
  }
}));

/** Il disegno e' 3:1 e riempie il suo spazio: se e' piu' largo di cosi' ha perso la cima. */
async function intera(dove, page, selettore) {
  const m = await page.locator(`${selettore} svg`).evaluate((n) => { const r = n.getBoundingClientRect(); return [r.width, r.height]; });
  const [w, h] = m;
  console.log(`  ${dove.padEnd(34)} ${h ? `${Math.round(w)}x${Math.round(h)}` : 'niente disegno'}`);
  if (!h) return;
  controlla(`${dove}: l'opera e' tagliata in alto (${Math.round(w)}x${Math.round(h)})`, w / h <= 3.03);
  controlla(`${dove}: la scena e' alta ${Math.round(h)} px, troppo poco per leggersi`, h >= 90);
}
await Promise.all([[360, 740], [360, 780], [412, 760], [1366, 768], [768, 1024], [640, 360], [915, 412]].map(async ([width, height]) => {
  const { page, chiudi } = await apri(195, { width, height });
  await intera(`home ${width}x${height}`, page, '.pl-home__scena');
  await page.getByRole('button', { name: /^Mappa dei livelli/ }).click();
  await page.waitForSelector('.pl-mappa__scena');
  await intera(`mappa ${width}x${height}`, page, '.pl-mappa__scena');
  await chiudi();
}));

// La home entra nello schermo anche con la scena, e la scena non si prende i tocchi.
for (const viewport of [{ width: 360, height: 640 }, { width: 360, height: 720 }, { width: 360, height: 740 }, { width: 1366, height: 768 }, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
  const { page, chiudi } = await apri(47, viewport);
  const [alta, dentro] = await page.locator('.pl-home').evaluate((n) => [n.scrollHeight, n.clientHeight]);
  controlla(`home ${viewport.width}x${viewport.height}: scorre di ${alta - dentro} px`, alta <= dentro);
  const tocchi = await page.locator('.pl-scena').evaluateAll((tutte) => tutte.map((n) => getComputedStyle(n).pointerEvents));
  controlla('la scena prende i tocchi', tocchi.every((v) => v === 'none'));
  await chiudi();
}

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi con le scene delle opere:`);
  errori.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log('\nScene delle opere: ogni opera ha la sua, cresce con i livelli, e i testi si leggono.');
process.exit(0);
