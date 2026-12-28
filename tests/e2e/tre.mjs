/**
 * Il gioco in 3D (PO-054): src/ui/tre/, src/ui/Tre.jsx, src/styles/tre.css.
 *
 * PERCHE' ESISTE. In 3D quello che si vede e quello che si tocca sono due cose diverse: i
 * blocchi li disegna una tela, il dito lo sente la griglia HTML trasparente. Se si spostano di
 * mezza casella il gioco sembra giusto e risponde sbagliato. E i testi passano sopra una citta'.
 *
 * QUI SI CHIEDE IL 3D DI PROPOSITO (`grafica: '3d'`). In automatico un browser senza scheda
 * grafica prende la grafica leggera, quindi tutte le altre prove girano su quella.
 *
 * Le domande:
 *  1. ogni blocco si vede dove sta la sua casella, e il pezzo si posa dove il dito lo lascia;
 *  2. i testi restano leggibili (4.5:1, 3:1 se grandi), misurati sui pixel;
 *  3. la citta' si tocca, porta all'elenco dei livelli e al gioco;
 *  4. a partita ferma non si disegna niente; con le animazioni Plinto si muove un momento ogni
 *     tanto e per il resto del tempo si sta fermi: la batteria e' del giocatore;
 *     e la testata contiene l'obiettivo di ogni livello, in italiano e in inglese;
 *  5. senza scheda grafica, scegliendo Leggera, o perdendola a meta' partita, si continua a
 *     giocare sulla grafica leggera con la stessa partita.
 *
 * Fatta fallire di proposito: TRE_DIMENSIONI spento (nessuna tela); il centro delle caselle
 * spostato di mezza casella in tavolo.js (domanda 1); senza i fondi dei testi di tre.css (2);
 * `return RIPOSO_MS` cambiato in `return true` e gli obiettivi doppi scritti grandi (4).
 *
 * Quello che NON puo' dire: quanto va fluido su un telefono vero. Qui disegna il processore.
 *
 * Uso: npm run e2e-tre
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

const browser = await chromium.launch({
  executablePath: ESEGUIBILE,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function apri(superati, viewport, grafica = '3d', animazioni = false) {
  const contesto = await browser.newContext({ viewport, locale: 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => errori.push(`ERRORE DI PAGINA: ${e.message}`));
  const livelli = {};
  for (let n = 1; n <= superati; n += 1) livelli[n] = { mosse: 9, punteggio: 400, tentativi: 1 };
  await page.addInitScript(({ quadri, grafica, animazioni }) => {
    // Quanti fotogrammi si disegnano davvero: si contano le chiamate alla scheda grafica.
    window.disegni = 0;
    const vera = WebGL2RenderingContext.prototype.drawElementsInstanced;
    WebGL2RenderingContext.prototype.drawElementsInstanced = function conta(...a) { window.disegni += 1; return vera.apply(this, a); };
    if (sessionStorage.getItem('pronto')) return;
    sessionStorage.setItem('pronto', '1');
    localStorage.setItem('plinto:settings', JSON.stringify({
      introVista: true, lingua: 'it', audio: false, vibrazione: false, animazioni, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, torreVista: true, arenaVista: true, grafica,
    }));
    localStorage.setItem('plinto:quadri', JSON.stringify(quadri));
  }, { quadri: { versione: 1, livelli }, grafica, animazioni });
  await page.goto(INDIRIZZO, { waitUntil: 'networkidle' });
  await page.waitForSelector('.pl-home');
  const nonOra = page.getByRole('button', { name: /^Non ora$/ });
  if (await nonOra.count()) await nonOra.click();
  return { page, chiudi: () => contesto.close() };
}

// 60 s: senza scheda video e con piu' pagine 3D insieme, sul runner carico 20 non bastavano (corsa 52161734370;
// 2.4.0 e 2.4.1 misurate uguali, PO-099). Se la tela non arriva davvero resta rosso.
const attendiTela = (page, dove) => page.waitForSelector(`${dove}[data-pronta] canvas`, { timeout: 60000 }).then(() => true, () => false);
/** Si aspetta che la tela abbia disegnato e che la sua comparsa sia finita. */
const ferma = (page) => page.waitForTimeout(900);

