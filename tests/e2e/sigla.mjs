/**
 * La sigla nella schermata iniziale (PO-100), ASCOLTATA: si misura il segnale che esce, non le chiamate.
 *
 *  S1  Prima del primo tocco: silenzio. Al primo tocco parte, e il giro si ripete.
 *  S2  Dentro un livello tace; tornando alla schermata iniziale riparte da sola.
 *  S3  In secondo piano l'audio e' sospeso; tornando riprende.
 *  S4  Spenta la musica tace e i suoni restano; spenti i suoni tace tutto e la voce «Musica» sparisce.
 *  S5  Se il primo tocco e' gia' sul livello, dentro il livello la sigla non arriva.
 *  S6  Sotto la guida del primo avvio non suona.
 *
 * Uso: npm run e2e-sigla
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { apriVuota } from '../../tools/pagina-vuota.mjs';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';

const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const errori = [];
const vero = (cosa, si) => { console.log(`${si ? '  ok ' : '  NO '} ${cosa}`); if (!si) errori.push(cosa); };

async function serverRisponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}
if (!(await serverRisponde())) {
  const { spawn } = await import('node:child_process');
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', new URL(INDIRIZZO).port || '5173', '--strictPort'], {
    cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true,
  });
  chiudiAllUscita(server);
  const scadenza = Date.now() + 30000;
  while (Date.now() < scadenza && !(await serverRisponde())) await new Promise((r) => setTimeout(r, 400));
}
// La regola vera dei telefoni: senza un tocco non esce niente. Senza questa riga S1 non proverebbe nulla.
const browser = await chromium.launch({ executablePath: ESEGUIBILE, args: ['--autoplay-policy=document-user-activation-required'] });

async function apri(impostazioni = {}) {
  const contesto = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', hasTouch: true, isMobile: true });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  await page.addInitScript(() => {
    // Un orecchio attaccato all'uscita vera: quello che arriva alle casse arriva anche qui.
    const collega = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function connect(dove, ...a) {
      if (dove instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        window.plCtx = this.context;
        window.plOrecchio = this.context.createAnalyser();
        window.plOrecchio.fftSize = 8192;
        collega.call(this, window.plOrecchio);
      }
      return collega.call(this, dove, ...a);
    };
    window.plGiri = [];
    const avvia = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function start(...a) {
      if (this.loop) window.plGiri.push(this.buffer.duration);
      return avvia.apply(this, a);
    };
    // Il volume di adesso (media quadratica); 0 se l'audio non e' mai partito o e' sospeso.
    window.plVolume = () => {
      if (window.plCtx?.state !== 'running') return 0;
      const d = new Float32Array(8192); window.plOrecchio.getFloatTimeDomainData(d);
      return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length);
    };
  });
  await apriVuota(page, INDIRIZZO);
  await page.evaluate((i) => {
    localStorage.clear();
    localStorage.setItem('plinto:settings', JSON.stringify({
      versione: 2, introVista: true, lingua: 'it', animazioni: false, audio: true, avvisoExpert: true, avvisoTorre: true,
      avvisoArena: true, avvisoPiazza: true, grafica: 'leggera', ...i,
    }));
  }, impostazioni);
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  if (impostazioni.introVista !== false) await page.waitForSelector('.pl-home__menu');
  return { contesto, page };
}
const SENTE = 0.004;
/** Il volume piu' alto sentito in un secondo. */
async function volume(page) {
  let v = 0;
  for (let i = 0; i < 8; i += 1) { v = Math.max(v, await page.evaluate(() => window.plVolume())); await page.waitForTimeout(125); }
  return v;
}
async function suona(page, attesa = 8000) {
  const fine = Date.now() + attesa;
  while (Date.now() < fine) if (await volume(page) > SENTE) return true;
  return false;
}
const toccaIlVuoto = (page) => page.touchscreen.tap(4, 300);
const livello = (page) => page.getByRole('button', { name: /Livello 1\b/ }).first();
const casa = async (page) => {
  await page.getByRole('button', { name: 'Indietro' }).first().click();
  await page.waitForSelector('.pl-home__menu');
};
async function impostazioni(page) {
  await page.getByRole('button', { name: 'Impostazioni' }).first().click();
  await page.waitForSelector('.pl-interruttore');
}
const interruttore = (page, nome) => page.getByRole('switch', { name: nome });
const MUSICA = 'Musica nella schermata iniziale';

