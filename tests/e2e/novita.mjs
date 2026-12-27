/**
 * Le due novita' di ogni opera (PO-058) nel gioco vero.
 *
 *  N1  Un livello per opera con tutte e due le novita', vinto col mouse nella grafica leggera e
 *      in 3D: dopo ogni mossa la griglia che il giocatore vede e' quella del motore, casella per
 *      casella (acqua, sabbia, spettatori, posti occupati), e alla fine il livello e' vinto.
 *  N2  La presentazione del livello spiega le sue novita', in italiano e in inglese, e la riga
 *      sopra la griglia sta in UNA riga anche sul telefono piu' stretto.
 *  N3  «Rimetti a posto il pezzo» torna indietro di tutto (blocchi, acqua, conto) senza rifar
 *      vedere il film.
 *  N4  Una partita lasciata a meta' su una versione PRECEDENTE del livello non si riprende: si
 *      ricomincia da capo coi pezzi giusti. Quella del livello di adesso invece si riprende.
 *  N5  La presentazione fa vedere UN esempio animato e una frase; il consiglio compare solo dopo un
 *      tentativo andato male; con le animazioni spente l'esempio resta fermo.
 *  N8  Il piccone dice che l'acqua resta; chi perde legge il consiglio per l'obiettivo che manca.
 *  N9  A 360x640 ogni passo della guida al primo avvio si legge senza scorrere, in tutte e due le lingue.
 *  N7  La riga delle novita' non rimpicciolisce la griglia sui telefoni bassi, e sta su una riga sola.
 *  N6  A 360x640 la presentazione sta tutta sopra GIOCA, anche riaprendo un livello perso; coi caratteri al 200% gli esempi crescono.
 *
 * Uso: npm run e2e-novita   (con `-- torre` N1 solo per quell'opera)
 */
import { chiudiAllUscita } from '../../tools/server-di-prova.mjs';
import { firmaDi, voceDelLivello } from '../../src/state/livelloAMeta.js';
import { serializeGame } from '../../src/core/engine.js';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { QUADRI, OPERE, quadroNumero } from '../../src/config/quadri.js';
import { traduttore } from '../../src/i18n/index.js';
import { ACQUA, FONTANA, CREPATO, eMattone, SABBIA, eMasso, eGradino, idx } from '../../src/core/grid.js';
import { tempiDelFilm, conAcqua } from '../../src/core/novita.js';
import { iniziaQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { allPlacements } from '../../src/core/grid.js';
import { posizioneMossa, sequenzaVincente } from '../../tools/sequenza-vincente.mjs';

const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const OUT = process.env.PLINTO_E2E_OUT ?? '/tmp/plinto-novita';
await mkdir(OUT, { recursive: true });
const errori = [];

async function serverRisponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; }
  catch { return false; }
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
  executablePath: ESEGUIBILE, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

/**
 * Una pagina del sito SENZA il gioco, da cui scrivere i dati della prova. Dal gioco, sotto carico, il
 * suo primo salvataggio arrivava dopo e li cancellava: si apriva la guida invece della home. L'icona
 * vuota evita la richiesta di /favicon.ico, che non c'e' e veniva contata come errore del gioco.
 */
async function paginaVuota(page) {
  const url = new URL('vuota-di-prova', INDIRIZZO).href;
  await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
  await page.goto(url);
}

