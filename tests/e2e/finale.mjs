/**
 * La fine di un livello (PO-070) e la Catena solo dove serve (PO-071), nel gioco vero.
 *
 *  F1  Vinto un livello, l'esito si sente: dopo la comparsa della schermata partono delle note. Anche perso.
 *  F2  Le mosse avanzate si contano sulla griglia: il numero scende a zero, i blocchi scoppiano tutti, e
 *      l'esito dice quante erano. Un tocco salta il conto. Con le animazioni spente la griglia resta ferma.
 *      Nella grafica leggera e in 3D.
 *  F3  Barra della Catena, punti in testata e numeri che volano: solo nei livelli che chiedono punti o Catena.
 *
 * I suoni si CONTANO (oscillatori avviati), non si ascoltano: com'e' il timbro lo dice un orecchio.
 * Uso: npm run e2e-finale
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { QUADRI, quadroNumero } from '../../src/config/quadri.js';
import { coloreDi } from '../../src/core/grid.js';
import { iniziaQuadro, giocaNelQuadro, statoQuadro, mostraIPunti } from '../../src/core/quadro.js';
import { voceDelLivello } from '../../src/state/livelloAMeta.js';
import { posizioneMossa, sequenzaVincente } from '../../tools/sequenza-vincente.mjs';

const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-finale';
await mkdir(OUT, { recursive: true });
const errori = [];

async function serverRisponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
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
const browser = await chromium.launch({
  executablePath: ESEGUIBILE,
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

/** Un livello a una mossa dalla fine, aperto dalla home con il salvataggio di quella partita. */
async function apri(quadro, partita, { grafica = 'leggera', animazioni = true, w = 390, h = 844 } = {}) {
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(`console: ${m.text()}`); });
  await page.addInitScript(() => {
    window.plNote = [];
    const avvia = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function start(...a) { window.plNote.push(performance.now()); return avvia.apply(this, a); };
    // Il numero delle mosse e l'istante in cui compare l'esito, guardati a ogni cambio della
    // pagina e non a ogni fotogramma: la schermata di prova ferma i fotogrammi, e a computer carico i
    // numeri sparivano e il suono sembrava mancare.
    window.plMosse = []; window.plEsito = null;
    const guarda = () => {
      const n = document.querySelector('.pl-pausa-fine') && document.querySelector('.pl-testata__mosse, .pl-obiettivo__mosse strong')?.textContent;
      if (n && window.plMosse.at(-1) !== n) window.plMosse.push(n);
      if (!window.plEsito && document.querySelector('.pl-quadro-esito')) window.plEsito = performance.now();
    };
    new MutationObserver(guarda).observe(document, { subtree: true, childList: true, characterData: true });
  });
  const vuota = new URL('vuota-di-prova', INDIRIZZO).href;
  await page.route(vuota, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
  await page.goto(vuota);
  await page.evaluate(({ n, g, a, p }) => {
    window.localStorage.clear();
    window.localStorage.setItem('plinto:settings', JSON.stringify({
      versione: 2, introVista: true, lingua: 'it', animazioni: a, audio: true, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, grafica: g,
    }));
    const livelli = {};
    for (let i = 1; i < n; i += 1) livelli[i] = { mosse: 12, punteggio: 300, tentativi: 1 };
    window.localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
    window.localStorage.setItem('plinto:partita-quadro', JSON.stringify(p));
  }, { n: quadro.numero, g: grafica, a: animazioni, p: voceDelLivello(quadro, partita, false) });
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-home__menu');
  await page.getByRole('button', { name: new RegExp(`Livello ${quadro.numero}\\b`) }).first().click();
  await page.waitForSelector('.pl-plancia .pl-cella');
  await page.waitForTimeout(grafica === '3d' ? 1500 : 300);
  return { contesto, page };
}
async function gioca(page, mossa) {
  const p = await posizioneMossa(page, mossa);
  if (!p) return false;
  await page.mouse.move(p.px, p.py);
  await page.mouse.down();
  await page.mouse.move(p.cx, p.cy, { steps: 4 });
  await page.mouse.up();
  return true;
}
/** La partita del livello fino a una mossa dalla vittoria, l'ultima mossa e quante ne avanzano. */
function quasiVinta(quadro) {
  const mosse = sequenzaVincente(quadro, 60);
  if (!mosse) return null;
  let partita = iniziaQuadro(quadro, { now: 0 });
  for (const m of mosse.slice(0, -1)) partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
  const ultima = mosse.at(-1);
  const fine = giocaNelQuadro(quadro, partita, ultima.handIndex, ultima.row, ultima.col, 0);
  return { partita, ultima, fine, avanzate: statoQuadro(quadro, fine).mosseRimaste ?? 0 };
}
const colorati = (page) => page.locator('.pl-plancia .pl-blocco:not(.pl-blocco--masso):not(.pl-blocco--gradino):not(.pl-blocco--esploso)').count();
const suoniDopoLEsito = (page) => page.evaluate(() => window.plNote.filter((x) => x >= window.plEsito - 200).length); // l'effetto parte un fotogramma prima di chi guarda

