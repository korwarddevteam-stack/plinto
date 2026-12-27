import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// Fonte unica della versione: il campo "version" di package.json.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

/**
 * Scrive nel service worker l'elenco delle risorse da precaricare.
 *
 * I nomi dei file prodotti contengono un'impronta del contenuto e cambiano a ogni
 * build: non si possono scrivere a mano in public/sw.js. Senza questo passaggio il
 * gioco resta installabile ma NON si apre senza rete, perche' alla prima visita il
 * service worker non controlla ancora la pagina e quei file non passano da lui.
 *
 * Sostituisce un segnaposto invece di generare l'intero file: il service worker resta
 * leggibile e modificabile a mano, che e' il motivo per cui non si usa una libreria.
 */
function precaricaNelServiceWorker() {
  return {
    name: 'plinto-precarica-sw',
    apply: 'build',
    async closeBundle() {
      const { readFile, writeFile, readdir } = await import('node:fs/promises');
      const sw = new URL('./dist/sw.js', import.meta.url);
      const risorse = (await readdir(new URL('./dist/assets', import.meta.url)))
        .filter((n) => /\.(js|css)$/.test(n))
        .map((n) => `'./assets/${n}'`);
      const testo = await readFile(sw, 'utf8');
      if (!testo.includes('/* PRECARICA */')) {
        throw new Error('sw.js non contiene il segnaposto /* PRECARICA */: il gioco non funzionerebbe senza rete');
      }
      await writeFile(sw, testo.replace('/* PRECARICA */', risorse.join(', ')));
    },
  };
}

/**
 * La politica di sicurezza dei contenuti, scritta nella pagina costruita.
 *
 * PERCHE' NELLA PAGINA E NON NELLE INTESTAZIONI. Le intestazioni le mette il server, e
 * GitHub Pages non permette di metterne di proprie. Per anni il progetto ha avuto una
 * CSP severa dentro netlify.toml, cioe' dentro un file che nessuno leggeva: sembrava
 * protetto e non lo era. Un <meta> lo applica il browser, quindi funziona su qualunque
 * hosting statico e anche dentro la TWA, che carica lo stesso sito.
 *
 * COSA IL <meta> NON PUO' FARE, e va detto invece di fingere: `frame-ancestors`,
 * `report-uri` e `sandbox` vengono IGNORATI quando arrivano da un meta. Difendersi
 * dall'essere incorniciati in una pagina altrui richiede una vera intestazione, che qui
 * non si puo' avere. Il resto della politica invece vale per intero.
 *
 * SOLO NELLA BUILD (`apply: 'build'`). In sviluppo Vite inietta codice suo nella pagina
 * per l'aggiornamento a caldo, e una politica severa lo bloccherebbe: il gioco non si
 * aprirebbe piu' con `npm run dev`. Le prove che contano girano sulla pagina costruita.
 *
 * OGNI VOCE E' STATA MISURATA, non copiata da un esempio. Si parte da `default-src
 * 'none'` -- tutto vietato -- e si aggiunge solo cio' che l'applicazione ha davvero
 * chiesto mentre un controllo la attraversava intera raccogliendo le violazioni.
 *   script-src  'self'              il bundle. Nessun inline, nessun eval.
 *   style-src   'self' 'unsafe-inline'  il foglio di stile, il <style> nella pagina che
 *                                   dipinge il fondo prima di React, e gli stili scritti
 *                                   sull'attributo (le barre di avanzamento).
 *   img-src     'self' data:        icone e figure; `data:` per le immagini disegnate.
 *   connect-src 'self'              il service worker; il gioco non parla con nessuno.
 *   manifest-src / worker-src       il manifesto e il service worker.
 *   font-src    'self'              nessun font esterno, e non deve potercene essere.
 *   base-uri / form-action / object-src  chiusi: non servono a niente qui.
 * L'audio non compare perche' e' generato con gli oscillatori: non si carica niente.
 */
const POLITICA = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function politicaDiSicurezza() {
  return {
    name: 'plinto-politica-sicurezza',
    apply: 'build',
    transformIndexHtml(html) {
      if (html.includes('Content-Security-Policy')) return html;
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${POLITICA}" />`,
      );
    },
  };
}

