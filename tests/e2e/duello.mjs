/**
 * Il Duello nel browser: un link si apre, si gioca, si finisce, e i salvataggi non cambiano.
 * Uso: node tests/e2e/duello.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { iniziaDuello, giocaNelDuello, codifica, decodifica } from '../../src/core/duello.js';
import { chooseMove, createRng } from '../../src/sim/player.mjs';
import { posizioneMossa } from '../../tools/sequenza-vincente.mjs';
const URLO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-duello'; mkdirSync(OUT, { recursive: true });
const errori = [];
function gioco(seme, profilo, seme2) {
  let p = iniziaDuello(seme, 0); const r = createRng(seme2); const m = [];
  while (p.status === 'playing') { const x = chooseMove(p, profilo, r); if (!x) break; m.push(x); p = giocaNelDuello(p, x.handIndex, x.row, x.col, 0); }
  return { p, m };
}
const seme = 20261225;
const amico = gioco(seme, 'normale', 3); const io = gioco(seme, 'esperto', 9);
const codice = codifica(seme, amico.p.mosse);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
async function prova(grafica, w, h, lingua) {
  const dove = `${grafica} ${w}x${h} ${lingua}`;
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: lingua === 'it' ? 'it-IT' : 'en-GB' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`${dove}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(`${dove}: ${m.text()}`); });
  const vuota = new URL('vuota-di-prova', URLO).href;
  await page.route(vuota, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
  await page.goto(vuota);
  // Un giocatore vero: 41 livelli, gettoni, record e una partita libera a meta'.
  await page.evaluate(({ g, l }) => {
    const livelli = {}; for (let i = 1; i <= 41; i += 1) livelli[i] = { mosse: 12, punteggio: 300, tentativi: 1 };
    const s = (k, v) => localStorage.setItem(`plinto:${k}`, JSON.stringify(v));
    s('settings', { versione: 2, introVista: true, lingua: l, audio: false, grafica: g, avvisoTorre: true, avvisoArena: true });
    s('quadri', { versione: 1, livelli });
  }, { g: grafica, l: lingua });
  await page.goto(URLO);
  await page.waitForSelector('.pl-home__menu');
  await page.waitForTimeout(500);
  const avanzo = await page.locator('.pl-home').evaluate((n) => n.scrollHeight - n.clientHeight);
  if (avanzo > 0) errori.push(`${dove}: la home scorre di ${avanzo} px`);
  await page.screenshot({ path: `${OUT}/home-${grafica}-${w}.png` });
  const foto = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const prima = await foto();
  await page.evaluate((c) => { window.location.hash = `#/duello/${c}`; }, codice);
  await page.waitForSelector('.pl-piccola--media');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/invito-${grafica}-${w}.png` });
  await page.getByRole('button', { name: /Accetta il duello|Accept the duel/ }).click();
  await page.waitForSelector('.pl-duello-barra');
  await page.waitForTimeout(grafica === '3d' ? 1500 : 300);
  for (const [i, m] of io.m.entries()) {
    const p = await posizioneMossa(page, m);
    if (!p) { errori.push(`${dove}: mossa ${i + 1}, il pezzo non c'e'`); break; }
    await page.mouse.move(p.px, p.py); await page.mouse.down(); await page.mouse.move(p.cx, p.cy, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(120);
    if (i === 14) {
      const atteso = decodifica(codice).passi[15].punti;
      const barra = await page.locator('.pl-duello-barra strong').innerText();
      if (Number(barra.replace(/\D/g, '')) !== atteso) errori.push(`${dove}: alla mossa 15 l'altro ha «${barra}», doveva avere ${atteso}`);
      const lato = (await page.locator('.pl-plancia .pl-cella').first().boundingBox()).width;
      console.log(`${dove}: caselle da ${lato.toFixed(1)} px`);
      await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/gioco-${grafica}-${w}.png` });
    }
  }
  await page.waitForSelector('.pl-fine-duello', { timeout: 9000 }).catch(() => errori.push(`${dove}: il risultato non arriva`));
  await page.waitForTimeout(2600); await page.screenshot({ path: `${OUT}/film-${grafica}-${w}.png` });
  await page.waitForSelector('button.pl-duello-rivedi', { timeout: 12000 }).catch(() => errori.push(`${dove}: il film non finisce`));
  await page.waitForTimeout(500);
  const detto = await page.locator('.pl-quadro-esito').innerText(); const scarto = io.p.score - amico.p.score;
  console.log(`${dove}: ${detto} (${io.p.score} a ${amico.p.score})`);
  if (!detto.replace(/[.,]/g, '').includes(String(Math.abs(scarto)))) errori.push(`${dove}: l'esito dice «${detto}», lo scarto e' ${scarto}`);
  const sotto = await page.locator('.pl-fine-duello .pl-scroll').evaluate((n) => n.scrollHeight - n.clientHeight);
  if (sotto > 0) errori.push(`${dove}: il risultato scorre di ${sotto} px`);
  await page.screenshot({ path: `${OUT}/fine-${grafica}-${w}.png` });
  if (await foto() !== prima) errori.push(`${dove}: il duello ha cambiato i salvataggi`);
  await contesto.close();
}
const prove = [['leggera', 390, 844, 'it'], ['3d', 390, 844, 'it'], ['3d', 360, 640, 'it'], ['leggera', 360, 640, 'en']];
await Promise.all([0, 1].map(async (c) => { for (let i = c; i < prove.length; i += 2) await prova(...prove[i]).catch((e) => errori.push(`${prove[i]}: ${e.message.slice(0, 300)}`)); }));
await browser.close();
if (errori.length) { console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`); process.exit(1); }
console.log('Duello: si apre dal link, si gioca, si vede il film, i salvataggi restano identici.');
