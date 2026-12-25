/**
 * La Sfida del giorno a trenta mosse (PO-073), nel gioco vero e con l'orologio spostato.
 *
 *  A  Il 2 gennaio 2027 la sfida di oggi dice quante mosse restano, e alla trentesima finisce: la plancia
 *     dice «Mosse finite», poi arriva il risultato con il punteggio di oggi. Grafica leggera e 3D.
 *  B  La sfida del 30 dicembre 2026, dall'archivio, alla trentesima mossa va avanti.
 *
 * Interruttore: SFIDA_A_MOSSE in src/core/sfida.js; spento, A e' rosso.
 * Uso: npm run e2e-sfida-mosse
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { MOSSE_SFIDA } from '../../src/core/sfida.js';
import { createGame, placePiece, serializeGame } from '../../src/core/engine.js';
import { quadroNumero } from '../../src/config/quadri.js';
import { createRng } from '../../src/core/rng.js';
import { preferenze, scegliMossa } from '../../src/sim/giocatore-quadri.mjs';
import { origineDaCella } from '../../src/ui/useTrascinamento.js';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM
  ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
// Prima il collegamento stabile delle macchine di sviluppo (collaudo 1.21.25, O6: il
// percorso con il numero di versione cambia a ogni Playwright), poi quello vecchio; se
// nessuno c'e' (CI), decide Playwright.
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-sfida-mosse';

async function serverRisponde() {
  try {
    const r = await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch { return false; }
}

let server = null;
if (!(await serverRisponde())) {
  const { spawn } = await import('node:child_process');
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'], {
    cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true,
  });
  chiudiAllUscita(server);
  for (let i = 0; i < 30 && !(await serverRisponde()); i += 1) {
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!(await serverRisponde())) {
    console.error('Impossibile avviare il server di sviluppo su', INDIRIZZO);
    process.exit(1);
  }
}

await mkdir(OUT, { recursive: true });
const errori = [];
const browser = await chromium.launch({ executablePath: ESEGUIBILE });

/** La sfida di quel giorno a `mosse` mosse fatte, giocata dal motore senza mai restare bloccata. */
function sfidaA(giorno, mosse) {
  const rng = createRng(7);
  const come = preferenze(quadroNumero(7));
  let partita = createGame({ seed: giorno, now: 0 });
  while (partita.stats.moves < mosse && partita.status === 'playing') {
    const m = scegliMossa(partita, come, rng);
    partita = placePiece(partita, m.handIndex, m.row, m.col, 0);
  }
  if (partita.status !== 'playing') throw new Error(`il motore si blocca prima di ${mosse} mosse`);
  return { partita, prossima: () => { const m = scegliMossa(partita, come, rng); return m; }, avanza(m) { partita = placePiece(partita, m.handIndex, m.row, m.col, 0); this.partita = partita; } };
}

async function giocata(giorno, grafica) {
  const contesto = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  await page.clock.install({ time: new Date('2027-01-02T12:00:00') });
  const s = sfidaA(giorno, MOSSE_SFIDA - 2);
  const vuota = new URL('vuota-di-prova', INDIRIZZO).href;
  await page.route(vuota, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
  await page.goto(vuota);
  await page.evaluate(({ g, p }) => {
    window.localStorage.setItem('plinto:settings', JSON.stringify({ versione: 2, introVista: true, lingua: 'it', grafica: g }));
    window.localStorage.setItem('plinto:partita-sfida', JSON.stringify(p));
  }, { g: grafica, p: serializeGame(s.partita) });
  await page.goto(`${INDIRIZZO}#/sfida/${giorno}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-plancia .pl-cella');
  await page.waitForTimeout(grafica === '3d' ? 1500 : 400);
  const muovi = async () => {
    const m = s.prossima();
    const forma = s.partita.hand[m.handIndex].shape;
    await page.locator('.pl-tray .pl-tray__posto').nth(m.handIndex).locator('.pl-pezzo-presa').click();
    let dove = null;
    for (let i = 0; i < 81 && dove === null; i += 1) {
      const o = origineDaCella(forma, Math.floor(i / 9), i % 9);
      if (o.row === m.row && o.col === m.col) dove = i;
    }
    await page.locator('.pl-plancia .pl-cella').nth(dove).click();
    s.avanza(m);
    await page.waitForTimeout(250);
  };
  return { contesto, page, muovi, s };
}

async function casoA(grafica) {
  const oggi = '2027-01-02';
  const { contesto, page, muovi, s } = await giocata(oggi, grafica);
  const nota = () => page.locator('.pl-modalita__nota').innerText();
  const prima = await nota();
  if (!/Restano 2 mosse/.test(prima)) errori.push(`A ${grafica}: a due mosse dalla fine si legge «${prima}»`);
  await page.screenshot({ path: `${OUT}/a-${grafica}.png` });
  await muovi();
  if (!/Resta 1 mossa/.test(await nota())) errori.push(`A ${grafica}: a una mossa dalla fine si legge «${await nota()}»`);
  await muovi();
  const perche = await page.locator('.pl-nessuno-entra').innerText({ timeout: 1500 }).catch(() => '');
  await page.screenshot({ path: `${OUT}/a-${grafica}-fine.png` });
  if (!/Mosse finite/i.test(perche)) errori.push(`A ${grafica}: alla trentesima mossa la plancia dice «${perche}»`);
  const finita = await page.waitForSelector('.pl-fine__numero', { timeout: 6000 }).then(() => true, () => false);
  if (!finita) errori.push(`A ${grafica}: alla trentesima mossa la sfida non finisce`);
  else await page.screenshot({ path: `${OUT}/a-${grafica}-esito.png` });
  const salvata = await page.evaluate((g) => JSON.parse(window.localStorage.getItem('plinto:sfide') ?? '{}').giorni?.[g]?.best, oggi);
  if (salvata !== s.partita.score) errori.push(`A ${grafica}: salvati ${salvata} punti, erano ${s.partita.score}`);
  console.log(`A ${grafica}: «${prima}» -> «${perche}», ${salvata} punti`);
  await contesto.close();
}

async function casoB() {
  const { contesto, page, muovi, s } = await giocata('2026-12-30', 'leggera');
  for (let i = 0; i < 3; i += 1) await muovi();
  if (await page.locator('.pl-nessuno-entra, .pl-fine__numero').count()) errori.push('B: la sfida del 2026 finisce a trenta mosse');
  if (/mosse/.test(await page.locator('.pl-modalita__nota').innerText())) errori.push('B: la sfida del 2026 conta le mosse');
  console.log(`B: la sfida del 30 dicembre 2026 e' a ${s.partita.stats.moves} mosse e va avanti`);
  await contesto.close();
}

await Promise.all([casoA('leggera'), casoA('3d'), casoB()]);
await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`);
  process.exit(1);
}
console.log('\nOK: la sfida nuova dura trenta mosse, quelle passate restano com\'erano.');
process.exit(0);
