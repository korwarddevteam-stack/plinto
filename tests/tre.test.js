import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

/** Il gioco in 3D (PO-054): cio' che si puo' controllare senza un browser. */
const leggi = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

describe('il gioco in 3D', () => {
  it('i colori dei blocchi sono gli stessi nella tela e nella pagina', () => {
    // La tela non puo' leggere le variabili del foglio di stile, quindi i colori sono scritti
    // due volte: chi ne ritocca uno deve ritoccare l'altro, o l'aiuto e la griglia hanno due verdi.
    const tokens = leggi('src/styles/cantiere.css');
    const tinte = [...leggi('src/ui/tre/tavolo.js').match(/TINTE = \[(.*?)\]/s)[1].matchAll(/#[0-9a-f]{6}/g)].map(([c]) => c);
    expect(tinte).toHaveLength(6);
    tinte.forEach((c, i) => {
      expect(tokens.match(new RegExp(`--pl-block-${i + 1}:\\s*(#[0-9a-f]{6})`, 'i'))[1].toLowerCase()).toBe(c);
    });
  });

  it('three.js si carica solo quando serve, mai insieme al gioco', () => {
    // Pesa piu' del gioco intero: importato in modo diretto rallenterebbe anche chi ha
    // scelto la grafica leggera.
    for (const f of ['src/ui/Tre.jsx', 'src/ui/tre/supporto.js', 'src/ui/App.jsx']) {
      expect(leggi(f), f).not.toMatch(/^import .*from '(three|\.\/tre\/(palcoscenico|citta|tavolo|materia)\.js)'/m);
    }
    expect(leggi('src/ui/Tre.jsx')).toMatch(/import\('\.\/tre\/palcoscenico\.js'\)/);
  });

  it('il 3D non consuma il caso del motore', () => {
    // Un numero pescato da `rngState` per una scheggia cambierebbe la Sfida del giorno.
    for (const f of ['tavolo', 'citta', 'materia', 'palcoscenico']) {
      expect(leggi(`src/ui/tre/${f}.js`), f).not.toMatch(/rngState|core\/rng/);
    }
  });
});