/** Un livello aperto dalla home, fermo sulla sua presentazione. */
async function apri(n, { lingua = 'it', w = 360, h = 640, grafica = 'leggera', partita = null, tentativi = 0, animazioni = false } = {}) {
  const contesto = await browser.newContext({ viewport: { width: w, height: h }, locale: lingua === 'it' ? 'it-IT' : 'en-GB' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`errore di pagina: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(`console: ${m.text()}`); });
  await paginaVuota(page);
  await page.evaluate(({ n: num, l, g, p, tent, anim }) => {
    window.localStorage.clear();
    window.localStorage.setItem('plinto:settings', JSON.stringify({
      versione: 2, introVista: true, lingua: l, animazioni: anim, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, grafica: g,
    }));
    const livelli = {};
    for (let i = 1; i < num; i += 1) livelli[i] = { mosse: 12, punteggio: 300, tentativi: 1 };
    if (tent) livelli[num] = { tentativi: tent };
    window.localStorage.setItem('plinto:quadri', JSON.stringify({ versione: 1, livelli }));
    if (p) window.localStorage.setItem('plinto:partita-quadro', JSON.stringify(p));
  }, { n, l: lingua, g: grafica, p: partita, tent: tentativi, anim: animazioni });
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-home__menu');
  await page.getByRole('button', { name: new RegExp(`(Livello|Level) ${n}\\b`) }).first().click();
  await page.waitForTimeout(300);
  return { contesto, page };
}
const comincia = async (page) => {
  await page.locator('.pl-apertura__azioni .pl-btn--primario').click();
  await page.waitForSelector('.pl-plancia .pl-cella');
  await page.waitForTimeout(200);
};
async function gioca(page, mossa) {
  const p = await posizioneMossa(page, mossa);
  if (!p) return false;
  await page.mouse.move(p.px, p.py);
  await page.mouse.down();
  await page.mouse.move(p.cx, p.cy, { steps: 5 });
  await page.mouse.up();
  return true;
}

/** Quello che la griglia dice al lettore di schermo: e' la stessa in 3D e nella leggera. */
const vista = (page) => page.evaluate(() => [...document.querySelectorAll('.pl-plancia .pl-cella')]
  .map((c) => c.getAttribute('aria-label') ?? ''));
function differenze(viste, partita, t) {
  const male = [];
  viste.forEach((v, i) => {
    const val = partita.grid[i];
    const cosa = val === 0 ? 'cellaLibera' : eMasso(val) ? 'cellaMasso' : eGradino(val) ? 'cellaGradino'
      : val === ACQUA ? 'cellaAcqua' : val === SABBIA ? 'cellaSabbia' : val === FONTANA ? 'cellaFontana'
          : val === CREPATO ? 'cellaCrepato' : eMattone(val) ? 'cellaMattone'
        : partita.novita?.ospiti?.includes(i) ? 'cellaSpettatore' : 'cellaOccupata';
    // «Casella riga 3 colonna 4, acqua», e sulle due caselle della strada anche «partenza» o «arrivo».
    const detto = v.split(', ').slice(1).join(', ');
    const giusto = t(`a11y.${cosa}`);
    if (detto !== giusto && !detto.startsWith(`${giusto}, `)) male.push(`casella ${i}: «${v}», il motore dice «${giusto}»`);
  });
  return male;
}

const conDue = (o) => QUADRI.filter((q) => q.numero >= o.da && q.numero <= o.a && q.novita?.tipi.length === 2);
const t = traduttore('it');

for (const opera of OPERE) {
  const q = conDue(opera)[0];
  if (process.argv[2] && process.argv[2] !== opera.id) continue;
  if (!q) { errori.push(`N1: ${opera.id} non ha livelli con due novita'`); continue; }
  const mosse = sequenzaVincente(q, 80);
  if (!mosse) { errori.push(`N1: il motore non supera il ${q.numero}: la prova non prova nulla`); continue; }
  for (const grafica of ['leggera', '3d']) {
    const dove = `N1 livello ${q.numero}, ${grafica}`;
    console.log(`${dove} (${q.novita.tipi.join(' + ')})...`);
    const { contesto, page } = await apri(q.numero, { grafica, w: 390, h: 844 });
    await comincia(page);
    let partita = iniziaQuadro(q, { now: 0 });
    const visti = new Set();
    for (const [i, m] of mosse.entries()) {
      partita = giocaNelQuadro(q, partita, m.handIndex, m.row, m.col, 0);
      if (!(await gioca(page, m))) { errori.push(`${dove}: alla mossa ${i + 1} il pezzo non si trova`); break; }
      const film = partita.lastMove.film ?? [];
      await page.waitForTimeout(tempiDelFilm(film, partita.lastMove.groups.length > 0).fine + 150);
      const nuovo = film.find((p) => !visti.has(p.tipo));
      if (nuovo) { film.forEach((p) => visti.add(p.tipo)); await page.screenshot({ path: `${OUT}/n1-${q.numero}-${grafica}-${i + 1}.png` }); }
      if (i === mosse.length - 1) break;
      const male = differenze(await vista(page), partita, t);
      if (male.length) { errori.push(`${dove}, mossa ${i + 1}: ${male.slice(0, 3).join('; ')}`); break; }
      if (grafica === 'leggera') {
        const seduti = await page.locator('.pl-seduto').count();
        if (seduti !== (partita.novita.seduti ?? 0)) { errori.push(`${dove}, mossa ${i + 1}: ${seduti} seduti, il motore ne conta ${partita.novita.seduti}`); break; }
      }
    }
    if (!visti.size) errori.push(`${dove}: nessuna novita' in tutta la partita: la prova non prova nulla`);
    await page.waitForSelector('.pl-quadro-esito, .pl-trionfo', { timeout: 8000 }).catch(() => {});
    const salvato = await page.evaluate((k) => JSON.parse(window.localStorage.getItem('plinto:quadri')).livelli[k], q.numero);
    if (!salvato?.mosse) errori.push(`${dove}: finite le mosse, il livello non risulta vinto`);
    await contesto.close();
  }
}

console.log('N2. La presentazione spiega le novita\', la riga sopra la griglia resta una...');
for (const lingua of ['it', 'en']) {
  const tl = traduttore(lingua);
  for (const opera of OPERE) {
    const q = conDue(opera)[0];
    if (!q) continue;
    const { contesto, page } = await apri(q.numero, { lingua, w: 320, h: 640 });
    const dove = `N2 livello ${q.numero} (${lingua})`;
    const testo = await page.locator('body').innerText();
    const DETTO = { carro: 'carri', crollo: 'crolli', spettatori: 'spettatori', mosaico: 'tessere', fontane: 'fontane', mattoni: 'mattoni' };
    for (const tipo of q.novita.tipi) {
      if (q.obiettivi.some((o) => o.tipo === DETTO[tipo])) continue; // lo spiega l'obiettivo
      const regola = tl(`novita.regole.${tipo}`, { ogni: q.novita.ogni });
      if (!testo.replace(/\s+/g, ' ').includes(regola.replace(/\s+/g, ' '))) errori.push(`${dove}: non spiega «${tipo}»`);
    }
    await page.screenshot({ path: `${OUT}/n2-${q.numero}-${lingua}.png`, fullPage: true });
    await comincia(page);
    const m = await page.locator('.pl-cartello:visible, .pl-catena__cartello:visible').evaluate((n) => ({
      // Le righe vere del testo: `line-height: normal` non e' un numero, e dividere per quello dava NaN.
      righe: (() => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((x) => Math.round(x.top / 6))).size; })(),
      taglio: n.scrollWidth - n.clientWidth, testo: n.innerText, sporge: document.documentElement.scrollWidth - window.innerWidth,
    }));
    if (m.righe > 1 || m.taglio > 1 || m.sporge > 0) errori.push(`${dove}: la riga «${m.testo}» prende ${m.righe} righe, tagliata di ${m.taglio} px, pagina fuori di ${m.sporge}`);
    await contesto.close();
  }
}