async function entraNelLivello(page) {
  await page.locator('.pl-home__azioni .pl-btn--primario').click();
  await page.locator('.pl-apertura__azioni .pl-btn--primario').click();
  await page.waitForSelector('.pl-plancia');
}

/** Che colore si vede al centro di ogni casella, e che cosa ci dovrebbe essere. */
async function caselle(page) {
  const foto = (await page.screenshot()).toString('base64');
  return page.evaluate(async (dati) => {
    const img = new Image();
    img.src = `data:image/png;base64,${dati}`;
    await img.decode();
    const tela = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    const c = tela.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    return [...document.querySelectorAll('.pl-plancia .pl-cella')].map((n) => {
      const r = n.getBoundingClientRect();
      const b = n.querySelector('.pl-blocco');
      const attesa = b ? getComputedStyle(b).getPropertyValue('--blocco').trim() : '';
      // Cinque punti vicini agli angoli e al centro: un blocco spostato ne manca almeno uno.
      const punti = [[0.5, 0.5], [0.22, 0.3], [0.78, 0.3], [0.22, 0.72], [0.78, 0.72]].map(([x, y]) =>
        [...c.getImageData(r.left + r.width * x, r.top + r.height * y, 1, 1).data].slice(0, 3));
      return { piena: Boolean(b), bomba: Boolean(b?.firstElementChild), tipo: b?.className ?? '', attesa, punti };
    });
  }, foto);
}
function tinta([r, g, b]) {
  const M = Math.max(r, g, b); const m = Math.min(r, g, b); const d = M - m;
  if (!d) return { h: 0, s: 0, v: M };
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d / M, v: M };
}
const daEsa = (e) => [1, 3, 5].map((i) => parseInt(e.slice(i, i + 2), 16));

async function combacia(dove, page) {
  const viste = await caselle(page);
  let piene = 0;
  viste.forEach((c, i) => {
    if (c.piena && /pl-blocco--[1-6]/.test(c.tipo) && /^#/.test(c.attesa)) {
      piene += 1;
      const voluta = tinta(daEsa(c.attesa)).h;
      // Il casco bianco sul giallo scende a 0,18 di saturazione: resta giallo, e' il simbolo.
      const fuori = c.punti.filter((p) => { const t = tinta(p); const d = Math.abs(t.h - voluta); return Math.min(d, 360 - d) > 26 || t.v < 90 || t.s < 0.15; });
      // La bomba e' una palla scura sopra il blocco: copre fino a due punti.
      if (fuori.length > (c.bomba ? 2 : 0)) errori.push(`${dove}: casella ${i} (${c.attesa}), ${fuori.length} punti su 5 hanno un altro colore: ${JSON.stringify(fuori[0])}`);
    } else if (!c.piena && tinta(c.punti[0]).s > 0.45) {
      // Le caselle vuote sono celeste chiaro: un colore pieno li' in mezzo e' un blocco fuori posto.
      errori.push(`${dove}: casella ${i} e' vuota ma al centro si vede ${JSON.stringify(c.punti[0])}`);
    }
  });
  controlla(`${dove}: nessun blocco misurato, il controllo non sta guardando niente`, piene > 0);
  return piene;
}

async function leggibile(dove, page) {
  const esiti = await contrasti(page);
  controlla(`${dove}: nessun testo misurato`, esiti.length > 0);
  esiti.filter((e) => e.rapporto < e.soglia)
    .forEach((e) => errori.push(`${dove}: «${e.testo}» ${e.rapporto.toFixed(2)}:1, serve ${e.soglia}`));
  const p = esiti.reduce((a, b) => (b.rapporto / b.soglia < a.rapporto / a.soglia ? b : a), esiti[0]);
  console.log(`  ${dove.padEnd(30)} ${String(esiti.length).padStart(3)} testi, il peggiore ${p?.rapporto.toFixed(2)}:1 «${p?.testo}»`);
}

