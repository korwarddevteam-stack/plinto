/** Un file solo, da aprire sul telefono. Uso: node prove/novita/costruisci.mjs <file di uscita> */
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const uscita = process.argv[2];
const r = await build({
  root: new URL('.', import.meta.url).pathname, configFile: false, logLevel: 'warn', plugins: [react()], define: { __APP_VERSION__: '"prova"' },
  build: { write: false, target: 'es2020', modulePreload: false, rollupOptions: { output: { inlineDynamicImports: true } } },
});
const pezzo = (fine) => r.output.find((x) => x.fileName.endsWith(fine));
const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><title>PLINTO, un gioco nuovo per ogni opera</title>
<meta name="claude:search" content="Prova giocabile di PLINTO: una novita di gioco per ogni opera (Ponte, Torre, Arena), due proposte, 18 livelli.">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no"><meta name="theme-color" content="#1c55b8">
<style>html,body{margin:0;height:100%;background:#0e1118}</style><style>${pezzo('.css').source}</style></head><body><div id="root"></div>
<script>try{localStorage.setItem('_p','1');localStorage.removeItem('_p')}catch{const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}</script>
<script type="module">${pezzo('.js').code.replaceAll('</script', '<\\/script')}</script></body></html>`;
mkdirSync(dirname(uscita), { recursive: true });
writeFileSync(uscita, html);
console.log(uscita, Math.round(html.length / 1024), 'kB');