console.log('N7. Coi telefoni bassi la riga delle novita\' non rimpicciolisce la griglia...');
{
  const casella = async (n, opzioni, dopo = null) => {
    const { contesto, page } = await apri(n, opzioni);
    await comincia(page);
    const lato = (await page.locator('.pl-plancia .pl-cella').first().boundingBox()).width;
    if (dopo) await dopo(page);
    await contesto.close();
    return lato;
  };
  // Dove l'obiettivo e' la Catena, la barra deve dire come si chiama (PO-068).
  for (const [n, w, h] of [[34, 360, 640], [134, 360, 640], [134, 320, 568]]) for (const grafica of ['3d', 'leggera']) for (const lingua of ['it', 'en']) {
    await casella(n, { grafica, lingua, w, h }, async (page) => {
      const tl = traduttore(lingua);
      const m = await page.locator('.pl-catena__cartello').evaluate((c, x) => {
        c.textContent = x;
        const nome = c.parentElement.querySelector('.pl-hud__etichetta'); const barra = c.parentElement.querySelector('.pl-catena__barra');
        const a = c.getBoundingClientRect(); const b = nome.getBoundingClientRect(); const k = barra.getBoundingClientRect();
        return { nome: b.width, tagliato: c.scrollWidth - c.clientWidth, sopra: a.right - b.left, barra: k.height, sotto: Math.abs(k.left - b.left) + Math.abs(k.right - b.right) };
      }, tl(n < 100 ? 'novita.cartello.fiumeUno' : 'novita.cartello.ventoSinistraUno').replace(/^/, n < 100 ? '' : '← '));
      if (!m.nome || m.tagliato > 0 || m.sopra > 1 || m.barra < 5 || m.sotto > 4) errori.push(`N7: livello ${n}, ${w}x${h}, ${grafica}, ${lingua}: la Catena non ha il suo nome (${JSON.stringify(m)})`);
      if (w === 360) await page.screenshot({ path: `${OUT}/n7-catena-${n}-${grafica}.png` });
    });
  }
  // La riga piu' lunga che il gioco sa dire, con la Catena accesa accanto.
  const piuLunga = async (page) => {
    // Dove la Catena non serve la barra non c'e', e la riga delle novita' sta da sola (PO-071).
    const riga = page.locator('.pl-catena__cartello, .pl-cartello--solo');
    if ((await riga.count()) !== 1) { errori.push('N7: 320 px, la riga delle novita\' non sta ne\' con la Catena ne\' da sola'); return; }
    for (const lingua of ['it', 'en']) {
      const tl = traduttore(lingua);
      const testo = `${tl('novita.cartello.posti', { n: 12 })} · ${tl('novita.cartello.sabbiaUno')}`;
      const m = await riga.evaluate((n, x) => {
        n.textContent = x; n.closest('.pl-catena')?.classList.remove('pl-catena--riposo');
        return n.scrollWidth - n.clientWidth;
      }, testo);
      if (m > 1) errori.push(`N7: ${page.viewportSize().width} px, «${testo}» tagliata di ${m} px con la Catena accesa`);
    }
  };
  await Promise.all(['3d', 'leggera'].map(async (grafica) => {
    // Il confronto e' con un livello senza novita' e con la barra della Catena: il livello 1 non l'ha
    // piu' (PO-071), e le sue caselle sono piu' grandi per questo.
    const senza = await casella(16, { grafica });
    for (const n of [3, 61, 241, 295]) {
      const con = await casella(n, { grafica });
      if (con < senza - 1.5) /* un obiettivo su due righe ne costa 1,1; la riga in piu' da 3,3 a 5 */ errori.push(`N7: 360x640 ${grafica}, livello ${n}: caselle da ${con.toFixed(1)} px, al livello 16 sono ${senza.toFixed(1)}`);
    }
    for (const n of [241, 295]) for (const [w, h] of [[320, 568], [360, 640]]) await casella(n, { grafica, w, h }, piuLunga);
  }));
}

