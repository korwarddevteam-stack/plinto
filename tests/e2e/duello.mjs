/**
 * Il Duello nel browser: un link si apre, si gioca, si finisce, e i salvataggi non cambiano.
 * A meta' si ricarica e si esce: il duello si ritrova com'era. Rosso con RIPRENDI_DUELLO spento.
 * Dalla 2.3.2 anche il giro fra amici: la partita da mandare non si perde, la risposta dice com'e'
 * finita, il pareggio, il telefono coricato. Rosso con gli interruttori di Duello.jsx e useDuello.js.
 * Uso: npm run e2e-duello
 */
import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { iniziaDuello, giocaNelDuello, codifica, decodifica } from '../../src/core/duello.js';
import { rottaDuello } from '../../src/ui/rotta.js';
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
async function risponde() {
  try { return (await fetch(URLO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}
if (!(await risponde())) {
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'],
    { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore', detached: true });
  chiudiAllUscita(server);
  const scadenza = Date.now() + 30000;
  while (Date.now() < scadenza && !(await risponde())) await new Promise((r) => setTimeout(r, 400));
}
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: ESEGUIBILE, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
/** Alla quindicesima mossa: si ricarica la pagina, poi si esce e si riprende. Restano quindici mosse. */
// Tempo largo, come per il risultato ricaricato piu' sotto: in 3D, col processore che disegna al posto della
// scheda video, la pagina ricaricata ci mette 9-11 s (misurato il 27 dicembre 2026, PO-099) e il duello c'e'.
async function daCapoOAMeta(page, grafica) {
  const quindici = async () => {
    const ok = await page.waitForSelector('.pl-duello-barra', { timeout: 40000 }).then(() => true, () => false);
    if (ok) await page.waitForTimeout(grafica === '3d' ? 1500 : 300);
    return ok && /15/.test(await page.locator('.pl-duello-barra span').innerText());
  };
  await page.reload();
  if (!await quindici()) return false;
  await page.goBack();
  const riprendi = page.getByRole('button', { name: /Riprendi il duello|Resume the duel/ });
  if (!await riprendi.waitFor({ timeout: 40000 }).then(() => true, () => false)) return false;
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/a-meta-${grafica}-${page.viewportSize().width}.png` });
  await riprendi.click();
  return quindici();
}
/** Un amico che non ha mai giocato: apre la pagina del duello e trova l'invito, non la guida. */
async function nuovo() {
  const contesto = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`nuovo: ${e.message}`));
  await page.goto(new URL(rottaDuello(codice, 'duello'), URLO).href);
  const accetta = page.getByRole('button', { name: /Accetta il duello/ });
  if (!await accetta.waitFor({ timeout: 8000 }).then(() => true, () => false)) { errori.push('nuovo: il link non apre subito l\'invito'); await contesto.close(); return; }
  await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/nuovo.png` });
  if (!/Trascina i pezzi/.test(await page.locator('.pl-duello-regole').innerText({ timeout: 2000 }).catch(() => ''))) errori.push('nuovo: l\'invito non dice come si gioca');
  if (!/bomba/.test(await page.locator('.pl-duello-regole').innerText({ timeout: 2000 }).catch(() => ''))) errori.push('nuovo: nel duello c\'e\' una bomba e l\'invito non la spiega');
  if (/duello/.test(page.url())) errori.push(`nuovo: l'indirizzo resta ${page.url()}`);
  await accetta.click();
  await page.waitForSelector('.pl-duello-barra', { timeout: 8000 }).catch(() => errori.push('nuovo: il duello non parte'));
  // Tornato alla home trova la guida di sempre, e GIOCA porta alla prova con la mano.
  await page.goBack(); await page.waitForTimeout(300); await page.goBack();
  await page.waitForSelector('.pl-guida', { timeout: 5000 }).catch(() => errori.push('nuovo: dopo il duello la guida non c\'e\' piu\''));
  await page.getByRole('button', { name: /^Gioca$/i }).click({ timeout: 5000 }).catch(() => {});
  await page.waitForSelector('.pl-plancia', { timeout: 6000 }).catch(() => errori.push('nuovo: GIOCA non apre la prova'));
  await contesto.close();
  // Lo stesso amico, ma il link e' quello di un risultato: «Gioca anche tu» gli spiega come si gioca (PO-091).
  const altro = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: 'it-IT' });
  const p = await altro.newPage();
  p.on('pageerror', (e) => errori.push(`nuovo, risultato: ${e.message}`));
  await p.goto(new URL(rottaDuello(codifica(seme, io.p.mosse, amico.p.mosse), 'duello-finito'), URLO).href);
  await p.getByRole('button', { name: /Guarda il film/ }).click({ timeout: 8000 });
  await p.getByRole('button', { name: /Gioca anche tu/ }).click({ timeout: 8000 });
  await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/nuovo-risultato.png` });
  if (!/Trascina i pezzi/.test(await p.locator('.pl-duello-regole').innerText({ timeout: 2000 }).catch(() => ''))) errori.push('nuovo: «Gioca anche tu» apre la griglia senza dire come si gioca');
  else {
    await p.getByRole('button', { name: /Accetta il duello/ }).click();
    await p.waitForSelector('.pl-duello-barra', { timeout: 8000 }).catch(() => errori.push('nuovo: dal risultato il duello non parte'));
  }
  await altro.close();
  console.log('nuovo: dal link all\'invito, poi la guida al ritorno');
}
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
    s('settings', { versione: 2, introVista: true, lingua: l, audio: false, grafica: g, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true });
    s('quadri', { versione: 1, livelli });
  }, { g: grafica, l: lingua });
  await page.goto(URLO);
  await page.waitForSelector('.pl-home__menu');
  await page.waitForTimeout(500);
  const avanzo = await page.locator('.pl-home').evaluate((n) => n.scrollHeight - n.clientHeight);
  if (avanzo > 0) errori.push(`${dove}: la home scorre di ${avanzo} px`);
  await page.screenshot({ path: `${OUT}/home-${grafica}-${w}.png` });
  // `duello` e `ripresa` sono le due chiavi che un duello in corso puo' scrivere.
  const foto = (tutto = false) => page.evaluate((t) => JSON.stringify(Object.keys(localStorage).sort()
    .filter((k) => t || !['plinto:duello', 'plinto:ripresa'].includes(k)).map((k) => [k, localStorage.getItem(k)])), tutto);
  const primaTutto = await foto(true);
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
      if (!await daCapoOAMeta(page, grafica)) throw new Error('il duello lasciato a meta\' non si ritrova');
      if (await foto() !== prima) errori.push(`${dove}: il duello a meta' ha cambiato i salvataggi`);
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
  // Chi chiude l'app prima di mandare il link ritrova il risultato; uscendo, non resta niente.
  // Tempo largo: sulla CI, in 3D, la pagina ricaricata ci ha messo piu' di 9 s e il risultato c'era
  // (corsa 51788052588, il tocco su «Torna alla home» dopo e' riuscito). Se e' perso davvero resta rosso.
  await page.reload();
  await page.waitForSelector('.pl-fine-duello', { timeout: 40000 }).catch(() => errori.push(`${dove}: dopo una ricarica il risultato e' perso`));
  await page.getByRole('button', { name: /^(Home|Torna alla home|Back to home)/i }).click({ timeout: 5000 }).catch(() => errori.push(`${dove}: non si torna alla home`));
  await page.waitForSelector('.pl-home__menu');
  // Accettato da un link e non ancora mandato: resta il duello, e basta.
  const resta = JSON.parse(await foto(true)).map(([k]) => k).filter((k) => !primaTutto.includes(k));
  if (resta.join() !== 'plinto:duello') errori.push(`${dove}: uscendo dal risultato nell'archivio c'e' «${resta.join()}», ci deve stare il duello da mandare`);
  await contesto.close();
}
/**
 * Il giro fra amici, dal 2.3.2: finita la partita il tasto grande la manda, uscire non la butta, e
 * chi ha sfidato apre la risposta e vede chi ha vinto.
 */
