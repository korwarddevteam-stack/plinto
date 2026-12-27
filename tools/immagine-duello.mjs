/**
 * La figura che si vede in chat quando arriva un duello: `public/anteprima-duello.png`, 1024x500.
 * Disegnata dal gioco vero (Plinto e due partite rigiocate), senza parole: vale per ogni lingua.
 * Uso: npm run immagine-duello, col server di sviluppo acceso.
 */
import { chromium } from 'playwright';
import { iniziaDuello, giocaNelDuello, codifica } from '../src/core/duello.js';
import { chooseMove, createRng } from '../src/sim/player.mjs';
import { coloreDi } from '../src/core/grid.js';

const URLO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
/** A meta' partita, con la griglia bella piena. */
function griglia(profilo, seme2, mosse) {
  let p = iniziaDuello(20261225, 0); const r = createRng(seme2); let piena = p;
  while (p.status === 'playing' && p.mosse.length < mosse) {
    const m = chooseMove(p, profilo, r); p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0);
    if (p.grid.filter(Boolean).length > piena.grid.filter(Boolean).length) piena = p;
  }
  return Array.from(piena.grid, (v) => (v ? ((coloreDi(v) - 1) % 6) + 1 : 0));
}
let fine = iniziaDuello(5, 0); const r = createRng(3);
while (fine.status === 'playing') { const m = chooseMove(fine, 'normale', r); fine = giocaNelDuello(fine, m.handIndex, m.row, m.col, 0); }

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, locale: 'it-IT' });
await page.goto(URLO);
await page.evaluate(() => localStorage.setItem('plinto:settings', JSON.stringify({ versione: 2, introVista: true, grafica: '3d', animazioni: false })));
await page.goto(`${URLO}#/duello/${codifica(5, fine.mosse)}`); await page.reload();
await page.waitForSelector('.pl-duello-plinto svg'); await page.waitForTimeout(800);
await page.evaluate(([a, b]) => {
  const plinto = document.querySelector('.pl-duello-plinto svg').outerHTML;
  const tavola = (g, gira) => `<div style="transform:rotate(${gira}deg);padding:12px;border-radius:26px;background:#fffdf4;box-shadow:0 0 0 6px #ffb01f,0 14px 30px #0006"><svg width="300" height="300" viewBox="0 0 90 90"><rect width="90" height="90" rx="4" fill="#0f2c63"/><path d="M30 2v86M60 2v86M2 30h86M2 60h86" stroke="#ffffff40"/>${g.map((v, i) => (v ? `<rect x="${(i % 9) * 10 + 0.7}" y="${Math.floor(i / 9) * 10 + 0.7}" width="8.6" height="8.6" rx="2" fill="var(--pl-block-${v})"/><rect x="${(i % 9) * 10 + 1.7}" y="${Math.floor(i / 9) * 10 + 1.4}" width="6.6" height="2" rx="1" fill="#ffffff55"/>` : '')).join('')}</svg></div>`;
  const quadro = document.createElement('div');
  // I colori dei blocchi in 3D, senza le misure della schermata.
  const colori = getComputedStyle(document.querySelector('.pl-tre') ?? document.documentElement);
  quadro.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;gap:34px;background:radial-gradient(circle at 50% 45%,#ffe08a 0,#59b4ff 32%,#1f5fbf 100%)';
  for (let i = 1; i <= 6; i += 1) quadro.style.setProperty(`--pl-block-${i}`, colori.getPropertyValue(`--pl-block-${i}`));
  quadro.innerHTML = `${tavola(a, -5)}<div style="display:grid;justify-items:center;gap:6px;width:210px"><div id="faccia">${plinto}</div><b style="font:900 92px/1 system-ui,sans-serif;color:#fff;-webkit-text-stroke:12px #173a7a;paint-order:stroke fill">VS</b></div>${tavola(b, 5)}`;
  document.body.append(quadro);
  const s = quadro.querySelector('#faccia svg'); s.setAttribute('width', 190); s.setAttribute('height', 190); s.style.cssText = 'width:190px;height:190px';
}, [griglia('normale', 3, 30), griglia('esperto', 9, 30)]);
await page.waitForTimeout(300);
await page.screenshot({ path: new URL('../public/anteprima-duello.png', import.meta.url).pathname });
await browser.close();