console.log('N3. Rimettere a posto il pezzo torna indietro di tutto...');
{
  const q = conDue(OPERE[0])[0];
  const mosse = sequenzaVincente(q, 80) ?? [];
  let partita = iniziaQuadro(q, { now: 0 });
  const { contesto, page } = await apri(q.numero, { w: 390, h: 844 });
  await comincia(page);
  // Due casi: si annulla la mossa che ha il film (acqua e conto tornano), e si annulla quella DOPO
  // (torna `lastMove` di prima, col suo film: non deve ripartire). Il secondo mancava, e la prova
  // passava anche senza la guardia di `useFilm.js`.
  const provati = new Set();
  for (const m of mosse) {
    const prima = partita;
    partita = giocaNelQuadro(q, partita, m.handIndex, m.row, m.col, 0);
    const film = partita.lastMove.film ?? [];
    const attesa = tempiDelFilm(film, partita.lastMove.groups.length > 0).fine + 150;
    await gioca(page, m);
    await page.waitForTimeout(attesa);
    const caso = film.length ? 'con film' : prima.lastMove?.film?.length ? 'dopo un film' : null;
    const indietro = page.getByRole('button', { name: t('gioca.annulla') });
    if (!caso || provati.has(caso) || !(await indietro.count())) continue;
    await indietro.click();
    await page.waitForTimeout(80);
    for (let k = 0; k < 6; k += 1) {
      if (await page.locator('.pl-colpo-novita').count()) { errori.push(`N3 (${caso}): rimettendo a posto il pezzo riparte il film`); break; }
      await page.waitForTimeout(150);
    }
    const male = differenze(await vista(page), prima, t);
    if (male.length) errori.push(`N3 (${caso}): la griglia non torna com'era: ${male.slice(0, 3).join('; ')}`);
    provati.add(caso);
    if (provati.size === 2) break;
    await gioca(page, m);
    await page.waitForTimeout(attesa);
  }
  if (provati.size < 2) errori.push(`N3: provati solo i casi «${[...provati].join(', ')}»: la prova non prova tutto`);
  await contesto.close();
}

