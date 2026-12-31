/**
 * PLINTO online nel Safari del simulatore di iPhone (runner macOS di GitHub).
 *
 * I tocchi sono di sistema (XCUITest), non eventi inventati nella pagina: solo cosi' si prova
 * che Safari non si prenda il trascinamento per se'. Le misure si leggono dalla pagina.
 * Un passo che si rompe non ferma gli altri: finisce in esiti.json con la sua schermata.
 *
 * NON puo' dire: fluidita', batteria, calore, suono che esce, vibrazione di un iPhone vero.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, openSync } from 'node:fs';
import { remote } from 'webdriverio';
import { QUADRI } from '../../src/config/quadri.js';
import { sequenzaVincente } from '../sequenza-vincente.mjs';

const SITO = process.env.SITO ?? 'https://plinto-ccl.pages.dev/';
const TELEFONO = process.argv[2] ?? 'iPhone 17';
/** Una versione non ancora pubblicata, servita dal computer stesso: si provano anche le parti nuove. */
const LOCALE = SITO.includes('localhost');
const DIR = `docs/sviluppo/iphone/${TELEFONO.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}`;
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });

const simctl = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', maxBuffer: 1e8 });
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));
const esiti = { telefono: TELEFONO, sito: SITO, passi: [] };
const salva = () => writeFileSync(`${DIR}/esiti.json`, `${JSON.stringify(esiti, null, 1)}\n`);

// --- il telefono
const runtime = JSON.parse(simctl('list', 'runtimes', '-j')).runtimes
  .filter((r) => r.platform === 'iOS' && r.isAvailable)
  .sort((a, b) => a.version.localeCompare(b.version, 'en', { numeric: true })).at(-1);
const tipo = JSON.parse(simctl('list', 'devicetypes', '-j')).devicetypes.find((d) => d.name === TELEFONO);
if (!tipo) throw new Error(`Nessun modello «${TELEFONO}»`);
const udid = simctl('create', 'PLINTO', tipo.identifier, runtime.identifier).trim();
esiti.ios = runtime.version;
simctl('boot', udid);
simctl('bootstatus', udid, '-b');

const registro = openSync('/tmp/appium.log', 'w');
const appium = spawn('npx', ['appium', '--port', '4723', '--keep-alive-timeout', '0', '--request-timeout', '0'], { stdio: ['ignore', registro, registro], env: { ...process.env, APPIUM_HOME: process.cwd() } });
for (let i = 0; i < 400; i += 1) {
  try { if ((await fetch('http://127.0.0.1:4723/status')).ok) break; } catch { /* non ancora */ }
  await dormi(1000);
}

const apriSessione = () => remote({
  hostname: '127.0.0.1', port: 4723, logLevel: 'warn', connectionRetryTimeout: 1500000, connectionRetryCount: 0,
  capabilities: {
    platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:udid': udid,
    'appium:platformVersion': runtime.version.split('.').slice(0, 2).join('.'),
    'appium:language': 'it', 'appium:locale': 'it_IT', 'appium:noReset': true,
    'appium:wdaLaunchTimeout': 900000, 'appium:wdaConnectionTimeout': 900000, 'appium:simulatorStartupTimeout': 600000,
    'appium:newCommandTimeout': 900, 'appium:webviewConnectTimeout': 60000, 'appium:showSafariConsoleLog': false,
    'appium:additionalWebviewBundleIds': ['com.apple.webapp'], 'appium:includeSafariInWebviews': true,
    'appium:safariInitialUrl': 'about:blank', 'appium:usePrebuiltWDA': true, 'appium:derivedDataPath': `${process.env.HOME}/wda`,
  },
});
let d;
for (let i = 1; !d; i += 1) {
  try { d = await apriSessione(); } catch (e) {
    console.log(`sessione, tentativo ${i}: ${String(e.message).slice(-400)}`);
    if (i === 4) throw e;
    await dormi(10000);
  }
}