/** Le schermate di un'opera, su una misura di telefono. */
async function giro(opera, superati, viewport) {
  const dove = `${opera} ${viewport.width}x${viewport.height}`;
  const { page, chiudi } = await apri(superati, viewport);
  if (!(await attendiTela(page, '.pl-citta--home'))) { errori.push(`${dove}: la home non ha la citta' in 3D`); await chiudi(); return; }
  await ferma(page);
  const [alta, dentro] = await page.locator('.pl-home').evaluate((n) => [n.scrollHeight, n.clientHeight]);
  if (viewport.height > viewport.width) controlla(`${dove}: la home scorre di ${alta - dentro} px`, alta <= dentro);
  await leggibile(`${dove}, home`, page);

  await page.getByRole('button', { name: /^Mappa dei livelli/ }).click();
  controlla(`${dove}: la mappa non ha la citta'`, await attendiTela(page, '.pl-citta--mappa'));
  await ferma(page);
  await leggibile(`${dove}, mappa`, page);
  const pannello = await page.locator('.pl-mappa-tre__pannello').boundingBox();
  controlla(`${dove}: il pannello della mappa esce dallo schermo`, pannello.y + pannello.height <= viewport.height);
  await page.getByRole('button', { name: 'Tutti i livelli' }).click();
  controlla(`${dove}: «Tutti i livelli» non apre l'elenco`, await page.locator('.pl-tappa--qui').count() === 1);
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();
  controlla(`${dove}: dall'elenco non si torna alla citta'`, await page.locator('.pl-citta--mappa').count() === 1);
  await page.getByRole('button', { name: new RegExp(`^Livello ${superati + 1}$`) }).click();
  await page.locator('.pl-apertura__azioni .pl-btn--primario').click();
  controlla(`${dove}: la griglia non e' in 3D`, await attendiTela(page, '.pl-tavolo-tre'));
  await ferma(page);
  await leggibile(`${dove}, gioco`, page);

  // Una mossa vera, trascinando il primo pezzo che entra.
  for (let i = 0; i < 3; i += 1) {
    const prima = await page.locator('.pl-plancia .pl-blocco').count();
    const mossa = await page.evaluate((quale) => {
      const piene = [...document.querySelectorAll('.pl-plancia .pl-cella')].map((n) => Boolean(n.querySelector('.pl-blocco')));
      const pezzo = document.querySelectorAll('.pl-tray__posto')[quale].querySelector('.pl-pezzo');
      if (!pezzo) return null;
      const w = getComputedStyle(pezzo).gridTemplateColumns.split(' ').length;
      const forma = [...pezzo.children].map((e, j) => (e.firstElementChild ? [Math.floor(j / w), j % w] : null)).filter(Boolean);
      const h = Math.max(...forma.map(([r]) => r)) + 1;
      for (let r = 9 - h; r >= 0; r -= 1) for (let c = 0; c + w <= 9; c += 1) {
        if (forma.every(([a, b]) => !piene[(r + a) * 9 + c + b])) return { r, c, w, h, celle: forma.map(([a, b]) => (r + a) * 9 + c + b) };
      }
      return null;
    }, i);
    if (!mossa) continue;
    const da = await page.locator('.pl-tray__posto').nth(i).locator('.pl-pezzo').boundingBox();
    const [a, z] = await Promise.all([0, 80].map((n) => page.locator('.pl-plancia .pl-cella').nth(n).boundingBox()));
    const passo = (z.x - a.x) / 8;
    await page.mouse.move(da.x + da.width / 2, da.y + da.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + passo * (mossa.c + (mossa.w - 1) / 2), a.y + a.height / 2 + passo * (mossa.r + (mossa.h - 1) / 2), { steps: 6 });
    await page.waitForTimeout(250);
    await page.mouse.up();
    await page.waitForTimeout(500);
    const dopo = await page.locator('.pl-plancia .pl-blocco').count();
    controlla(`${dove}: il pezzo ${i + 1} lasciato alla riga ${mossa.r + 1} non si e' posato`, dopo !== prima || !(await page.locator('.pl-tray__posto').nth(i).locator('.pl-pezzo').count()));
  }
  await page.waitForTimeout(1200);
  await combacia(`${dove}, dopo tre mosse`, page);
  await page.evaluate(() => { window.disegni = 0; });
  await page.waitForTimeout(1000);
  const disegni = await page.evaluate(() => window.disegni);
  controlla(`${dove}: a partita ferma si disegna ancora (${disegni} chiamate in un secondo)`, disegni === 0);
  await chiudi();
}