console.log('N4. La partita a meta\' di un livello rifatto non si riprende...');
{
  const q = quadroNumero(conDue(OPERE[0])[0].numero);
  const { contesto, page } = await apri(q.numero, { w: 390, h: 844 });
  await comincia(page);
  await gioca(page, sequenzaVincente(q, 80)[0]);
  await page.waitForTimeout(700);
  const voce = await page.evaluate(() => JSON.parse(window.localStorage.getItem('plinto:partita-quadro')));
  await contesto.close();
  const mosseViste = async (partita) => {
    const a = await apri(q.numero, { w: 390, h: 844, partita });
    if (await a.page.locator('.pl-apertura__azioni').count()) await comincia(a.page);
    const n = await a.page.locator('.pl-obiettivo__mosse').innerText();
    await a.contesto.close();
    return Number(n.match(/\d+/)?.[0]);
  };
  const stessa = await mosseViste(voce);
  if (stessa !== q.maxMosse - 1) errori.push(`N4: la partita di adesso non si riprende (mosse rimaste ${stessa}, attese ${q.maxMosse - 1})`);
  const vecchia = await mosseViste({ ...voce, firma: 'livello di una versione precedente' });
  if (vecchia !== q.maxMosse) errori.push(`N4: si riprende la partita di un livello che non c'e' piu' (mosse rimaste ${vecchia}, attese ${q.maxMosse})`);

  // PO-064: chi aggiorna dalla 2.0.2 (voce senza firma) e chi e' gia' rimasto fermo a «Mosse 0» con la
  // 2.1.0 (firma nuova, partita vecchia), su un livello SENZA novita'. Si apre e si gioca, da soli.
  const liscio = quadroNumero(24);
  const partitaVecchia = { ...serializeGame(iniziaQuadro(liscio, { now: Date.parse('2026-12-24T12:00:00Z') })) };
  partitaVecchia.stats = { ...partitaVecchia.stats, moves: liscio.maxMosse + 2 };
  for (const [chi, voceVecchia] of [
    ['aggiorna dalla 2.0.2', { numero: 24, partita: partitaVecchia, presentazione: false }],
    ['e\' gia\' bloccato', { numero: 24, firma: firmaDi(liscio), partita: partitaVecchia, presentazione: false }],
  ]) {
    const a = await apri(24, { w: 390, h: 844, partita: voceVecchia });
    if (!(await a.page.locator('.pl-apertura__azioni').count())) errori.push(`N4: chi ${chi} non riparte dalla presentazione del livello 24`);
    else {
      await comincia(a.page);
      const mosse = Number((await a.page.locator('.pl-obiettivo__mosse').innerText()).match(/\d+/)?.[0]);
      if (mosse !== liscio.maxMosse) errori.push(`N4: chi ${chi} riparte con ${mosse} mosse, attese ${liscio.maxMosse}`);
    }
    await a.contesto.close();
  }
}

// ---------- N5. Un esempio che si muove, e poche parole ----------
{
  const primo = QUADRI.find((q) => q.novita?.tipi.includes('carro')).numero;
  // Dove si trova il carro dell'esempio, letto per quattro secondi.
  const posti = async (page) => {
    const visti = new Set();
    for (let i = 0; i < 40; i += 1) {
      visti.add(await page.locator('.pl-esempio__segno--carro').first().getAttribute('style'));
      await page.waitForTimeout(100);
    }
    return visti.size;
  };
  for (const caso of [
    { nome: 'prima volta', animazioni: true, tentativi: 0 },
    { nome: 'dopo un tentativo, animazioni spente', animazioni: false, tentativi: 1 },
  ]) {
    const { contesto, page } = await apri(primo, caso);
    const dove = `N5 livello ${primo}, ${caso.nome}`;
    if (await page.locator('.pl-apertura__passo').count() !== 1) errori.push(`${dove}: i riquadri devono essere uno solo`);
    const consigli = await page.locator('.pl-apertura__consiglio').count();
    if ((consigli > 0) !== (caso.tentativi > 0)) errori.push(`${dove}: consigli mostrati ${consigli}`);
    const n = await posti(page);
    if (caso.animazioni ? n < 5 : n !== 1) errori.push(`${dove}: il carro dell'esempio passa da ${n} caselle`);
    await page.screenshot({ path: `${OUT}/n5-${caso.tentativi}.png` });
    await contesto.close();
  }
  // I massi si dicono a ogni livello che ne ha, e solo li'.
  const conMassi = QUADRI.find((q) => q.griglia?.includes('M')).numero;
  for (const [n, attesi] of [[conMassi, 1], [primo, 0]]) {
    const { contesto, page } = await apri(n);
    const massi = await page.locator('.pl-apertura__massi').count();
    if (massi !== attesi) errori.push(`N5 livello ${n}: la regola dei massi compare ${massi} volte invece di ${attesi}`);
    await contesto.close();
  }
}

