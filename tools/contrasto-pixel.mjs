/**
 * Il contrasto peggiore dei testi a schermo, misurato sui pixel. Per ogni scritta si prende
 * il 98esimo percentile di luminanza di cio' che ha dietro: il punto piu' chiaro, senza farsi
 * decidere da un pixel solo.
 */
export async function contrasti(page) {
  const testi = await page.evaluate(() => {
    const fuori = [];
    const giro = document.createTreeWalker(document.querySelector('.pl-app'), NodeFilter.SHOW_TEXT);
    for (let n = giro.nextNode(); n; n = giro.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      const stile = getComputedStyle(el);
      let opaco = 1;
      for (let p = el; p; p = p.parentElement) opaco *= Number(getComputedStyle(p).opacity);
      // Gli atti chiusi e i pulsanti disabilitati sono spenti apposta (WCAG 1.4.3 li esclude);
      // sul livello corrente Plinto copre un pezzo del numero, da sempre;
      // il marchio e' trasparente perche' il colore e' nel suo fondo.
      if (opaco < 0.95 || el.closest(':disabled, .pl-atto--chiuso, .pl-sr, .pl-logo, .pl-tappa--qui')) continue;
      const area = document.createRange();
      area.selectNodeContents(n);
      const r = area.getBoundingClientRect();
      if (r.width < 2 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) continue;
      // Una riga mezza coperta dal bordo di cio' che scorre avrebbe dietro un pulsante.
      const finestra = el.closest('.pl-scroll')?.getBoundingClientRect();
      if (finestra && (r.bottom > finestra.bottom || r.top < finestra.top)) continue;
      const centro = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!centro || !(centro === el || centro.contains(el) || el.contains(centro))) continue;
      // Mezza coperta da cio' che resta fermo in cima mentre si scorre (le schede della mappa).
      const orlo = [r.top + 2, r.bottom - 2].map((y) => document.elementFromPoint(r.left + r.width / 2, y));
      if (orlo.some((o) => o?.closest('.pl-opere-fila') && !o.closest('.pl-opere-fila').contains(el))) continue;
      const canali = stile.color.match(/[\d.]+/g).map(Number);
      if (canali.length === 4 && canali[3] === 0) continue;
      const px = parseFloat(stile.fontSize);
      // Una scritta con il contorno (stile Cantiere) si legge contro il suo contorno, non
      // contro il fondo del pulsante. Sotto i 3 px il contorno non basta e si misura il fondo.
      const contorno = parseFloat(stile.webkitTextStrokeWidth) >= 3 ? stile.webkitTextStrokeColor.match(/[\d.]+/g).map(Number) : null;
      fuori.push({
        testo: n.textContent.trim().slice(0, 30), r: [r.left, r.top, r.width, r.height],
        colore: stile.color.startsWith('color(') ? canali.slice(-3).map((v) => v * 255) : canali.slice(0, 3),
        contorno: contorno && contorno.length === 3 ? contorno : null,
        grande: px >= 24 || (px >= 18.66 && Number(stile.fontWeight) >= 700),
      });
    }
    return fuori;
  });
  const nascondi = await page.addStyleTag({
    content: '* { color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; text-decoration-color: transparent !important; transition: none !important; }',
  });
  const foto = (await page.screenshot()).toString('base64');
  await nascondi.evaluate((n) => n.remove());
  return page.evaluate(async ({ foto, testi }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${foto}`;
    await img.decode();
    const tela = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    const c = tela.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    const lin = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    return testi.map(({ testo, r: [x, y, w, h], colore, contorno, grande }) => {
      // Un pixel dentro: quando un pulsante cade a mezzo pixel, la prima riga del riquadro e'
      // il suo bordo sfumato e non ha testo sopra (misurato: «Gioca» nero su ottone a 1,02:1).
      const { data } = c.getImageData(Math.ceil(x) + 1, Math.ceil(y) + 1, Math.max(1, Math.floor(w) - 2), Math.max(1, Math.floor(h) - 2));
      const sotto = [];
      for (let i = 0; i < data.length; i += 4) sotto.push(lum(data[i], data[i + 1], data[i + 2]));
      sotto.sort((a, b) => a - b);
      const davanti = lum(...colore);
      const mediana = sotto[Math.floor(sotto.length / 2)];
      // Testo chiaro: il guaio e' il punto piu' chiaro; testo scuro (pulsanti): il piu' scuro.
      const dietro = contorno ? lum(...contorno) : davanti > mediana ? sotto[Math.floor(sotto.length * 0.98)] : sotto[Math.floor(sotto.length * 0.02)];
      const [alto, basso] = davanti > dietro ? [davanti, dietro] : [dietro, davanti];
      return { testo, rapporto: (alto + 0.05) / (basso + 0.05), soglia: grande ? 3 : 4.5 };
    });
  }, { foto, testi });
}