/** La batteria con le animazioni accese, e la testata con tutti gli obiettivi del gioco. */
async function riposo() {
  const { page, chiudi } = await apri(57, { width: 360, height: 640 }, '3d', true);
  await attendiTela(page, '.pl-citta--home');
  await entraNelLivello(page);
  await attendiTela(page, '.pl-tavolo-tre');
  await page.waitForTimeout(4500);
  const fermi = await page.evaluate(async () => {
    let n = 0;
    for (let i = 0; i < 36; i += 1) {
      const prima = window.disegni;
      await new Promise((r) => setTimeout(r, 250));
      if (window.disegni === prima) n += 1;
    }
    return n;
  });
  console.log(`  a partita ferma, con le animazioni: fermi per ${fermi} quarti di secondo su 36`);
  controlla(`a partita ferma si disegna quasi sempre: fermi ${fermi} quarti di secondo su 36`, fermi >= 18);
  controlla(`Plinto non si muove mai (fermi ${fermi} su 36)`, fermi < 36);
  const fuori = await page.evaluate(async () => {
    const [{ QUADRI }, { descriviObiettivi }, { traduttore }] = await Promise.all([
      import('/src/config/quadri.js'), import('/src/ui/schermate/Quadri.jsx'), import('/src/i18n/index.js')]);
    const { quoteStrette } = await import('/src/ui/Testata.jsx');
    const carta = document.querySelector('.pl-testata__carta > div');
    const [quote, frase] = carta.children;
    const male = [];
    for (const lingua of ['it', 'en']) {
      const t = traduttore(lingua);
      for (const q of QUADRI) {
        quote.innerHTML = q.obiettivi.map((o) => `<span>${o.quanti}/${o.quanti}</span>`).join('');
        quote.classList.toggle('pl-testata__quote--strette', quoteStrette(q.obiettivi));
        frase.textContent = descriviObiettivi(q, t);
        if (quote.scrollWidth > carta.clientWidth || quote.offsetWidth > carta.clientWidth || carta.scrollHeight > carta.clientHeight || frase.scrollHeight > frase.clientHeight + 1) male.push(`${lingua} ${q.numero}: ${quote.textContent} ${frase.textContent}`);
      }
    }
    return male;
  });
  controlla(`testata: ${fuori.length} obiettivi non ci stanno: ${fuori.slice(0, 4).join(' | ')}`, fuori.length === 0);
  await chiudi();
}