// ---------- N6. A 360x640 si legge tutto senza scorrere (PO-065) ----------
console.log('N6. La presentazione sta tutta sopra GIOCA...');
{
  // Per ogni combinazione di cose da sapere, il livello con la frase dell'obiettivo piu' lunga.
  const casi = new Map();
  for (const q of QUADRI.filter((x) => x.novita?.tipi.length)) {
    const chiave = [q.obiettivi.map((o) => o.tipo), q.novita.tipi, q.griglia?.includes('M')].join('|');
    casi.set(chiave, q.numero);
  }
  const numeri = [3, 61, 125, 172, 193, 241, ...[...casi.values()].filter((_, i) => i % 6 === 0)];
  await Promise.all(['3d', 'leggera'].map(async (grafica) => {
    for (const n of new Set(numeri)) {
      const { contesto, page } = await apri(n, { grafica, lingua: n % 2 ? 'it' : 'en' });
      const sotto = await page.locator('.pl-apertura .pl-scroll').evaluate((s) => s.scrollHeight - s.clientHeight);
      if (sotto > 1) errori.push(`N6: livello ${n}, ${grafica}: ${sotto} px della presentazione sotto GIOCA`);
      await contesto.close();
    }
    // Su uno schermo alto gli esempi crescono, e la presentazione ci sta lo stesso (PO-067).
    for (const [n, w, h] of [[61, 360, 740], [125, 360, 740], [193, 360, 740], [241, 360, 740], [61, 360, 800], [193, 360, 800], [241, 360, 800], [193, 412, 915], [241, 412, 915]]) {
      const { contesto, page } = await apri(n, { grafica, w, h });
      const m = await page.locator('.pl-apertura .pl-scroll').evaluate((s) => ({
        sotto: s.scrollHeight - s.clientHeight, esempi: [...s.querySelectorAll('.pl-esempio')].map((e) => Math.round(e.getBoundingClientRect().width)),
      }));
      console.log(`   ${grafica} livello ${n} a ${w}x${h}: esempi ${m.esempi.join(', ')} px`);
      if (m.sotto > 1) errori.push(`N6: livello ${n} a ${w}x${h}, ${grafica}: ${m.sotto} px sotto GIOCA`);
      if (h >= 800 && m.esempi.some((x) => x < 130)) errori.push(`N6: livello ${n} a ${w}x${h}, ${grafica}: un esempio e' largo ${Math.min(...m.esempi)} px`);
      if (n === 241) await page.screenshot({ path: `${OUT}/n6-${grafica}-${w}.png` });
      await contesto.close();
    }
    // Riaprendo un livello perso il consiglio non deve spingere giu' le regole (PO-068).
    for (const n of [3, 61, 200]) {
      const { contesto, page } = await apri(n, { grafica, tentativi: 1 });
      const sotto = await page.locator('.pl-apertura .pl-scroll').evaluate((s) => s.scrollHeight - s.clientHeight);
      if (sotto > 1) errori.push(`N6: livello ${n} gia' perso, ${grafica}: ${sotto} px della presentazione sotto GIOCA`);
      await contesto.close();
    }
    // Caratteri al 200%, come in tre.mjs: l'esempio cresce e niente esce di lato (PO-068).
    const { contesto, page } = await apri(61, { grafica });
    const largo = () => page.locator('.pl-esempio').first().evaluate((e) => e.getBoundingClientRect().width);
    const prima = await largo();
    await page.evaluate(() => {
      const giro = (regole) => [...regole].forEach((x) => {
        if (x.style?.fontSize) x.style.fontSize = x.style.fontSize.replace(/(\d*\.?\d+)px/g, (_, v) => `${v * 2}px`);
        if (x.cssRules) giro(x.cssRules);
      });
      [...document.styleSheets].forEach((s) => giro(s.cssRules));
    });
    const dopo = await largo();
    const fuori = await page.locator('.pl-apertura .pl-scroll').evaluate((s) => s.scrollWidth - s.clientWidth);
    console.log(`   ${grafica}, caratteri al 200%: l'esempio passa da ${Math.round(prima)} a ${Math.round(dopo)} px`);
    if (dopo < prima * 1.5) errori.push(`N6: ${grafica}, caratteri al 200%: l'esempio passa solo da ${Math.round(prima)} a ${Math.round(dopo)} px`);
    if (fuori > 1) errori.push(`N6: ${grafica}, caratteri al 200%: la presentazione esce di ${fuori} px`);
    await page.screenshot({ path: `${OUT}/n6-200-${grafica}.png` });
    await contesto.close();
  }));
}