/**
 * Le pagine dei duelli: `dist/duello.html` e `dist/duel.html` (PO-075).
 *
 * WhatsApp disegna l'anteprima leggendo i tag della pagina, e la parte dopo `#` al server non arriva:
 * senza una pagina apposta un duello sembrerebbe il solito link al gioco. E' la stessa pagina, quindi
 * chi la apre gioca subito; cambiano titolo, frase e figura. Cloudflare le serve senza `.html`.
 */
export const PAGINE_DUELLO = {
  duello: { lingua: 'it', locale: 'it_IT', titolo: 'Ti sfidano a PLINTO!', frase: '30 mosse, gli stessi pezzi. Riesci a fare più punti? Gratis, senza pubblicità e senza account.', figura: 'Due griglie di PLINTO, una contro l\'altra.' },
  duel: { lingua: 'en', locale: 'en_US', titolo: 'You are challenged on PLINTO!', frase: '30 moves, the same pieces. Can you score more? Free, no ads, no account.', figura: 'Two PLINTO grids, one against the other.' },
  // Le risposte (PO-082): il duello e' gia' giocato, dire «ti sfidano» sarebbe falso.
  'duello-finito': { lingua: 'it', locale: 'it_IT', titolo: 'Duello finito su PLINTO!', frase: 'Stessi pezzi, 30 mosse: guarda le due partite una accanto all\'altra.', figura: 'Due griglie di PLINTO, una contro l\'altra.' },
  'duel-finished': { lingua: 'en', locale: 'en_US', titolo: 'The PLINTO duel is over!', frase: 'Same pieces, 30 moves: watch the two games side by side.', figura: 'Two PLINTO grids, one against the other.' },
};

export function paginaDuello(html, nome) {
  const { lingua, locale, titolo, frase, figura } = PAGINE_DUELLO[nome];
  const nuovi = {
    'og:title': titolo, 'twitter:title': titolo, 'og:description': frase, 'twitter:description': frase,
    'og:image:alt': figura, 'og:locale': locale,
  };
  let pagina = html.replace('<html lang="it">', `<html lang="${lingua}">`)
    .replaceAll('anteprima-social.png', 'anteprima-duello.png')
    .replace(/(property="og:url" content="[^"]*)"/, `$1${nome}"`);
  for (const [chiave, valore] of Object.entries(nuovi)) {
    const dove = new RegExp(`((?:property|name)="${chiave}" content=")[^"]*"`);
    if (!dove.test(pagina)) throw new Error(`index.html non ha piu' il tag ${chiave}: l'anteprima dei duelli sarebbe vuota`);
    pagina = pagina.replace(dove, (_, inizio) => `${inizio}${valore}"`);
  }
  return pagina;
}

function pagineDeiDuelli() {
  return {
    name: 'plinto-pagine-duelli',
    apply: 'build',
    async closeBundle() {
      const { readFile, writeFile } = await import('node:fs/promises');
      const html = await readFile(new URL('./dist/index.html', import.meta.url), 'utf8');
      for (const nome of Object.keys(PAGINE_DUELLO)) await writeFile(new URL(`./dist/${nome}.html`, import.meta.url), paginaDuello(html, nome));
    },
  };
}

export default defineConfig({
  // Percorsi RELATIVI invece che assoluti: cosi' la stessa build funziona sia servita
  // dalla radice di un dominio, sia da una sottocartella come
  // https://utente.github.io/plinto/. Con i percorsi assoluti la pagina si aprirebbe
  // bianca su GitHub Pages, cercando /assets/... alla radice del dominio.
  base: './',
  // three si carica con import() solo col 3D acceso: senza questa riga il server di sviluppo lo
  // scopre a meta' strada e ricarica tutte le pagine aperte, anche quelle delle altre prove.
  optimizeDeps: { include: ['three'] },
  plugins: [react(), politicaDiSicurezza(), precaricaNelServiceWorker(), pagineDeiDuelli()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2020',
  },
});
