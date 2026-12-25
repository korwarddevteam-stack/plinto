/**
 * Il primo minuto (PO-072): una schermata sola, poi si gioca.
 *
 * Perche' esiste una prova a se'. Queste schermate le vede OGNI giocatore nuovo, una volta
 * sola: chi incontra un difetto qui e' nuovo, non sa che sia un difetto, e non torna indietro
 * a raccontarlo.
 *
 * Interruttori (App.jsx): GIOCA_DAL_PRIMO_TOCCO spento, cade il passo 2; PRIMA_MOSSA_MOSTRATA,
 * il 3; LEZIONI_QUANDO_SERVONO, il 4.
 *
 * Uso: npm run guida
 */

import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { REGOLE_GUIDA } from '../../src/config/intro.js';
import { PROVA } from '../../src/config/prova.js';
import { QUADRI } from '../../src/config/quadri.js';
import { iniziaQuadro, giocaNelQuadro, statoQuadro } from '../../src/core/quadro.js';
import { mossaCheChiude } from '../../src/core/lezioni.js';
import { createRng } from '../../src/core/rng.js';
import { preferenze, scegliMossa } from '../../src/sim/giocatore-quadri.mjs';
import { voceDelLivello } from '../../src/state/livelloAMeta.js';
import { origineDaCella } from '../../src/ui/useTrascinamento.js';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM
  ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
// Prima il collegamento stabile delle macchine di sviluppo (collaudo 1.21.25, O6: il
// percorso con il numero di versione cambia a ogni Playwright), poi quello vecchio; se
// nessuno c'e' (CI), decide Playwright.
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-guida';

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
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'it-IT' });
page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));

const pulsante = (nome) => page.getByRole('button', { name: nome });
const salvato = (chiave) => page.evaluate((k) => JSON.parse(window.localStorage.getItem(`plinto:${k}`)), chiave);

async function daCapo(ancora = '') {
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  // L'app scrive le impostazioni appena parte: si cancella dopo, non mentre.
  await page.waitForSelector('#root *');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.localStorage.clear());
  await page.goto('about:blank');
  await page.goto(INDIRIZZO + ancora, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-guida');
}

// ---------- 1. Una schermata, poche parole, la mossa che si vede ----------
await daCapo();
await page.screenshot({ path: `${OUT}/guida.png` });
const regole = await page.locator('.pl-intro__regole li').count();
if (regole !== REGOLE_GUIDA.length) errori.push(`GUIDA: ${regole} frasi invece di ${REGOLE_GUIDA.length}`);
if (await page.locator('.pl-guida .pl-esempio').count() !== 1) errori.push('GUIDA: manca l esempio animato');
const testo = (await page.locator('.pl-guida').innerText()).trim();
const parole = testo.split(/\s+/).length;
console.log(`1. guida: ${regole} frasi, ${parole} parole in tutto`);
// Erano 390. Il tetto non e' un gusto: e' la ragione per cui la guida e' stata rifatta.
if (parole > 45) errori.push(`GUIDA: ${parole} parole, il tetto e' 45`);
if (/\{[a-zA-Z]+\}|undefined|NaN/.test(testo)) errori.push('GUIDA: un testo e rotto');

// ---------- 2. «Gioca» porta sulla griglia, senza altri tocchi ----------
await pulsante(/^Gioca$/).click();
await page.waitForSelector('.pl-plancia, .pl-home, .pl-apertura', { timeout: 5000 }).catch(() => {});
const dentro = await page.locator('.pl-plancia').count() === 1;
console.log(`2. «Gioca» porta sulla griglia: ${dentro}`);
if (!Array.isArray((await salvato('settings')).lezioni)) errori.push('LEZIONI: chi comincia adesso non le avra');
if (!dentro) errori.push('GIOCA: dalla guida non si arriva sulla griglia con un tocco');