/** Un livello semplice, vinto con almeno tre mosse avanzate e dei blocchi ancora sulla griglia. */
let scelto = null;
for (const quadro of QUADRI.slice(0, 12)) {
  if (mostraIPunti(quadro)) continue;
  const v = quasiVinta(quadro);
  if (v && v.avanzate >= 3 && v.fine.grid.filter((c) => coloreDi(c) > 0).length >= 4) { scelto = { quadro, ...v }; break; }
}
if (!scelto) { console.error('Nessun livello con mosse avanzate: la prova non prova nulla'); process.exit(1); }
const { quadro, partita, ultima, avanzate } = scelto;

async function vinto(grafica) {
  const dove = `F2 livello ${quadro.numero}, ${grafica}`;
  const { contesto, page } = await apri(quadro, partita, { grafica });
  await gioca(page, ultima);
  await page.waitForSelector('.pl-pausa-fine', { timeout: 4000 }).catch(() => errori.push(`${dove}: la mossa non ha chiuso il livello`));
  await page.waitForSelector('.pl-colpo-novita--finale', { timeout: 4000 }).catch(() => errori.push(`${dove}: le mosse avanzate non si contano`));
  // La scritta con due cifre: a 10 mosse toccava i bordi dello schermo.
  const [larga, schermo] = await page.evaluate(() => {
    const p = document.querySelector('.pl-colpo-novita--finale'); if (!p) return [0, 0];
    const copia = p.cloneNode(); copia.textContent = p.textContent.replace(/\d+/, '28'); copia.style.cssText = 'animation:none;left:0;right:auto;white-space:nowrap;visibility:hidden';
    p.after(copia); const l = copia.offsetWidth; copia.remove(); return [l, innerWidth];
  });
  if (larga > schermo * 0.93) errori.push(`${dove}: la scritta con 28 mosse e' larga ${larga} px su ${schermo}`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/f2-${grafica}.png` });
  await page.waitForFunction(() => window.plMosse.at(-1) === '0', null, { timeout: 6000 })
    .catch(async () => errori.push(`${dove}: il numero delle mosse si ferma a ${await page.evaluate(() => window.plMosse.join(' '))}`));
  if (grafica === 'leggera') {
    const restano = await colorati(page);
    if (restano) errori.push(`${dove}: a conto finito restano ${restano} blocchi`);
  }
  await page.waitForSelector('.pl-quadro-esito', { timeout: 8000 }).catch(() => errori.push(`${dove}: l'esito non arriva`));
  const viste = await page.evaluate(() => window.plMosse.map(Number));
  // Sotto carico un fotogramma puo' saltare un numero: si chiede che parta dall'inizio e scenda sempre.
  if (viste[0] !== avanzate || viste.some((x, i) => i && x >= viste[i - 1])) errori.push(`${dove}: contate ${viste.join(' ')}, erano ${avanzate}`);
  const detto = await page.locator('.pl-fine__avanzate').innerText().catch(() => '');
  if (!detto.includes(String(avanzate))) errori.push(`${dove}: l'esito dice «${detto}», le mosse avanzate erano ${avanzate}`);
  await page.waitForTimeout(400);
  const note = await suoniDopoLEsito(page);
  if (note < 4) errori.push(`F1 vinto, ${grafica}: dopo l'esito ${note} note`);
  await page.screenshot({ path: `${OUT}/f1-${grafica}.png` });
  await contesto.close();
}

async function saltato() {
  const { contesto, page } = await apri(quadro, partita);
  await gioca(page, ultima);
  await page.waitForSelector('.pl-colpo-novita--finale', { timeout: 4000 }).catch(() => {});
  const t0 = Date.now();
  await page.mouse.click(195, 700);
  await page.waitForSelector('.pl-quadro-esito', { timeout: 6000 }).catch(() => {});
  if (Date.now() - t0 > 700) errori.push(`F2: un tocco non salta il conto (${Date.now() - t0} ms)`);
  await contesto.close();
}

async function fermo() {
  const { contesto, page } = await apri(quadro, partita, { animazioni: false });
  await gioca(page, ultima);
  await page.waitForSelector('.pl-colpo-novita--finale', { timeout: 4000 }).catch(() => errori.push('F2: animazioni spente, le mosse avanzate non si dicono'));
  if (!(await colorati(page))) errori.push('F2: animazioni spente, la griglia scoppia lo stesso');
  await contesto.close();
}

async function perso() {
  // Una mossa sola rimasta e l'obiettivo lontano: qualunque mossa chiude il livello in sconfitta.
  const q = quadroNumero(quadro.numero);
  const p0 = iniziaQuadro(q, { now: 0 });
  const partitaPersa = { ...p0, stats: { ...p0.stats, moves: q.maxMosse - 1 } };
  const { contesto, page } = await apri(q, partitaPersa);
  await gioca(page, sequenzaVincente(q, 60)[0]);
  await page.waitForSelector('.pl-quadro-esito', { timeout: 6000 }).catch(() => errori.push('F1 perso: l\'esito non arriva'));
  await page.waitForTimeout(400);
  if (await page.locator('.pl-quadro-esito--vinto').count()) errori.push('F1 perso: il livello risulta vinto, la prova non prova nulla');
  const note = await suoniDopoLEsito(page);
  if (note < 3) errori.push(`F1 perso: dopo l'esito ${note} note`);
  await contesto.close();
}

async function catena(numero, grafica) {
  const q = quadroNumero(numero);
  const v = quasiVinta(q);
  if (!v) { errori.push(`F3: il motore non supera il ${numero}`); return; }
  const { contesto, page } = await apri(q, v.partita, { grafica });
  const attesi = mostraIPunti(q);
  const visibile = async (s) => (await page.locator(`${s}:visible`).count()) > 0;
  const dove = `F3 livello ${numero}, ${grafica}`;
  if (await visibile('.pl-catena') !== attesi) errori.push(`${dove}: la barra della Catena ${attesi ? 'manca' : 'si vede'}`);
  const punti = grafica === '3d' ? '.pl-testata__punti' : '.pl-hud__punteggio';
  if (await visibile(punti) !== attesi) errori.push(`${dove}: i punti ${attesi ? 'mancano' : 'si vedono'}`);
  if (!(await visibile('.pl-hud__menu, .pl-testata__plinto'))) errori.push(`${dove}: il menu e' sparito coi punti`);
  await page.screenshot({ path: `${OUT}/f3-${numero}-${grafica}.png` });
  await gioca(page, v.ultima);
  const volano = await page.waitForSelector('.pl-punti-volanti', { timeout: attesi ? 3000 : 900 }).then(() => true, () => false);
  if (volano !== attesi) errori.push(`${dove}: i punti della mossa ${attesi ? 'non volano' : 'volano'}`);
  await contesto.close();
}

const conPunti = QUADRI.find((q) => q.numero > 12 && mostraIPunti(q)).numero;
console.log(`Livello ${quadro.numero}: ${avanzate} mosse avanzate. Con punti o Catena: ${QUADRI.filter(mostraIPunti).length} livelli su ${QUADRI.length}.`);
const prove = [
  () => vinto('leggera'), () => vinto('3d'), saltato, fermo, perso,
  () => catena(quadro.numero, 'leggera'), () => catena(quadro.numero, '3d'), () => catena(conPunti, 'leggera'), () => catena(conPunti, '3d'),
];
// Due alla volta: di piu', il 3D disegnato dal processore salta fotogrammi e il conto non si vede.
await Promise.all([0, 1].map(async (c) => { for (let i = c; i < prove.length; i += 2) await prove[i](); }));
await browser.close();
if (errori.length) { console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`); process.exit(1); }
console.log('La fine dei livelli si sente e si conta; Catena e punti solo dove servono.');
process.exit(0);