// --- gli attrezzi
await d.updateSettings({ waitForIdleTimeout: 0, animationCoolOffTimeout: 0 });
const chiudiSafari = () => { try { execFileSync('xcrun', ['simctl', 'terminate', udid, 'com.apple.mobilesafari'], { stdio: 'ignore' }); } catch { /* era gia' chiuso */ } };
let dove = '';
async function contesto(nome) { if (dove !== nome) { await d.switchContext(nome); dove = nome; } }
const nativo = () => contesto('NATIVE_APP');
async function pagina() {
  if (dove && dove !== 'NATIVE_APP') return;
  for (let i = 0; i < 20; i += 1) {
    const web = (await d.getContexts()).map((c) => c.id ?? c).filter((c) => String(c).startsWith('WEBVIEW'));
    if (web.length) { await contesto(web.at(-1)); return; }
    await dormi(1000);
  }
  throw new Error('Nessuna pagina visibile da fuori');
}
async function js(fn, ...a) { await pagina(); return d.execute(fn, ...a); }
let n = 0;
async function foto(nome) {
  n += 1;
  const f = `${DIR}/${String(n).padStart(2, '0')}-${nome}`;
  simctl('io', udid, 'screenshot', '--type=png', '/tmp/s.png');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '70', '-Z', '1400', '/tmp/s.png', '--out', `${f}.jpg`], { stdio: 'ignore' });
  return `${f}.jpg`;
}
async function albero(nome) { await nativo(); writeFileSync(`${DIR}/${nome}.xml`, await d.getPageSource()); }
const SOLO = process.env.SOLO ? new RegExp(process.env.SOLO) : null;
async function passo(nome, fn) {
  if (SOLO && !SOLO.test(nome)) return;
  const p = { nome }; esiti.passi.push(p);
  const t0 = Date.now();
  try { p.esito = (await fn()) ?? 'fatto'; } catch (e) {
    p.errore = String(e.message ?? e).slice(0, 600);
    try { p.foto = await foto(`errore-${nome.replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}`); } catch { /* pazienza */ }
  }
  p.secondi = Math.round((Date.now() - t0) / 1000);
  console.log(JSON.stringify(p)); salva();
}
async function tocca(x, y) { await nativo(); await d.execute('mobile: tap', { x, y }); }
let scarto = { x: 0, y: 0 };
/** Dove comincia la pagina sullo schermo: un tocco vero, letto dalla pagina. */
async function misura() {
  await js(() => {
    window.__t = null;
    const v = document.createElement('div');
    v.id = 'velo-prova'; v.style.cssText = 'position:fixed;inset:0;z-index:99999';
    v.addEventListener('pointerdown', (e) => { window.__t = [e.clientX, e.clientY]; });
    document.body.append(v);
  });
  await nativo();
  const { width, height } = await d.getWindowSize();
  const [x, y] = [Math.round(width / 2), Math.round(height / 2)];
  await tocca(x, y); await dormi(300);
  const t = await js(() => { document.getElementById('velo-prova')?.remove(); return window.__t; });
  if (!t) throw new Error('Il tocco di misura non arriva alla pagina');
  scarto = { x: x - t[0], y: y - t[1] };
  return scarto;
}
/** Che schermata e': cambia quando il gioco ha davvero reagito al tocco. */
const firma = () => js(() => [...document.querySelectorAll('.pl-screen, .pl-elenco, [role=dialog], .pl-tappe')].map((e) => e.className).join('|') + (document.querySelector('h1, .pl-pagina__titolo')?.innerText ?? '') + document.querySelectorAll('button').length);
/** Un pulsante della pagina, per nome o testo, toccato dal vero. Il simulatore e' lento: si aspetta la reazione, non un tempo. */
const tocchi = [];
async function premi(testo, sel = null) {
  for (let k = 1; k <= 3; k += 1) {
    const r = await js((s) => {
      const re = new RegExp(s, 'i');
      const b = [...document.querySelectorAll('button, a')].find((e) => e.getClientRects().length && (re.test(e.getAttribute('aria-label') ?? '') || re.test(e.innerText ?? '')));
      if (!b) return null;
      b.scrollIntoView({ block: 'nearest' });
      const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2];
    }, testo);
    if (!r) throw new Error(`Pulsante «${testo}» non trovato`);
    const prima = await firma(); const t0 = Date.now();
    await tocca(r[0] + scarto.x, r[1] + scarto.y);
    while (Date.now() - t0 < 20000) {
      const ok = sel ? await js((q) => Boolean(document.querySelector(q)), sel) : prima !== await firma();
      if (ok) { tocchi.push([testo, k, Date.now() - t0]); await dormi(2500); return; }
      await dormi(300);
    }
  }
  throw new Error(`«${testo}» toccato tre volte senza effetto`);
}
const aspetta = async (sel, ms = 20000) => {
  const fine = Date.now() + ms;
  while (Date.now() < fine) { if (await js((s) => Boolean(document.querySelector(s)), sel)) return true; await dormi(400); }
  throw new Error(`Non arriva ${sel}`);
};
async function vai(url) { await pagina(); await d.url(url); await aspetta('.pl-screen', 40000); await dormi(1500); }
/** Parte da uno stato scelto: livelli superati e grafica. */
async function parti(superati, extra = {}) {
  await vai(SITO);
  await js((q, s) => {
    localStorage.clear();
    localStorage.setItem('plinto:settings', JSON.stringify({ versione: 2, introVista: true, lingua: 'it', animazioni: true, audio: true, vibrazione: true, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, torreVista: true, arenaVista: true, grafica: '3d', ...s }));
    const livelli = {}; for (let i = 1; i <= q; i += 1) livelli[i] = { mosse: 9, punteggio: 400, tentativi: 1 };
    localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
  }, superati, extra);
  await vai(SITO);
  if (!extra.grafica) await aspetta('.pl-citta--home[data-pronta] canvas', 40000).catch(() => {});
}
/** Che cosa non sta nello schermo. */
async function inPagina(fn) {
  // La politica di sicurezza del gioco vieta eval: la risposta si lascia in window.__r.
  await js(() => { window.__r = null; });
  await js(fn);
  for (let i = 0; i < 40; i += 1) { const v = await js(() => window.__r ?? null); if (v) return v; await dormi(500); }
  throw new Error('Nessuna risposta dalla pagina');
}
const forma = () => js(() => {
  const W = innerWidth, H = innerHeight;
  const s = document.scrollingElement; const p = document.querySelector('.pl-screen');
  const fuori = [], tagliati = [];
  document.querySelectorAll('.pl-screen button, .pl-screen p, .pl-screen h1, .pl-screen h2, .pl-screen span').forEach((e) => {
    const r = e.getBoundingClientRect(); if (!r.width || !e.innerText?.trim() || e.closest('.pl-sr')) return;
    const nome = e.innerText.trim().slice(0, 40);
    if (r.left < -1 || r.right > W + 1) fuori.push([nome, Math.round(r.left), Math.round(r.right)]);
    const c = getComputedStyle(e);
    if (c.overflow !== 'visible' && c.display !== 'inline' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) tagliati.push([nome, e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
  });
  const sotto = [...document.querySelectorAll('.pl-screen button')].filter((e) => e.getBoundingClientRect().bottom > H + 1).map((e) => (e.innerText || e.getAttribute('aria-label') || '').slice(0, 30));
  return { finestra: [W, H], schermo: [screen.width, screen.height], scorreLaPagina: [s.scrollWidth - W, s.scrollHeight - H, scrollY], scorreLaSchermata: p ? p.scrollHeight - p.clientHeight : null, fuori, tagliati, sotto };
});
const tela = () => js(() => ({ tele: document.querySelectorAll('canvas').length, pronta: Boolean(document.querySelector('[data-pronta] canvas')), tre: Boolean(document.querySelector('.pl-tre')) || document.documentElement.classList.contains('pl-tre'), lenta: localStorage.getItem('plinto:grafica-lenta') }));
const plancia = () => js(() => [...document.querySelectorAll('.pl-plancia .pl-cella')].map((c) => (c.querySelector('.pl-blocco') ? 1 : 0)).join(''));

/** Una mossa vera col dito: pezzo sollevato di 1,35 caselle, come in useTrascinamento.js. */
async function trascina({ handIndex, row, col }, { ferma = false } = {}) {
  const p = await js((i, r, c) => {
    const z = document.querySelectorAll('.pl-tray .pl-tray__posto')[i]?.querySelector('.pl-pezzo');
    if (!z) return null;
    const rp = z.getBoundingClientRect(), t = z.firstElementChild.getBoundingClientRect();
    const k = document.querySelectorAll('.pl-plancia .pl-cella');
    const a = k[0].getBoundingClientRect();
    const px = (k[8].getBoundingClientRect().left - a.left) / 8, py = (k[72].getBoundingClientRect().top - a.top) / 8;
    const x = rp.left + rp.width / 2, y = rp.top + rp.height / 2;
    return { x, y, X: a.left + c * px + ((x - rp.left) / t.width) * a.width, Y: a.top + r * py + ((y - rp.top) / t.height) * a.height + 1.35 * a.height };
  }, handIndex, row, col);
  if (!p) throw new Error(`Nessun pezzo ${handIndex}`);
  await nativo();
  const azione = [{ type: 'pointer', id: 'dito', parameters: { pointerType: 'touch' }, actions: [
    { type: 'pointerMove', duration: 0, x: Math.round(p.x + scarto.x), y: Math.round(p.y + scarto.y) },
    { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 },
    { type: 'pointerMove', duration: 450, x: Math.round(p.X + scarto.x), y: Math.round(p.Y + scarto.y) },
    { type: 'pause', duration: ferma ? 5000 : 200 }, { type: 'pointerUp', button: 0 },
  ] }];
  if (!ferma) { await d.performActions(azione); return; }
  const fine = d.performActions(azione); await dormi(3000); await foto('pezzo-in-mano'); await fine;
}
async function giocaLivello(numero, quante = Infinity, fotoA = -1) {
  const mosse = sequenzaVincente(QUADRI[numero - 1]);
  const dati = { mosse: mosse.length, giocate: 0, aVuoto: 0 };
  for (const [i, m] of mosse.slice(0, quante).entries()) {
    let ok = false;
    for (let k = 0; k < 3 && !ok; k += 1) {
      const vassoio = () => js(() => (document.querySelector('.pl-tray') ? [...document.querySelectorAll('.pl-tray .pl-tray__posto')].map((q) => q.querySelector('.pl-pezzo')?.innerHTML.length ?? 0).join() : 'fine'));
      const prima = `${await plancia()}|${await vassoio()}`;
      await trascina(m, { ferma: i === fotoA && k === 0 }); 
      for (const t0 = Date.now(); !ok && Date.now() - t0 < 10000;) { ok = prima !== `${await plancia()}|${await vassoio()}`; if (!ok) await dormi(300); }
      await dormi(2500);
      if (!ok) dati.aVuoto += 1;
    }
    if (!ok) throw new Error(`Mossa ${i + 1} non presa dopo 3 tentativi; ${JSON.stringify(dati)}`);
    dati.giocate += 1;
  }
  return dati;
}

// --- la prova
await passo('primo avvio', async () => {
  await vai(SITO);
  await js(() => { localStorage.clear(); }); await vai(SITO);
  await misura(); await foto('primo-avvio');
  return { scarto, ...(await js(() => ({ ua: navigator.userAgent, lingua: navigator.language, webgl2: Boolean(document.createElement('canvas').getContext('webgl2')), capace: Boolean(document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })), vibra: 'vibrate' in navigator, condivide: 'share' in navigator, webp: document.fonts?.size }))), forma: await forma(), tela: await tela() };
});
await passo('livello 1 dal primo avvio, col dito', async () => {
  await js(() => {
    window.__err = []; addEventListener('error', (e) => window.__err.push(e.message)); addEventListener('unhandledrejection', (e) => window.__err.push(String(e.reason)));
    const V = window.AudioContext; window.__audio = []; window.AudioContext = class extends V { constructor(...a) { super(...a); window.__audio.push(this); } };
  });
  await js(() => {
    // Diario della grafica automatica: quando la tela c'e', quanto e' densa, quando si passa alla leggera.
    window.__diario = []; let ultimo = '';
    setInterval(() => {
      const t = document.querySelector('.pl-tavolo-tre canvas');
      const s = JSON.stringify({ tela: t ? t.width : 0, tre: Boolean(document.querySelector('.pl-tre')), lenta: localStorage.getItem('plinto:grafica-lenta') });
      if (s !== ultimo) { ultimo = s; window.__diario.push([Math.round(performance.now()), s]); }
    }, 100);
  });
  await premi('^Gioca$', '.pl-plancia');
  for (let i = 0; i < 12; i += 1) { await foto(`attimo-${i}`); await dormi(1500); }
  await misura(); await foto('livello-1');
  const f = await forma();
  const g = await giocaLivello(1, Infinity, 1);
  await dormi(3000); await foto('livello-1-finito');
  return { ...g, forma: f, fine: await js(() => document.querySelector('.pl-quadro-esito')?.innerText), errori: await js(() => window.__err), audio: await js(() => window.__audio.map((a) => a.state)), diario: await js(() => window.__diario), tela: await tela() };
});
await passo('audio dopo essere usciti e rientrati', async () => {
  await nativo(); await d.execute('mobile: backgroundApp', { seconds: 4 }); await dormi(2000);
  const subito = await js(() => window.__audio?.map((a) => a.state));
  await foto('dopo-il-rientro');
  return { subito, errori: await js(() => window.__err), tela: await tela() };
});
await passo('home in 3D', async () => {
  await parti(24); await aspetta('.pl-citta--home[data-pronta] canvas', 60000).catch(() => {}); await dormi(4000);
  await foto('home-3d'); await misura();
  return { scarto, forma: await forma(), tela: await tela() };
});
await passo('installa: le istruzioni', async () => {
  await premi('^Installa sul telefono', '.pl-installa-passi'); await foto('istruzioni-installa');
  return { testo: await js(() => document.querySelector('.pl-screen')?.innerText), forma: await forma() };
});
await passo('mappa in 3D', async () => {
  await parti(24); await misura(); await premi('^Mappa dei livelli'); await dormi(5000); await foto('mappa-3d');
  const f = await forma(); await premi('^Tutti i livelli'); await foto('elenco-livelli');
  return { mappa: f, elenco: await forma(), tela: await tela() };
});
await passo('livello 25 in 3D e ripresa', async () => {
  await parti(24); await misura(); await premi('^Livello 25', '.pl-apertura__azioni'); await foto('presentazione-25');
  const f0 = await forma();
  await js(() => { document.querySelector('.pl-apertura__azioni .pl-btn--primario').click(); }); await aspetta('.pl-plancia', 40000); await dormi(4000);
  await misura(); await foto('livello-25-3d');
  const f = await forma(); const g = await giocaLivello(25, 4); await foto('livello-25-dopo-4-mosse');
  const prima = await plancia(); const t = await tela();
  chiudiSafari(); await dormi(2000);
  simctl('openurl', udid, SITO); await dormi(6000); dove = '';
  await aspetta('.pl-screen', 40000); await dormi(2500); await foto('safari-chiuso-e-riaperto');
  if (!(await js(() => Boolean(document.querySelector('.pl-plancia'))))) { await misura(); await premi('^Livello 25'); await dormi(2500); }
  const dopo = await plancia(); await foto('partita-ripresa');
  return { ...g, stessaPartita: prima === dopo, presentazione: f0, forma: f, tela: t };
});
await passo('coricato', async () => {
  await nativo(); for (let i = 0; ; i += 1) { try { await d.setOrientation('LANDSCAPE'); break; } catch (e) { if (i === 4) throw e; await dormi(3000); } } await dormi(5000); await foto('livello-coricato');
  const livello = await forma(); await parti(24); await dormi(4000); await foto('home-coricata'); const home = await forma();
  return { livello, home };
});
await passo('di nuovo dritto', async () => { await nativo(); await d.setOrientation('PORTRAIT').catch(() => {}); await dormi(4000); });
for (const [voce, nome] of [['^Come si gioca', 'come-si-gioca'], ['^Impostazioni', 'impostazioni'], ['^Statistiche', 'statistiche'], ['profilo di gioco', 'profilo'], ['^Info', 'info'], ['^Duello', 'duello'], ['^Sfida del giorno', 'sfida'], ['^Partita libera', 'partita-libera']]) {
  await passo(`schermata ${nome}`, async () => { await parti(24); await misura(); await premi(voce); await dormi(2500); await foto(nome); return forma(); });
}
await passo('service worker', async () => {
  await vai(SITO); await dormi(4000);
  return inPagina(() => { (async () => { const r = await navigator.serviceWorker.getRegistration(); const c = await caches.keys(); window.__r = { attivo: r?.active?.scriptURL, stato: r?.active?.state, cache: await Promise.all(c.map(async (k) => [k, (await (await caches.open(k)).keys()).length])) }; })().catch((e) => { window.__r = String(e); }); });
});