// ---------- 3. La mano, e la prima mossa che fa sparire una riga ----------
if (dentro) {
  const mano = await page.waitForSelector('.pl-mano', { state: 'attached', timeout: 3000 }).then(() => true, () => false);
  if (!mano) errori.push('MANO: nella prova la mano non mostra la prima mossa');
  const segnate = await page.locator('.pl-cella--segnata').evaluateAll((cc) => cc.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  if (!segnate.length) errori.push('MANO: nessuna casella segnata');
  else {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/mano.png` });
    // Il giocatore fa quello che la mano mostra: tocca il pezzo giusto, poi la griglia.
    const quale = await page.evaluate(() => {
      const x = parseFloat(document.querySelector('.pl-mano').style.left);
      return [...document.querySelectorAll('.pl-tray .pl-tray__posto')].findIndex((p) => { const r = p.getBoundingClientRect(); return r.left < x && x < r.right; });
    });
    const casa = await page.locator('.pl-tray .pl-pezzo-presa').nth(quale).boundingBox();
    const centro = { x: (Math.min(...segnate.map((c) => c.x)) + Math.max(...segnate.map((c) => c.x))) / 2, y: (Math.min(...segnate.map((c) => c.y)) + Math.max(...segnate.map((c) => c.y))) / 2 };
    await page.mouse.move(casa.x + casa.width / 2, casa.y + casa.height / 2);
    await page.mouse.down();
    await page.mouse.move(centro.x, centro.y + 60, { steps: 8 });
    if (await page.locator('.pl-mano').count()) errori.push('MANO: resta a schermo mentre si trascina');
    // Il pezzo sta sopra il dito: si scende finche' l'anteprima non cade sulle caselle segnate.
    for (let y = centro.y - 20; y < centro.y + 160; y += 6) {
      await page.mouse.move(centro.x, y);
      await page.waitForTimeout(20);
      if (await page.evaluate(() => [...document.querySelectorAll('.pl-cella--segnata')].every((c) => /anteprima/.test(c.className)))) break;
    }
    await page.mouse.up();
    await page.waitForTimeout(700);
    // L'obiettivo della prova sono le righe: la prima deve contare subito.
    const righe = Number(/(\d+)\s*\/\s*3/.exec(await page.locator('.pl-screen--gioco').innerText())?.[1] ?? 0);
    console.log(`3. la mano mostra il pezzo ${quale + 1}: dopo la mossa, righe sparite ${righe}`);
    if (righe < 1) errori.push('MANO: seguendola non sparisce nessuna riga');
    if (await page.locator('.pl-mano').count()) errori.push('MANO: resta anche dopo la prima mossa');
  }
}

// ---------- 4. Vinta la prova si arriva al livello 1, e la prova non conta ----------
/** Gioca la mossa del motore sulla partita a schermo: tocca il pezzo, poi la casella. */
async function giocaMossa(m, partita) {
  const pezzo = partita.hand[m.handIndex].shape;
  await page.locator('.pl-tray .pl-tray__posto').nth(m.handIndex).locator('.pl-pezzo-presa').click();
  // Il tocco sulla casella posa il pezzo centrato: si usa la stessa funzione del gioco al contrario.
  for (let r = 0; r < 9; r += 1) for (let c = 0; c < 9; c += 1) {
    const o = origineDaCella(pezzo, r, c);
    if (o.row === m.row && o.col === m.col) { await page.locator('.pl-plancia .pl-cella').nth(r * 9 + c).click(); return; }
  }
}
if (dentro && errori.length === 0) {
  let partita = iniziaQuadro(PROVA, { now: 0 });
  const prima = mossaCheChiude(partita, PROVA);
  partita = giocaNelQuadro(PROVA, partita, prima.handIndex, prima.row, prima.col, 0);
  const rng = createRng(1);
  while (!statoQuadro(PROVA, partita).finito) {
    const m = scegliMossa(partita, preferenze(PROVA), rng);
    await giocaMossa(m, partita);
    partita = giocaNelQuadro(PROVA, partita, m.handIndex, m.row, m.col, 0);
    await page.waitForTimeout(700);
  }
  const arrivato = await page.waitForSelector('.pl-apertura', { timeout: 9000 }).then(() => true, () => false);
  await page.screenshot({ path: `${OUT}/dopo-la-prova.png` });
  console.log(`4. vinta la prova in ${partita.stats.moves} mosse, si apre il livello 1: ${arrivato}`);
  if (!arrivato || !/Livello 1\b/i.test(await page.locator('.pl-apertura').innerText().catch(() => ''))) errori.push('PROVA: vinta la prova non si apre il livello 1');
  const progressi = await page.evaluate(() => Object.keys(window.localStorage).filter((k) => /progress|quadri|attrezzi/.test(k)).map((k) => window.localStorage.getItem(k)).join(' '));
  if (/"0":/.test(progressi)) errori.push('PROVA: la prova e finita nei progressi');
}

// ---------- 4b. La bomba si spiega quando arriva, una volta, senza fermare il gioco ----------
{
  const conBomba = QUADRI.find((q) => iniziaQuadro(q, { now: 0 }).hand.some((p) => p.bombe?.length));
  const apri = async (lezioni) => {
    await page.goto('about:blank');
    await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#root *');
    await page.evaluate(({ voce, impostazioni }) => {
      window.localStorage.clear();
      window.localStorage.setItem('plinto:settings', JSON.stringify(impostazioni));
      const livelli = Object.fromEntries(Array.from({ length: voce.numero }, (_, i) => [i + 1, { mosse: 12, punteggio: 300, tentativi: 1 }]));
      window.localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
      window.localStorage.setItem('plinto:partita-quadro', JSON.stringify(voce));
      window.localStorage.setItem('plinto:ripresa', JSON.stringify({ dove: 'quadro', quadro: voce.numero, quando: Date.now() }));
    }, {
      impostazioni: { versione: 2, introVista: true, grafica: 'leggera', lingua: 'it', ...(lezioni ? { lezioni } : {}) },
      voce: voceDelLivello(conBomba, iniziaQuadro(conBomba, { now: 0 }), false),
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.pl-plancia', { timeout: 6000 }).catch(() => errori.push('LEZIONI: il livello con la bomba non si apre'));
  };
  await apri([]);
  await page.waitForTimeout(1000);
  if (await page.locator('.pl-lezione').count()) errori.push('LEZIONI: la bomba si spiega prima della prima mossa, sopra l obiettivo');
  // La prima mossa con un pezzo senza bomba: la bomba resta fra i pezzi, e adesso si spiega.
  const senza = iniziaQuadro(conBomba, { now: 0 }).hand.findIndex((p) => !p.bombe?.length);
  await page.locator('.pl-tray .pl-tray__posto').nth(senza).locator('.pl-pezzo-presa').click();
  for (const cella of await page.locator('.pl-plancia .pl-cella').all()) {
    await cella.click();
    if (await page.locator('.pl-annulla').count()) break;
  }
  const lezione = await page.waitForSelector('.pl-lezione', { timeout: 3000 }).then((e) => e.getAttribute('data-lezione'), () => null);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/lezione.png` });
  console.log(`4b. livello ${conBomba.numero}, lezione a schermo: ${lezione}`);
  if (lezione !== 'bomba') errori.push(`LEZIONI: fra i pezzi c'e' una bomba e la lezione e' ${lezione}`);
  else {
    if (await page.locator('.pl-lezione').evaluate((l) => getComputedStyle(l).pointerEvents) !== 'none') errori.push('LEZIONI: la scheda prende i tocchi');
    await page.waitForSelector('.pl-lezione', { state: 'detached', timeout: 9000 }).catch(() => errori.push('LEZIONI: la scheda non se ne va da sola'));
    if (!(await salvato('settings')).lezioni?.includes('bomba')) errori.push('LEZIONI: la bomba non risulta spiegata');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.pl-plancia');
    await page.waitForTimeout(800);
    if (await page.locator('.pl-lezione').count()) errori.push('LEZIONI: dopo un riavvio la bomba si rispiega');
  }
  // Chi giocava gia' prima della 2.2.0 non ha il campo `lezioni`: non gli si spiega niente.
  await apri(null);
  await page.waitForTimeout(1000);
  if (await page.locator('.pl-lezione').count()) errori.push('LEZIONI: arrivano anche a chi giocava gia');
}