// ---------- N8. Il piccone sull'acqua, e il consiglio dopo una sconfitta (PO-067) ----------
console.log('N8. Il piccone dice dell\'acqua; chi perde legge un consiglio...');
await Promise.all(['3d', 'leggera'].map(async (grafica) => {
  const fiume = QUADRI.find((q) => q.novita?.tipi.join() === 'fiume');
  // L'acqua all'inizio non c'e': si riprende una partita dove e' gia' salita di due righe.
  const base = iniziaQuadro(fiume, { now: Date.now() });
  const conBlocchi = Uint8Array.from(base.grid); conBlocchi[idx(8, 0)] = 3; conBlocchi[idx(4, 0)] = 3;
  const allagata = { ...base, grid: conAcqua(conBlocchi, 2).grid, novita: { ...base.novita, livello: 2 }, stats: { ...base.stats, moves: 1 } };
  const g = await apri(fiume.numero, { grafica, partita: voceDelLivello(fiume, allagata) });
  await g.page.evaluate(() => window.localStorage.setItem('plinto:attrezzi', JSON.stringify({ versione: 1, disponibili: 2, riscossi: 60 })));
  await g.page.reload({ waitUntil: 'networkidle' });
  if (await g.page.locator('.pl-home__azioni').count()) await g.page.locator('.pl-home__azioni .pl-btn--primario').click();
  await g.page.waitForSelector('.pl-cella', { timeout: 8000 });
  if (!(await g.page.locator('.pl-cella').count())) errori.push('N8: il livello del fiume non si apre');
  await g.page.locator('.pl-attrezzi__pastiglia').click();
  await g.page.getByRole('button', { name: /piccone/i }).click();
  const riga = await g.page.locator('.pl-attrezzi__invito').innerText();
  if (!riga.includes(t('attrezzi.picconeScegliAcqua'))) errori.push(`N8 ${grafica}: col piccone nel fiume si legge «${riga}»`);
  // Un blocco nelle righe dell'acqua non si scava e non costa; uno sopra si' (PO-068).
  const gettoni = () => g.page.evaluate(() => JSON.parse(window.localStorage.getItem('plinto:attrezzi')).disponibili);
  const tocca = async (r) => { await g.page.locator('.pl-plancia .pl-cella').nth(idx(r, 0)).click({ force: true }); await g.page.waitForTimeout(200); };
  await tocca(8);
  const label = await g.page.locator('.pl-plancia .pl-cella').nth(idx(8, 0)).getAttribute('aria-label');
  if (await gettoni() !== 2 || !label.includes(t('a11y.cellaOccupata'))) errori.push(`N8 ${grafica}: il piccone sott'acqua spende un gettone (${label})`);
  await tocca(4);
  if (await gettoni() !== 1) errori.push(`N8 ${grafica}: il piccone sopra l'acqua non scava`);
  await g.contesto.close();

  // Il livello 3 con una mossa sola rimasta e nessuna riga da chiudere: si perde.
  const q = quadroNumero(3);
  const quasi = iniziaQuadro(q, { now: Date.now() });
  const voce = voceDelLivello(q, { ...quasi, stats: { ...quasi.stats, moves: q.maxMosse - 1 } });
  const p = await apri(3, { grafica, partita: voce });
  if (await p.page.locator('.pl-apertura__azioni').count()) errori.push('N8: la partita quasi persa non si riprende');
  await gioca(p.page, { handIndex: 0, row: 0, col: 3 });
  await p.page.waitForSelector('.pl-fine', { timeout: 8000 });
  await p.page.screenshot({ path: `${OUT}/n8-${grafica}.png` });
  const testo = await p.page.locator('.pl-fine').innerText();
  if (!testo.includes(t('quadri.consigli.carri'))) errori.push(`N8 ${grafica}: chi perde non legge il consiglio`);
  await p.contesto.close();

  // Dall'ottava sconfitta si apre il livello dopo, e si deve LEGGERE; chi ripete un livello gia'
  // vinto e lo perde non deve sentirsi dire che resta da superare (PO-068).
  for (const [n, vinto] of [[3, false], [58, false], [241, false], [3, true]]) {
    const ql = quadroNumero(n); const inizio = iniziaQuadro(ql, { now: Date.now() });
    const x = await apri(n, { grafica, tentativi: 9,
      partita: voceDelLivello(ql, { ...inizio, stats: { ...inizio.stats, moves: ql.maxMosse - 1 } }) });
    // Dalla home non si arriva a un livello gia' vinto con un tocco: lo si segna vinto adesso.
    if (vinto) await x.page.evaluate((k) => {
      const p = JSON.parse(window.localStorage.getItem('plinto:quadri'));
      p.livelli[k] = { mosse: 5, punteggio: 100, tentativi: 9 };
      window.localStorage.setItem('plinto:quadri', JSON.stringify(p));
    }, n);
    const mossa = allPlacements(inizio.grid, inizio.hand[0].shape)[0];
    await gioca(x.page, { handIndex: 0, row: mossa[0], col: mossa[1] });
    await x.page.waitForSelector('.pl-fine', { timeout: 8000 });
    await x.page.waitForTimeout(300);
    const m = await x.page.locator('.pl-fine .pl-scroll').evaluate((s) => {
      const u = s.querySelector('.pl-fine__uscita');
      return { c: Boolean(s.querySelector('.pl-fine__consiglio')), u: u && Math.round(u.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom) };
    });
    if (vinto && (m.u !== null || !m.c)) errori.push(`N8 ${grafica}: perso un livello gia' vinto, si legge che resta da superare`);
    if (!vinto && (m.u === null || m.u > 0)) errori.push(`N8 ${grafica}: livello ${n}, «il livello successivo si e' aperto» finisce ${m.u} px sotto RIPROVA`);
    await x.page.screenshot({ path: `${OUT}/n8-uscita-${n}${vinto ? '-vinto' : ''}-${grafica}.png` });
    await x.contesto.close();
  }
}));