/** Trova un comando di sistema fra piu' nomi possibili. */
async function comando(nomi, ms = 8000) {
  await nativo(); const fine = Date.now() + ms;
  const p = nomi.map((q) => `label == "${q}" OR name == "${q}"`).join(' OR ');
  while (Date.now() < fine) {
    for (const e of await d.$$(`-ios predicate string:(${p}) AND visible == 1`)) return e;
    await dormi(600);
  }
  return null;
}
await passo('aggiungi alla schermata Home', async () => {
  await parti(24, { grafica: 'leggera', animazioni: false }); const via = [];
  if (LOCALE) {
    await misura(); await premi('^Installa sul telefono', '.pl-installa-passi'); await premi('^Copia i progressi', '.pl-installa-esito:not(:empty)'); await dormi(1500); await foto('progressi-copiati');
    esiti.copia = await js(() => document.querySelector('.pl-installa-esito')?.innerText);
    await js(() => { document.querySelector('.pl-pagina__testata button').click(); }); await dormi(1500);
  }
  // Un segno in ogni deposito: dall'icona si guarda quale si ritrova.
  esiti.semi = await inPagina(() => { (async () => { document.cookie = 'segno=1; max-age=86400; path=/'; const c = await caches.open('segno'); await c.put('./segno', new Response('1')); window.__r = document.cookie; })().catch((e) => { window.__r = String(e); }); });
  await nativo(); await foto('safari-comandi'); await albero('safari-comandi');
  let c = await comando(['Condividi', 'Share', 'ShareButton'], 3000);
  if (!c) { const m = await comando(['Altro', 'More', 'MoreMenuButton', 'PageFormatMenuButton'], 5000); if (!m) throw new Error('Nessun «Altro» e nessun «Condividi»'); via.push(await m.getAttribute('label')); await m.click(); await dormi(1500); await foto('safari-altro'); await albero('safari-altro'); c = await comando(['Condividi', 'Share', 'ShareButton']); }
  if (!c) throw new Error('«Condividi» non trovato');
  via.push(await c.getAttribute('label')); await c.click(); await dormi(3000); await foto('foglio-condividi'); await albero('foglio-condividi');
  const nomi = ['Aggiungi alla schermata Home', 'Aggiungi a schermata Home', 'Aggiungi alla schermata Home', 'Aggiungi a Home', 'Add to Home Screen'];
  let a = await comando(nomi, 2000);
  const { width, height } = await d.getWindowSize();
  for (let i = 0; i < 5 && !a; i += 1) {
    const altro = i === 0 ? await comando(['Visualizza altro', 'Mostra altro', 'View More'], 4000) : null;
    if (altro) { via.push(await altro.getAttribute('label')); await altro.click(); await dormi(1500); await foto('foglio-altro'); await albero('foglio-altro'); } else {
      await d.execute('mobile: dragFromToForDuration', { duration: 0.1, fromX: width / 2, fromY: height * 0.8, toX: width / 2, toY: height * 0.35 }); await dormi(1200);
    }
    a = await comando(nomi, 1500);
  }
  await foto('foglio-scorso');
  if (!a) { await albero('foglio-scorso'); throw new Error('«Aggiungi alla schermata Home» non trovato'); }
  via.push(await a.getAttribute('label')); await a.click(); await dormi(2500); await foto('aggiungi'); await albero('aggiungi');
  const b = await comando(['Aggiungi', 'Add']); if (!b) throw new Error('«Aggiungi» non trovato');
  await b.click(); await dormi(4000); await foto('schermata-home');
  return via;
});
async function apriIcona() {
  chiudiSafari(); await nativo();
  await d.execute('mobile: pressButton', { name: 'home' }); await dormi(2500);
  await d.updateSettings({ defaultActiveApplication: 'com.apple.springboard' });
  let i = await comando(['PLINTO'], 4000);
  const { width, height } = await d.getWindowSize();
  for (let k = 0; k < 3 && !i; k += 1) { await d.execute('mobile: dragFromToForDuration', { duration: 0.1, fromX: width * 0.85, fromY: height / 2, toX: width * 0.1, toY: height / 2 }); await dormi(1500); i = await comando(['PLINTO'], 1500); }
  if (!i) { await albero('home-telefono'); throw new Error('Icona PLINTO non trovata'); }
  await foto('icona'); await i.click(); await dormi(7000);
}
await passo('aperto dall\'icona', async () => {
  await apriIcona(); await foto('app-aperta'); await albero('app-aperta');
  const contesti = await d.execute('mobile: getContexts', { waitForWebviewMs: 8000 });
  return { contesti };
});
await passo('app: quanto e\' alta, e che cosa ritrova', async () => {
  dove = ''; await pagina();
  const misure = () => js(() => {
    const h = (v) => { const e = document.createElement('div'); e.style.cssText = `position:fixed;top:0;height:${v};width:1px`; document.body.append(e); const r = e.getBoundingClientRect().height; e.remove(); return r; };
    const b = (q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r ? [r.top, r.bottom] : null; };
    return { inner: innerHeight, client: document.documentElement.clientHeight, visual: visualViewport.height, schermo: screen.height, scrollY, vh: h('100vh'), lvh: h('100lvh'), dvh: h('100dvh'), svh: h('100svh'), cento: h('100%'), sopra: h('env(safe-area-inset-top)'), sotto: h('env(safe-area-inset-bottom)'), app: b('.pl-app'), radice: b('#root'), standalone: navigator.standalone, media: matchMedia('(display-mode: standalone)').matches };
  });
  const r = { prima: await misure() };
  r.ritrova = await inPagina(() => { (async () => { window.__r = { cookie: document.cookie, cache: await caches.keys(), locale: Object.keys(localStorage) }; })().catch((e) => { window.__r = String(e); }); });
  for (const [nome, css] of [['vh', 'html,body,#root{height:100vh !important}'], ['lvh', 'html,body,#root{height:100lvh !important}'], ['schermo', `html,body,#root{height:${r.prima.schermo}px !important}`]]) {
    await js((c) => { document.getElementById('prova-alta')?.remove(); const e = document.createElement('style'); e.id = 'prova-alta'; e.textContent = c; document.head.append(e); }, css);
    await dormi(1500); r[nome] = await misure(); await foto(`alta-${nome}`);
  }
  return r;
});
if (LOCALE) await passo('app: incolla i progressi di Safari', async () => {
  dove = ''; await pagina(); await js(() => { document.getElementById('prova-alta')?.remove(); }); await misura(); await foto('app-primo-avvio');
  await premi('^Ho già giocato nel browser', '.pl-installa-passi'); await dormi(1500); await foto('app-riprendi');
  const q = await js(() => { const e = [...document.querySelectorAll('button')].find((x) => /^Incolla i progressi/.test(x.innerText)); const z = e.getBoundingClientRect(); return [z.left + z.width / 2, z.top + z.height / 2]; });
  await tocca(q[0] + scarto.x, q[1] + scarto.y); await dormi(2500); await foto('app-incolla-chiede'); await albero('app-incolla-chiede');
  const chiede = await comando(['Incolla', 'Paste', 'Consenti di incollare', 'Allow Paste'], 5000); if (chiede) await chiede.click();
  await dormi(3000); await foto('app-incollato');
  const testo = await js(() => document.querySelector('.pl-screen')?.innerText);
  await premi('^Vai alla home', '.pl-home__menu'); await dormi(6000); await foto('app-home');
  return { chiede: Boolean(chiede), testo, livelloInHome: await js(() => document.querySelector('.pl-home__azioni .pl-btn--primario')?.innerText), livelli: await js(() => Object.keys(JSON.parse(localStorage.getItem('plinto:quadri') ?? '{}').livelli ?? {}).length), forma: await forma() };
});
await passo('senza rete: Safari', async () => {
  await nativo(); await d.updateSettings({ defaultActiveApplication: 'auto' });
  chiudiSafari();
  execFileSync('sudo', ['sh', '-c', `echo "127.0.0.1 ${new URL(SITO).host}\n::1 ${new URL(SITO).host}" >> /etc/hosts; dscacheutil -flushcache; killall -HUP mDNSResponder`]);
  await dormi(3000); simctl('openurl', udid, SITO); await dormi(7000); dove = '';
  await foto('senza-rete-safari'); await aspetta('.pl-screen', 30000);
  return js(() => ({ titolo: document.title, home: Boolean(document.querySelector('.pl-home')) }));
});
await passo('senza rete: la rete manca davvero', () => { return inPagina(() => { fetch(`./manca-${Date.now()}.json`, { cache: 'no-store' }).then((r) => { window.__r = `RISPONDE ${r.status}`; }, (e) => { window.__r = `nessuna risposta: ${e}`; }); }); });
await passo('senza rete: dall\'icona', async () => {
  await nativo(); try { await d.execute('mobile: terminateApp', { bundleId: 'com.apple.webapp' }); } catch { /* non era aperta */ }
  await apriIcona(); await foto('senza-rete-app');
});
esiti.tocchi = tocchi; salva();
await d.deleteSession().catch(() => {});
appium.kill();
process.exit(0);
