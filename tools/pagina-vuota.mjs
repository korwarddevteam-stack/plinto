/**
 * Una pagina vuota sullo stesso indirizzo del gioco, per preparare i salvataggi di una prova.
 *
 * Il gioco scrive le sue impostazioni di partenza poco dopo l'apertura: preparando i salvataggi dentro
 * il gioco appena aperto, ogni tanto le sue passavano sopra a quelle della prova, e al posto della home
 * c'era la guida. Misurato il 25 dicembre 2026: 6 volte su 55, e 0 su 71 passando da qui.
 */
export async function apriVuota(page, indirizzo) {
  const vuota = new URL('vuota-di-prova', indirizzo).href;
  await page.route(vuota, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }));
  await page.goto(vuota);
}
