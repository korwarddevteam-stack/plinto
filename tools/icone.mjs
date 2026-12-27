/**
 * Genera le icone PNG dall'unica fonte, public/icon.svg.
 *
 * Gli store e i sistemi operativi vogliono PNG a dimensioni fisse, ma tenere sei file
 * PNG disegnati a mano significa che prima o poi cinque saranno aggiornati e uno no.
 * Qui l'SVG resta l'originale e i PNG sono un prodotto rigenerabile con un comando.
 *
 * L'icona "maskable" ha un margine interno perche' i sistemi ritagliano l'icona in forme
 * diverse a seconda del produttore: senza margine, gli angoli del marchio spariscono.
 *
 * ATTENZIONE: "maskable" del web e "adaptive icon" di Android NON sono la stessa cosa,
 * e per una versione hanno condiviso lo stesso file. La specifica web garantisce visibile
 * l'80% della tela; Android ne mostra 72 su 108, cioe' il 66%, e la zona davvero sicura e'
 * un cerchio di 66 su 108. Il marchio disegnato per l'80% sta in mezzo alle due misure:
 * sul sito si vedeva intero, sul telefono arrivava tagliato. Da qui il file separato, con
 * il margine calcolato su Android e lo sfondo trasparente, perche' il colore lo mette il
 * livello di sotto dell'icona adattiva.
 *
 * Uso: npm run icone
 */

import { chromium } from 'playwright';
import { readFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { existsSync, writeFileSync } from 'node:fs';
import { MISURE, REGISTRO } from './misure-icone.js';

/**
 * Percorso del browser.
 *
 * In questo ambiente di sviluppo Chromium e' preinstallato in una posizione fissa;
 * in integrazione continua e sulle macchine altrui lo installa Playwright, e quel
 * percorso non esiste. Se il percorso noto non c'e', si lascia decidere a Playwright
 * passando `undefined`: cosi' gli stessi script girano ovunque senza modifiche.
 */
const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM
  ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
// Prima il collegamento stabile delle macchine di sviluppo (collaudo 1.21.25, O6: il
// percorso con il numero di versione cambia a ogni Playwright), poi quello vecchio; se
// nessuno c'e' (CI), decide Playwright.
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));


const USCITA = new URL('../public/icone/', import.meta.url).pathname;
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url).pathname, 'utf8');

/**
 * Lo stesso marchio senza il cielo di fondo, ritagliato sulla cornice della griglia.
 *
 * In un'icona adattiva il fondo e' un livello a parte: se lo si disegna anche nel primo
 * piano, il marchio deve rimpicciolirsi per far posto a un colore che c'e' gia'.
 *
 * Le due sostituzioni sono verificate: se un giorno `icon.svg` cambia forma, questo
 * strumento si ferma invece di produrre in silenzio un'icona senza marchio.
 */
const FONDO = /<g id="fondo">[\s\S]*?<\/g>/;
const VISTA = 'viewBox="0 0 512 512"';
/** Il cielo di public/icon.svg: riempie la tela fino ai bordi, senza angoli arrotondati. */
const CIELO = 'linear-gradient(#1f6bea, #8fd2ff)';
if (!FONDO.test(svg) || !svg.includes(VISTA)) {
  throw new Error('public/icon.svg e\' cambiato: il ritaglio per Android va rifatto');
}
const svgSoloMarchio = svg.replace(FONDO, '').replace(VISTA, 'viewBox="48 42 416 422"');

await mkdir(USCITA, { recursive: true });
const browser = await chromium.launch({ executablePath: ESEGUIBILE });

/**
 * Quanto lontano dal centro arriva il pixel dipinto piu' esterno, in frazione del lato.
 *
 * SI MISURA IL PNG, NON SI CALCOLA DALL'SVG. Fra le due cose c'e' il rendering vero, con
 * i suoi arrotondamenti e l'antialiasing, ed e' il PNG quello che finisce nel telefono.
 * La soglia sull'alfa esclude il velo dell'antialiasing, che altrimenti farebbe sembrare
 * il marchio piu' grande di quanto si veda.
 *
 * Sulle icone con il fondo dipinto si fotografa lo stesso marchio, allo stesso margine, senza
 * il fondo: con il cielo sfumato (27 dicembre 2026) non c'e' piu' un colore solo da ignorare.
 */