/** Le strade che portano alla grafica leggera. */
async function leggera() {
  const auto = await apri(12, { width: 390, height: 844 }, 'auto');
  controlla('automatica senza scheda grafica: c\'e\' lo stesso il 3D', await auto.page.locator('.pl-tre').count() === 0);
  controlla('automatica senza scheda grafica: manca la scena leggera', await auto.page.locator('.pl-home__scena').count() === 1);
  await auto.chiudi();

  // Il livello 41: comincia con dei blocchi gia' posati, e qui serve vederli restare.
  const { page, chiudi } = await apri(40, { width: 390, height: 844 });
  await attendiTela(page, '.pl-citta--home');
  await entraNelLivello(page);
  await attendiTela(page, '.pl-tavolo-tre');
  await ferma(page);
  const stato = () => page.evaluate(() => [...document.querySelectorAll('.pl-plancia .pl-cella')].map((n) => n.querySelector('.pl-blocco')?.className ?? '').join('|'));
  const prima = await stato();
  await page.evaluate(() => document.querySelector('.pl-tela').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await page.waitForTimeout(600);
  controlla('scheda grafica persa: il 3D non si e\' tolto', await page.locator('.pl-tre').count() === 0);
  controlla('scheda grafica persa: la partita e\' cambiata', await stato() === prima);
  controlla('scheda grafica persa: i blocchi non si vedono',
    await page.locator('.pl-plancia .pl-blocco').first().evaluate((n) => getComputedStyle(n).visibility) === 'visible');
  await chiudi();

  const scelta = await apri(57, { width: 390, height: 844 });
  await attendiTela(scelta.page, '.pl-citta--home');
  await scelta.page.getByRole('button', { name: /^Impostazioni$/ }).click();
  await scelta.page.getByRole('button', { name: 'Leggera', exact: true }).click();
  controlla('scelta Leggera: il 3D resta acceso', await scelta.page.locator('.pl-tre').count() === 0);
  await scelta.page.reload({ waitUntil: 'networkidle' });
  controlla('scelta Leggera: ricaricando non si ricorda', await scelta.page.locator('.pl-tre').count() === 0
    && await scelta.page.locator('.pl-home__scena').count() === 1);
  await scelta.chiudi();
}

/**
 * Telefoni bassi e caratteri grandi (PO-062). A 320x700 le caselle in 3D erano da 25,8 px contro le
 * 31,6 della grafica leggera; coi caratteri al 200% l'obiettivo spariva dalla testata.
 */
async function bassi() {
  const { page, chiudi } = await apri(57, { width: 320, height: 700 });
  await entraNelLivello(page);
  const lato = (await page.locator('.pl-plancia .pl-cella').first().boundingBox()).width;
  controlla(`320x700: caselle da ${lato.toFixed(1)} px, ne servono almeno 30`, lato >= 30);
  await chiudi();
  for (const superati of [57, 240]) {
    const g = await apri(superati, { width: 360, height: 800 });
    await entraNelLivello(g.page);
    // Come in schermi.mjs: ogni `font-size` dei fogli di stile per due.
    await g.page.evaluate(() => {
      const giro = (regole) => [...regole].forEach((r) => {
        if (r.style?.fontSize) r.style.fontSize = r.style.fontSize.replace(/(\d*\.?\d+)px/g, (_, n) => `${n * 2}px`);
        if (r.cssRules) giro(r.cssRules);
      });
      [...document.styleSheets].forEach((s) => giro(s.cssRules));
    });
    await g.page.waitForTimeout(300);
    const fuori = await g.page.evaluate(() => [...document.querySelectorAll('.pl-testata__frase, .pl-testata__quote, .pl-testata__mosse, .pl-testata h2')].filter((n) => {
      const r = n.getBoundingClientRect(); const c = n.closest('.pl-testata__carta').getBoundingClientRect();
      return r.height < 8 || r.top < c.top - 1 || r.bottom > c.bottom + 1 || r.left < c.left - 1 || r.right > c.right + 1 || n.scrollHeight > n.clientHeight + 4;
    }).map((n) => n.textContent));
    controlla(`livello ${superati + 1}, caratteri al 200%: nella testata non si legge ${fuori.join(' | ')}`, fuori.length === 0);
    await g.chiudi();
  }
}

/**
 * La frase di TUTTI i livelli con due obiettivi sta nella testata: la si scrive al posto di quella del
 * livello aperto, cosi' trecento livelli si misurano in un secondo e un livello rigenerato non sfugge.
 */
async function frasi() {
  for (const viewport of [{ width: 320, height: 700 }, { width: 360, height: 640 }, { width: 390, height: 844 }]) {
    const { page, chiudi } = await apri(240, viewport);
    await entraNelLivello(page);
    const { quante, fuori } = await page.evaluate(async () => {
      const [{ QUADRI }, { descriviObiettivi }, { traduttore }] = await Promise.all([
        import('/src/config/quadri.js'), import('/src/ui/schermate/Quadri.jsx'), import('/src/i18n/index.js')]);
      const nodo = document.querySelector('.pl-testata__frase');
      const carta = nodo.closest('.pl-testata__carta');
      const viste = new Set(); const male = [];
      for (const lingua of ['it', 'en']) {
        const t = traduttore(lingua);
        for (const q of QUADRI.filter((x) => x.obiettivi.length > 1)) {
          const testo = descriviObiettivi(q, t);
          if (viste.has(testo)) continue;
          viste.add(testo);
          nodo.textContent = testo;
          const r = nodo.getBoundingClientRect(); const c = carta.getBoundingClientRect();
          if (nodo.scrollHeight > nodo.clientHeight + 1 || nodo.scrollWidth > nodo.clientWidth + 1 || r.bottom > c.bottom + 1) male.push(`${q.numero} ${testo}`);
        }
      }
      return { quante: viste.size, fuori: male };
    });
    controlla(`${viewport.width}x${viewport.height}: frasi con due obiettivi misurate ${quante}`, quante > 20);
    controlla(`${viewport.width}x${viewport.height}: ${fuori.length} frasi non stanno nella testata: ${fuori.slice(0, 3).join(' | ')}`, fuori.length === 0);
    await chiudi();
  }
}

/** Vincendo un livello la citta' si vede dietro al risultato, e il risultato si legge. */
async function vittoria(superati) {
  const { page, chiudi } = await apri(superati, { width: 390, height: 844 }, '3d', true);
  await attendiTela(page, '.pl-citta--home');
  const alto = page.locator('.pl-citta--home');
  controlla('la citta\' della home si prende i tocchi', await alto.evaluate((n) => getComputedStyle(n).pointerEvents) === 'none');
  await page.getByRole('button', { name: /^Mappa dei livelli/ }).click();
  await attendiTela(page, '.pl-citta--mappa');
  await page.mouse.move(195, 320);
  await page.mouse.down();
  await page.mouse.move(60, 300, { steps: 6 });
  await page.mouse.up();
  controlla('trascinare la citta\' ha cambiato opera', await page.getByRole('tab', { name: /Ponte/ }).getAttribute('aria-selected') === 'true');
  await page.getByRole('tab', { name: /Arena/ }).click();
  controlla('scheda Arena: la citta\' non la guarda', await page.locator('.pl-citta--mappa').getAttribute('data-opera') === 'arena');
  await page.waitForTimeout(1500);
  await leggibile('mappa, opera chiusa', page);
  await chiudi();
}

await Promise.all([
  bassi().then(frasi),
  giro('ponte', 57, { width: 390, height: 844 }).then(() => giro('torre', 140, { width: 844, height: 390 })),
  giro('torre', 157, { width: 390, height: 700 }).then(leggera),
  giro('arena', 257, { width: 360, height: 640 }).then(() => vittoria(12)),
  // Il 357, senza mosaico: le sue tessere si vedono apposta nelle caselle vuote.
  giro('piazza', 356, { width: 390, height: 844 }),
  riposo(),
]);

await browser.close();
if (errori.length) {
  console.error(`\n${errori.length} problemi col gioco in 3D:`);
  errori.slice(0, 60).forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log('\nGioco in 3D: i blocchi stanno sotto il dito, i testi si leggono, e senza 3D si gioca lo stesso.');
process.exit(0);