// ---------- 4c. Coricato si leggono le due frasi senza scorrere ----------
for (const misura of [{ width: 844, height: 390 }, { width: 640, height: 360 }]) {
  for (const grafica of ['leggera', '3d']) {
    await daCapo();
    await page.evaluate((g) => window.localStorage.setItem('plinto:settings', JSON.stringify({ versione: 2, introVista: false, lingua: 'it', grafica: g })), grafica);
    await page.setViewportSize(misura);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.pl-guida');
    await page.waitForTimeout(400);
    const avanzo = await page.locator('.pl-guida .pl-scroll').evaluate((n) => n.scrollHeight - n.clientHeight);
    await page.screenshot({ path: `${OUT}/guida-${misura.width}-${grafica}.png` });
    console.log(`4c. ${misura.width}x${misura.height} ${grafica}: ${avanzo} px da scorrere`);
    const sopra = await page.evaluate(() => { const [a, b] = ['.pl-esempio', '.pl-intro__regole'].map((q) => document.querySelector(q).getBoundingClientRect()); return Math.min(a.right - b.left, a.bottom - b.top); });
    if (sopra > 0) errori.push(`GUIDA: a ${misura.width}x${misura.height} ${grafica} l'esempio copre le frasi di ${Math.round(sopra)} px`);
    if (avanzo > 0) errori.push(`GUIDA: a ${misura.width}x${misura.height} ${grafica} restano ${avanzo} px da scorrere`);
  }
}
await page.setViewportSize({ width: 390, height: 844 });

