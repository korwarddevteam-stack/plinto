/**
 * PLINTO su iPhone: i difetti trovati nel simulatore il 31 dicembre 2026 non devono tornare.
 *
 * QUI NON C'E' SAFARI. Chromium si dichiara iPhone, senza `navigator.vibrate`, con le finestre
 * MISURATE nel Safari di iOS 26.5: prova la nostra parte (che cosa si mostra, quanto e' alta la home,
 * che i progressi passano davvero). Il telefono di Apple lo prova `tools/iphone/prova.mjs`.
 *
 * Uso: npm run e2e-iphone
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { createGame, serializeGame } from '../../src/core/engine.js';
import { giornoDiOggi } from '../../src/core/sfida.js';

const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_OUT ?? '/tmp/plinto-iphone';
mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';
const errori = [];

const risponde = async () => { try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } };
if (!(await risponde())) {
  const { spawn } = await import('node:child_process');
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'], { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true });
  chiudiAllUscita(server);
  const fine = Date.now() + 30000;
  while (Date.now() < fine && !(await risponde())) await new Promise((r) => setTimeout(r, 400));
}
const browser = await chromium.launch({ executablePath: ESEGUIBILE, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const LIVELLI = 24;
const DATI = {
  quadri: { versione: 1, livelli: Object.fromEntries(Array.from({ length: LIVELLI }, (_, i) => [i + 1, { mosse: 9, punteggio: 400, tentativi: 1 }])) },
  records: { best: 18740 },
  partita: serializeGame(createGame({ seed: 'iphone', now: 0 })),
  'partita-sfida': serializeGame(createGame({ seed: giornoDiOggi(), now: 0 })),
};
async function apri({ w = 402, h = 714, lingua = 'it', grafica = 'leggera', app = false, dati = DATI, nuovo = false, ua = UA, vibra = false } = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, userAgent: ua, hasTouch: true, isMobile: true, locale: 'it-IT', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await c.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  await page.addInitScript(([d, s, inApp, conVibra]) => {
    if (!conVibra) delete Navigator.prototype.vibrate;
    if (inApp) Object.defineProperty(navigator, 'standalone', { value: true });
    if (localStorage.getItem('prova:pronta')) return;
    localStorage.setItem('prova:pronta', '1');
    if (s) localStorage.setItem('plinto:settings', JSON.stringify(s));
    for (const [k, v] of Object.entries(d)) localStorage.setItem(`plinto:${k}`, JSON.stringify(v));
  }, [nuovo ? {} : dati, nuovo ? null : { introVista: true, lingua, grafica, animazioni: false }, app, vibra]);
  await page.goto(INDIRIZZO, { waitUntil: 'networkidle' });
  await page.waitForSelector(nuovo ? '.pl-guida' : '.pl-home__menu');
  return { page, chiudi: () => c.close() };
}
const nome = (page, re) => page.getByRole('button', { name: re });
const scorre = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e.scrollHeight - e.clientHeight; }, sel);

// ---------- 1. La home entra, nelle finestre vere di Safari e nello stato piu' pieno
const giri = [];
for (const grafica of ['leggera', '3d']) for (const lingua of ['it', 'en']) for (const [w, h, chi] of [[375, 549, 'iPhone SE'], [402, 714, 'iPhone 17'], [440, 796, 'iPhone 17 Pro Max']]) giri.push({ grafica, lingua, w, h, chi });
await Promise.all([1, 2, 3, 4].map(async () => {
  while (giri.length) {
    const g = giri.shift(); const { page, chiudi } = await apri(g);
    const chi = `${g.chi}, ${g.lingua}, ${g.grafica}`;
    // La versione lunga apposta, come in impaginazione.mjs.
    await page.evaluate(() => { document.querySelector('.pl-home__versione').textContent = 'v10.20.30'; });
    const px = await scorre(page, '.pl-home');
    const voci = await page.locator('.pl-home__menu').evaluate((m) => m.children.length);
    const bassi = await page.evaluate(() => [...document.querySelectorAll('.pl-home__azioni > button, .pl-home__coppia button, .pl-home__menu button')].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.innerText));
    console.log(`  ${px > 0 || voci !== 6 || bassi.length ? 'NO ' : 'ok '} home, ${chi}: scorre di ${px} px, ${voci} voci`);
    if (px > 0) errori.push(`HOME (${chi}): scorre di ${px} px`);
    if (voci !== 6) errori.push(`HOME (${chi}): ${voci} voci nel menu, ne servono 6 con «Installa l'app»`);
    if (bassi.length) errori.push(`HOME (${chi}): pulsanti sotto i 44 px: ${bassi}`);
    if (g.w === 375) await page.screenshot({ path: `${OUT}/home-${g.grafica}-${g.lingua}.png` });
    await chiudi();
  }
}));

// ---------- 2. Le istruzioni, e i progressi che passano da Safari all'app
for (const grafica of ['leggera', '3d']) {
  const { page, chiudi } = await apri({ w: 375, h: 549, grafica });
  try {
    await nome(page, /^Installa sul telefono/).click();
    await page.waitForSelector('.pl-installa-passi', { timeout: 5000 });
    const testo = await page.locator('.pl-screen').innerText();
    for (const p of ['Condividi', '«…»', 'Aggiungi alla schermata Home', 'Copia i progressi']) if (!testo.includes(p)) errori.push(`ISTRUZIONI: manca ${p}`);
    if (/Condividi in basso/.test(testo)) errori.push('ISTRUZIONI: dicono ancora «Condividi in basso»');
    await nome(page, /^Copia i progressi/).click();
    await page.getByText(/^Copiati/).waitFor({ timeout: 5000 });
    await page.screenshot({ path: `${OUT}/installa-${grafica}.png` });
    const copiato = await page.evaluate(() => navigator.clipboard.readText());
    await page.goBack(); await page.waitForSelector('.pl-home__menu', { timeout: 5000 });

    const app = await apri({ w: 402, h: 812, app: true, nuovo: true });
    await app.page.screenshot({ path: `${OUT}/app-primo-avvio-${grafica}.png` });
    await nome(app.page, /^Ho già giocato nel browser/).click({ timeout: 5000 });
    // Prima senza niente di buono negli appunti: lo dice, e si puo' incollare a mano.
    await app.page.evaluate(() => navigator.clipboard.writeText('lista della spesa'));
    await nome(app.page, /^Incolla i progressi/).click();
    await app.page.getByText(/^Non trovo i tuoi progressi/).waitFor({ timeout: 5000 });
    await app.page.screenshot({ path: `${OUT}/app-non-trovati-${grafica}.png` });
    if (grafica === '3d') { await app.page.locator('textarea').fill(copiato); await nome(app.page, /^Leggi/).click(); } else {
      await app.page.evaluate((s) => navigator.clipboard.writeText(s), copiato);
      await nome(app.page, /^Incolla i progressi/).click();
    }
    await app.page.getByText(`Adesso hai ${LIVELLI} livelli`).waitFor({ timeout: 5000 });
    await nome(app.page, /^Vai alla home/).click();
    await nome(app.page, new RegExp(`^Livello ${LIVELLI + 1}$`)).waitFor({ timeout: 5000 });
    if (await nome(app.page, /^Installa sul telefono/).count()) errori.push('APP: dentro l app compare «Installa»');
    await app.chiudi();
    console.log(`  ok  ${LIVELLI} livelli copiati da Safari e ritrovati nell app (${grafica})`);
  } catch (e) { errori.push(`PROGRESSI (${grafica}): ${e.message.split('\n')[0]}`); }
  await chiudi();
}
// Chi non ha ancora niente da portare non lo legge; in Safari la guida non parla dell'app.
{
  const { page, chiudi } = await apri({ dati: {} });
  try {
    await nome(page, /^Installa sul telefono/).click({ timeout: 5000 });
    if (await nome(page, /^Copia i progressi/).count()) errori.push('ISTRUZIONI: «Copia i progressi» a chi non ne ha');
  } catch (e) { errori.push(`ISTRUZIONI: ${e.message.split('\n')[0]}`); }
  await chiudi();
  const s = await apri({ nuovo: true });
  if (await s.page.locator('.pl-guida__riprendi').count()) errori.push('GUIDA: in Safari compare «Ho già giocato nel browser»');
  await s.chiudi();
}

// ---------- 2 bis. Nell'app la citta' della home arriva ai bordi, sotto l'orologio e in fondo
{
  const { page, chiudi } = await apri({ w: 440, h: 956, app: true, grafica: '3d' });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34 } });
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const c = document.querySelector('.pl-citta--home')?.getBoundingClientRect();
    return { app: getComputedStyle(document.querySelector('.pl-app')).paddingBottom, su: c?.top, giu: c?.bottom,
      logo: document.querySelector('.pl-home .pl-logo')?.getBoundingClientRect().top, pie: document.querySelector('.pl-home__pie')?.getBoundingClientRect().bottom };
  });
  await page.screenshot({ path: `${OUT}/app-home-bordi.png` });
  if (m.app !== '34px') errori.push(`BORDI: i margini finti non sono arrivati (${m.app})`);
  if (m.su !== 0 || m.giu !== 956) errori.push(`BORDI: nell'app la citta' va da ${m.su} a ${m.giu}, non da 0 a 956`);
  if (!(m.logo >= 62 && m.pie <= 922)) errori.push(`BORDI: marchio a ${m.logo} o pie' a ${m.pie} finiscono nei margini`);
  if (await scorre(page, '.pl-home') > 0) errori.push("BORDI: la home dell'app scorre");
  console.log(`  home dell'app: citta' ${m.su}-${m.giu}, marchio a ${m.logo}, pie' a ${m.pie}`);
  await chiudi();
}

// ---------- 3. «Vibrazione» solo dove il telefono sa vibrare
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36';
for (const [chi, opzioni, attesi] of [['iPhone', {}, 0], ['Android', { ua: ANDROID, vibra: true }, 1]]) {
  const { page, chiudi } = await apri(opzioni);
  await nome(page, /^Impostazioni/).click();
  await page.waitForSelector('.pl-interruttore');
  const n = await page.getByRole('switch', { name: /Vibrazione/ }).count();
  console.log(`  ${n === attesi ? 'ok ' : 'NO '} ${chi}: interruttore «Vibrazione» ${n ? 'presente' : 'assente'}`);
  if (n !== attesi) errori.push(`VIBRAZIONE su ${chi}: ${n} interruttori invece di ${attesi}`);
  await chiudi();
}

await browser.close();
if (errori.length) { console.error(`\n${errori.length} problemi:`); errori.forEach((e) => console.error(`  - ${e}`)); process.exit(1); }
console.log(`\nSu iPhone tutto a posto. Immagini in ${OUT}`);
process.exit(0);