{
  const { contesto, page } = await apri();
  await page.waitForTimeout(800);
  vero('S1 prima del tocco non esce niente', await volume(page) === 0 && (await page.evaluate(() => window.plGiri.length)) === 0);
  await toccaIlVuoto(page);
  vero('S1 al primo tocco la sigla si sente', await suona(page));
  vero('S1 e\' un giro che si ripete, da 16 secondi', (await page.evaluate(() => window.plGiri)).join() === '16');

  // Il volume non copre i suoni e non satura.
  const v = await volume(page);
  vero(`S1 il volume e' da sottofondo (${v.toFixed(4)})`, v < 0.08);

  await livello(page).click();
  await page.waitForSelector('.pl-home__menu', { state: 'detached' });
  await page.waitForTimeout(900);
  vero('S2 fuori dalla schermata iniziale tace', await volume(page) < SENTE / 10);
  // Dal livello alla mappa e dalla mappa a casa: ogni passo e' un tasto Indietro.
  for (let i = 0; i < 4 && !(await page.locator('.pl-home__menu').count()); i += 1) { await page.goBack(); await page.waitForTimeout(400); }
  vero('S2 tornando riparte da sola', await suona(page, 4000));

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(400);
  vero('S3 in secondo piano e\' sospesa', (await page.evaluate(() => window.plCtx.state)) === 'suspended');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  vero('S3 tornando riprende', await suona(page, 3000));

  await impostazioni(page);
  await interruttore(page, MUSICA).click();
  await casa(page);
  await toccaIlVuoto(page);
  await page.waitForTimeout(900);
  vero('S4 spenta la musica, tace', await volume(page) < SENTE / 10);
  await impostazioni(page);
  vero('S4 i suoni sono ancora accesi', (await interruttore(page, 'Suoni').getAttribute('aria-checked')) === 'true');
  await interruttore(page, MUSICA).click();
  await casa(page);
  vero('S4 riaccesa, si risente', await suona(page, 4000));
  await impostazioni(page);
  await interruttore(page, 'Suoni').click();
  vero('S4 senza suoni la voce della musica non c\'e\'', (await interruttore(page, MUSICA).count()) === 0);
  await casa(page);
  await toccaIlVuoto(page);
  await page.waitForTimeout(900);
  vero('S4 senza suoni tace', await volume(page) < SENTE / 10);
  await contesto.close();
}
{
  const { contesto, page } = await apri();
  await livello(page).tap();
  await page.waitForSelector('.pl-home__menu', { state: 'detached' });
  await page.waitForTimeout(5000);
  vero('S5 col primo tocco sul livello la sigla non arriva dentro', await volume(page) < SENTE / 10 && (await page.evaluate(() => window.plGiri.length)) === 0);
  await contesto.close();
}
{
  const { contesto, page } = await apri({ introVista: false });
  await page.waitForTimeout(800);
  await toccaIlVuoto(page);
  await page.waitForTimeout(5000); // piu' del calcolo del giro: con 2,5 s la prova passava anche col difetto
  vero('S6 sotto la guida del primo avvio non suona', (await page.evaluate(() => window.plGiri.length)) === 0);
  await contesto.close();
}

await browser.close();
if (errori.length) { console.error(`\nSIGLA: ${errori.length} problemi\n- ${errori.join('\n- ')}`); process.exit(1); }
console.log('\nLa sigla suona dove deve e tace dove deve.');
process.exit(0);