// ---------- 4d. Nella prova «Riprova» non parla del livello 0 ----------
await daCapo();
await pulsante(/^Gioca$/).click();
await page.waitForSelector('.pl-plancia');
{
  const m = mossaCheChiude(iniziaQuadro(PROVA, { now: 0 }), PROVA);
  const forma = iniziaQuadro(PROVA, { now: 0 }).hand[m.handIndex].shape;
  await page.locator('.pl-tray .pl-tray__posto').nth(m.handIndex).locator('.pl-pezzo-presa').click();
  for (let i = 0; i < 81; i += 1) {
    const o = origineDaCella(forma, Math.floor(i / 9), i % 9);
    if (o.row === m.row && o.col === m.col) { await page.locator('.pl-plancia .pl-cella').nth(i).click(); break; }
  }
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /^Menu$/ }).first().click();
  await pulsante(/^Riprova$/).first().click();
  const domanda = await page.getByText(/Vuoi ricominciare/).first().innerText({ timeout: 3000 }).catch(() => 'nessuna domanda');
  console.log(`4d. la prova chiede: «${domanda}»`);
  if (domanda !== 'Vuoi ricominciare la prova?') errori.push(`PROVA: il menu chiede «${domanda}»`);
}

// ---------- 5. «Vai alla home», per sempre; e le regole restano rileggibili ----------
await daCapo();
await pulsante(/Vai alla home/).click();
await page.waitForSelector('.pl-home');
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('.pl-home, .pl-guida');
if (await page.locator('.pl-guida').count()) errori.push('HOME: la guida ricompare al riavvio');
await pulsante(/Come si gioca/).click();
await page.waitForSelector('.pl-pagina__titolo');
const aiuto = await page.locator('.pl-scroll').innerText();
for (const parola of ['bomba', 'Intreccio', 'Catena', 'Tinta']) if (!aiuto.includes(parola)) errori.push(`AIUTO: «${parola}» non si trova piu`);
console.log('5. «Vai alla home» porta alla home, e «Come si gioca» ha tutte le regole');

// ---------- 6. Un collegamento a una sfida ha la precedenza sulla prova ----------
await daCapo('#/sfida/2026-10-15');
await pulsante(/^Gioca$/).click();
const sfida = await page.waitForSelector('.pl-modalita--sfida', { timeout: 5000 }).then(() => true, () => false);
console.log(`6. dal collegamento a una sfida, «Gioca» apre la sfida: ${sfida}`);
if (!sfida) errori.push('SFIDA: il collegamento si perde nella guida');

// ---------- 7. I pulsanti si prendono col dito ----------
// Erano alti 15 px su ogni formato (collaudo 1.21.25, O4):
// sotto i 44 che il gate chiede a un bersaglio per il dito, sulla prima schermata che
// vede chi installa. Si misura il pulsante e si controlla che i suoi bordi siano DAVVERO
// suoi (elementFromPoint), e che «Avanti», sopra, resti intero: un'area di tocco che
// ruba il tocco al pulsante vicino sarebbe un difetto nuovo.
for (const [w, h] of [[360, 640], [390, 844], [640, 360]]) {
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'it-IT' });
  const p = await contesto.newPage();
  await p.goto(INDIRIZZO, { waitUntil: 'networkidle' });
  await p.evaluate(() => window.localStorage.clear());
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForSelector('.pl-guida__salta');
  const m = await p.evaluate(() => {
    const avanti = document.querySelector('.pl-guida__navigazione .pl-btn--primario');
    const dentro = (el, x, y) => { const chi = document.elementFromPoint(x, y); return !!chi && (chi === el || el.contains(chi)); };
    const pulsanti = [...document.querySelectorAll('.pl-guida__salta button')].map((b) => {
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2;
      return { nome: b.innerText.trim(), alto: r.height, bordi: dentro(b, x, r.top + 1) && dentro(b, x, r.bottom - 1) };
    });
    avanti.scrollIntoView({ block: 'center' });
    const rb = avanti.getBoundingClientRect();
    return { pulsanti, avantiIntero: dentro(avanti, rb.left + rb.width / 2, rb.bottom - 1) };
  });
  for (const b of m.pulsanti) {
    console.log(`7. ${w}x${h}: «${b.nome}» alto ${Math.round(b.alto)} px, bordi suoi ${b.bordi}`);
    if (b.alto < 44) errori.push(`SALTA: a ${w}x${h} «${b.nome}» e alto ${Math.round(b.alto)} px, sotto i 44 per il dito`);
    if (!b.bordi) errori.push(`SALTA: a ${w}x${h} i bordi di «${b.nome}» sono coperti da altro`);
  }
  if (!m.avantiIntero) errori.push(`SALTA: a ${w}x${h} il fondo di «Avanti» non e piu suo`);
  await contesto.close();
}

await browser.close();
if (server) server.kill();

console.log('\n================ ESITO ================');
if (errori.length === 0) {
  console.log('Primo minuto: una schermata, un tocco, e la prima mossa fa sparire una riga.');
} else {
  errori.forEach((e) => console.error(`PROBLEMA - ${e}`));
  process.exit(1);
}