async function fraAmici(w, h, grafica, rifiutaTutto = false) {
  const dove = `amici ${grafica} ${w}x${h}`;
  const apri = async (duello) => {
    const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: 'it-IT' });
    const page = await contesto.newPage();
    page.on('pageerror', (e) => errori.push(`${dove}: ${e.message}`));
    await page.addInitScript(([d, g, no]) => {
      window.mandati = [];
      Object.defineProperty(navigator, 'share', { configurable: true, value: no ? undefined : async ({ text }) => { window.mandati.push(text); } });
      if (no) Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('no'); } } });
      if (sessionStorage.pronto) return; sessionStorage.pronto = '1';
      const s = (k, v) => localStorage.setItem(`plinto:${k}`, JSON.stringify(v));
      s('settings', { versione: 2, introVista: true, lingua: 'it', audio: false, grafica: g, animazioni: false, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true });
      if (d) s('duello', { versione: 1, seme: d.seme, chi: d.chi, sue: d.sue, mosse: d.mosse, mandato: d.mandato });
    }, [duello, grafica, rifiutaTutto]);
    await page.goto(URLO); await page.waitForSelector('.pl-home__menu');
    return { page, contesto };
  };
  const tasto = (page, nome) => page.getByRole('button', { name: nome });
  const attendi = (l) => l.waitFor({ timeout: 40000 }).then(() => true, () => false);
  const visibile = (l) => l.evaluate((n) => { const b = n.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && n.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }).catch(() => false);
  const foto = (page, nome) => page.waitForTimeout(500).then(() => page.screenshot({ path: `${OUT}/amici-${nome}-${grafica}-${w}x${h}.png` }));
  const no = (cosa) => errori.push(`${dove}: ${cosa}`);

  // 1. Ho giocato per primo, il link non e' ancora partito.
  const a = await apri({ seme, chi: null, sue: null, mosse: amico.p.mosse, mandato: false });
  await tasto(a.page, /^Duello/).click();
  const torna = tasto(a.page, /Duello da mandare/);
  if (!await attendi(torna)) { no('il duello da mandare non si ritrova'); await a.contesto.close(); return; }
  await foto(a.page, 'da-mandare');
  if (!/non hai ancora mandato/.test(await a.page.locator('.pl-duello-nota').first().innerText())) no('non avverte che un altro duello lo cancella');
  await torna.click(); await a.page.waitForSelector('.pl-fine-duello'); await foto(a.page, 'finita');
  const grande = a.page.locator('.pl-fine-duello .pl-btn--primario');
  if (!/Manda il duello/i.test(await grande.innerText().catch(() => ''))) no(`il tasto grande e' «${await grande.innerText().catch(() => 'nessuno')}», doveva mandare il duello`);
  if (!await visibile(grande)) no('il tasto per mandare non si vede senza scorrere');
  await tasto(a.page, /Torna alla home/).click(); await a.page.waitForSelector('.pl-home__menu');
  await tasto(a.page, /^Duello/).click();
  if (!await attendi(torna)) { no('dopo «Torna alla home» il duello da mandare e\' perso'); await a.contesto.close(); return; }
  await torna.click(); await grande.click(); await a.page.waitForTimeout(300); await foto(a.page, 'mandato');
  if (rifiutaTutto) {
    // Ne' condividere ne' copiare: il testo si deve poter leggere, e il duello non risulta mandato.
    if (!await visibile(a.page.locator('.pl-scheda'))) no('il testo da copiare a mano non si vede');
    await a.contesto.close(); return;
  }
  const sfida = (await a.page.evaluate(() => window.mandati))[0] ?? '';
  await tasto(a.page, /Torna alla home/).click(); await tasto(a.page, /^Duello/).click();
  if (!await attendi(tasto(a.page, /Rivedi l'ultimo duello/)) || await torna.count()) no('mandato il duello, chiede ancora di mandarlo');
  await foto(a.page, 'dopo');

  // 2. L'amico ha giocato: la risposta porta il risultato.
  const b = await apri({ seme, chi: 'amico', sue: decodifica(/duello\/([\w-]+)$/.exec(sfida)?.[1])?.mosse ?? amico.p.mosse, mosse: io.p.mosse, mandato: false });
  await tasto(b.page, /^Duello/).click();
  await tasto(b.page, /Duello da mandare/).click({ timeout: 40000 }); await b.page.waitForSelector('.pl-fine-duello'); await foto(b.page, 'risposta');
  const rispondi = b.page.locator('.pl-fine-duello .pl-btn--primario');
  if (!await visibile(rispondi)) no('il tasto per rispondere non si vede senza scorrere');
  if (!await visibile(b.page.locator('.pl-duello-lato strong').first())) no('i punti non si vedono senza scorrere');
  // Rivincita prima di mandare: si chiede, e tornando il risultato c'e' ancora.
  await tasto(b.page, /^Rivincita/).click();
  if (!await attendi(b.page.getByText('Non hai ancora mandato il risultato.'))) { no('«Rivincita» cancella il risultato non mandato senza chiedere'); await a.contesto.close(); await b.contesto.close(); return; }
  await foto(b.page, 'chiede'); await tasto(b.page, /Torna al risultato/).click();
  await rispondi.click(); await b.page.waitForTimeout(300);
  const risposta = (await b.page.evaluate(() => window.mandati))[0] ?? '';
  if (!risposta.includes(`io ${io.p.score} punti, tu ${amico.p.score}`) || !/Ho vinto io!|Hai vinto tu!/.test(risposta)) no(`la risposta dice «${risposta}»`);

  // 3. Chi ha sfidato la apre: vede com'e' finita, dal suo lato, e il suo duello salvato non cambia.
  const ancora = `#/duello/${/duello\/([\w-]+)$/.exec(risposta)?.[1]}).`;
  const salvato = () => a.page.evaluate(() => localStorage.getItem('plinto:duello') + localStorage.getItem('plinto:ripresa'));
  const prima = await salvato();
  await a.page.evaluate((x) => { window.location.hash = x; }, ancora);
  const guarda = tasto(a.page, /Guarda il film/);
  if (!await attendi(guarda)) { no('la risposta non dice com\'e\' finita'); await a.contesto.close(); await b.contesto.close(); return; }
  await foto(a.page, 'ha-risposto');
  if (!await visibile(guarda)) no('«Guarda il film» non si vede senza scorrere');
  await guarda.click(); await a.page.waitForSelector('.pl-fine-duello'); await foto(a.page, 'com-e-finita');
  const scarto = amico.p.score - io.p.score;
  const esito = await a.page.locator('.pl-quadro-esito').innerText();
  if (!esito.includes(String(Math.abs(scarto))) || !(scarto > 0 ? /vinto/ : /perso/).test(esito)) no(`chi ha sfidato legge «${esito}», lo scarto e' ${scarto}`);
  if (await salvato() !== prima) no('guardare la risposta ha cambiato il duello salvato');
  await tasto(a.page, /^Rivincita/).click(); await a.page.waitForSelector('.pl-duello-barra', { timeout: 40000 }).catch(() => no('la rivincita non parte'));
  // 4. Chi l'ha mandata e la riapre la vede dal suo lato, non rovesciata.
  await b.page.evaluate((x) => { window.location.hash = x; }, ancora);
  await b.page.waitForTimeout(700);
  if (await tasto(b.page, /Guarda il film/).count()) no('la mia risposta, riaperta, si legge al contrario');
  // Da un telefono che non c'entra: niente «tu», niente «il tuo amico».
  const d = await apri(null);
  await d.page.evaluate((x) => { window.location.hash = x; }, ancora);
  await tasto(d.page, /Guarda il film/).waitFor({ timeout: 40000 }); await foto(d.page, 'estraneo');
  const letto = await d.page.locator('.pl-duello-testo').innerText();
  if (/amico|\btu\b/i.test(letto)) no(`a chi non ha sfidato il risultato dice «${letto.replace(/\s+/g, ' ')}»`);
  await tasto(d.page, /Guarda il film/).click(); await d.page.waitForSelector('.pl-fine-duello'); await foto(d.page, 'estraneo-fine');
  if (/amico|\bTu\b/.test(await d.page.locator('.pl-fine-duello').innerText().then((x) => x.replace(/Gioca anche tu/i, '')))) no('il film visto da un altro dice «Tu» o «Il tuo amico»');
  await d.contesto.close();
  // Chi ha sfidato e poi ha giocato altri duelli riconosce lo stesso la risposta.
  await a.page.evaluate(() => { localStorage.removeItem('plinto:duello'); localStorage.removeItem('plinto:ripresa'); }); await a.page.reload(); await a.page.waitForSelector('.pl-home__menu');
  await a.page.evaluate((x) => { window.location.hash = x; }, ancora); await tasto(a.page, /Guarda il film/).waitFor({ timeout: 40000 });
  if (!/amico ha risposto/.test(await a.page.locator('.pl-duello-testo').innerText())) no('chi ha sfidato non riconosce la risposta dopo un altro duello');
  await a.contesto.close(); await b.contesto.close();

  // 5. Pari: la cornice di chi vince sta su tutti e due.
  const c = await apri({ seme, chi: 'amico', sue: amico.p.mosse, mosse: amico.p.mosse, mandato: true });
  await tasto(c.page, /^Duello/).click(); await tasto(c.page, /Rivedi l'ultimo duello/).click(); await c.page.waitForSelector('.pl-fine-duello');
  await foto(c.page, 'pari');
  const cornici = await c.page.locator('.pl-duello-lato--vince').count();
  if (cornici !== 2) no(`pareggio: la cornice sta su ${cornici}`);
  // 6. L'invito: accettare si vede senza scorrere.
  await c.page.evaluate((x) => { window.location.hash = `#/duello/${x}`; }, codice);
  await tasto(c.page, /Accetta il duello/).waitFor({ timeout: 40000 }); await foto(c.page, 'invito');
  if (!await visibile(tasto(c.page, /Accetta il duello/))) no('«Accetta il duello» non si vede senza scorrere');
  await c.contesto.close();
  console.log(`${dove}: mandata, risposta, vista`);
}
// Una sola prova: npm run e2e-duello -- 3d,360
const solo = (process.argv[2] ?? '').split(',').filter(Boolean);
const prove = [['leggera', 390, 844, 'it'], ['3d', 390, 844, 'it'], ['3d', 360, 640, 'it'], ['leggera', 360, 640, 'en']].filter((p) => solo.every((x) => p.map(String).includes(x)));
await Promise.all([0, 1].map(async (c) => { for (let i = c; i < prove.length; i += 2) await prova(...prove[i]).catch((e) => errori.push(`${prove[i]}: ${e.message.slice(0, 300)}`)); }));
if (!solo.length || solo.includes('nuovo')) await nuovo().catch((e) => errori.push(`nuovo: ${e.message.slice(0, 300)}`));
if (!solo.length || solo.includes('amici')) {
  const giri = [[360, 640, 'leggera'], [360, 640, '3d'], [844, 390, 'leggera'], [640, 360, '3d'], [360, 640, 'leggera', true]];
  await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < giri.length; i += 3) await fraAmici(...giri[i]).catch((e) => errori.push(`amici ${giri[i]}: ${e.message.slice(0, 300)}`)); }));
}
await browser.close();
if (errori.length) { console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`); process.exit(1); }
console.log('Duello: si apre dal link, si gioca, si vede il film, i salvataggi restano identici.');