async function raggioDelMarchio(png, lato) {
  const page = await browser.newPage({ viewport: { width: 8, height: 8 } });
  const dati = `data:image/png;base64,${png.toString('base64')}`;
  const raggio = await page.evaluate(async ([src, L]) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = L; c.height = L;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, L, L);
    const p = ctx.getImageData(0, 0, L, L).data;
    const centro = L / 2;
    let massimo = 0;
    for (let y = 0; y < L; y += 1) {
      for (let x = 0; x < L; x += 1) {
        const i = (y * L + x) * 4;
        if (p[i + 3] < 24) continue;
        const d = Math.hypot(x - centro + 0.5, y - centro + 0.5);
        if (d > massimo) massimo = d;
      }
    }
    return massimo / L;
  }, [dati, lato]);
  await page.close();
  return raggio;
}

/** Disegna una misura; `nudo` toglie il fondo, per misurare solo il marchio. */
async function disegna({ lato, margine, trasparente = false, soloMarchio = false }, nudo = trasparente) {
  const page = await browser.newPage({ viewport: { width: lato, height: lato } });
  const inserto = Math.round(lato * margine);
  await page.setContent(`
    <style>
      html, body { margin: 0; padding: 0; background: transparent; }
      .cornice { width: ${lato}px; height: ${lato}px; display: grid; place-items: center; background: ${nudo ? 'transparent' : CIELO}; }
      .cornice svg { width: ${lato - inserto * 2}px; height: ${lato - inserto * 2}px; }
    </style>
    <div class="cornice">${trasparente || soloMarchio ? svgSoloMarchio : svg}</div>
  `);
  const png = await page.screenshot({ omitBackground: true });
  await page.close();
  return png;
}

for (const misura of MISURE) writeFileSync(`${USCITA}${misura.nome}`, await disegna(misura));

// --- la verifica, sui file appena scritti ------------------------------------------
// Non e' una formalita': l'icona che si e' dovuta correggere aveva un commento che
// dichiarava proprio questa proprieta'. Un numero misurato vale piu' di una frase.
const misurate = [];
const fuori = [];
for (const misura of MISURE) {
  const { nome, lato, margine, zonaSicura } = misura;
  if (!zonaSicura) continue;
  const raggio = await raggioDelMarchio(await disegna(misura, true), lato);
  misurate.push({ nome, lato, margine, zonaSicura, raggio: Number(raggio.toFixed(5)) });
  if (raggio > zonaSicura) {
    fuori.push(`${nome}: il marchio arriva a ${Math.round(raggio * lato)}px dal centro, `
      + `la zona sicura ne ammette ${Math.round(zonaSicura * lato)}px `
      + `(sporge di ${Math.round((raggio - zonaSicura) * lato)}px). Aumenta il margine in tools/misure-icone.js.`);
  }
}
writeFileSync(REGISTRO, `${JSON.stringify({ misurate }, null, 2)}\n`);

await browser.close();

if (fuori.length) {
  console.error('\nIl marchio esce dalla zona sicura e il launcher lo taglierebbe:');
  fuori.forEach((r) => console.error(`  - ${r}`));
  process.exit(1);
}

// Il progetto Android non tiene una copia da aggiornare a mano: la riceve da qui. Due
// file uguali in due cartelle diverse restano uguali finche' qualcuno se ne ricorda.
const ANDROID = new URL('../android/app/src/main/res/mipmap-xxxhdpi/', import.meta.url).pathname;
const SPLASH = new URL('../android/app/src/main/res/drawable-xxxhdpi/', import.meta.url).pathname;
copyFileSync(`${USCITA}icona-android-primopiano-432.png`, `${ANDROID}ic_launcher_foreground.png`);
copyFileSync(`${USCITA}icona-android-classica-432.png`, `${ANDROID}ic_launcher.png`);
mkdirSync(SPLASH, { recursive: true });
copyFileSync(`${USCITA}icona-splash-768.png`, `${SPLASH}splash.png`);

console.log(`\nIcone generate in public/icone/ da public/icon.svg:`);
MISURE.forEach(({ nome, lato, uso }) => console.log(`  ${nome.padEnd(34)} ${lato}px  ${uso}`));
console.log('\nCopiate nel progetto Android: ic_launcher_foreground.png, ic_launcher.png, drawable-xxxhdpi/splash.png');
console.log('\nMarchio dentro la zona sicura:');
misurate.forEach(({ nome, lato, raggio, zonaSicura }) => console.log(
  `  ${nome.padEnd(34)} raggio ${String(Math.round(raggio * lato)).padStart(4)}px `
  + `su ${Math.round(zonaSicura * lato)}px ammessi`));