// ---------- N9. La guida al primo avvio (PO-068) ----------
console.log('N9. La guida si legge senza scorrere...');
await Promise.all(['3d', 'leggera'].flatMap((grafica) => ['it', 'en'].map(async (lingua) => {
  const contesto = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: lingua === 'it' ? 'it-IT' : 'en-GB' });
  const page = await contesto.newPage();
  await paginaVuota(page);
  await page.evaluate(({ g, l }) => {
    window.localStorage.clear();
    window.localStorage.setItem('plinto:settings', JSON.stringify({ versione: 2, introVista: false, lingua: l, animazioni: false, grafica: g }));
  }, { g: grafica, l: lingua });
  await page.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pl-guida .pl-scroll', { timeout: 8000 });
  await page.waitForTimeout(150);
  const sotto = await page.locator('.pl-guida .pl-scroll').evaluate((s) => s.scrollHeight - s.clientHeight);
  if (sotto > 1) errori.push(`N9 ${grafica} ${lingua}: ${sotto} px nascosti`);
  await page.screenshot({ path: `${OUT}/n9-${grafica}-${lingua}.png` });
  await contesto.close();
})));

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi:\n- ${errori.join('\n- ')}`);
  process.exit(1);
}
console.log('\nOK: le novita\' delle opere si vedono, si spiegano e si annullano.');
process.exit(0);
