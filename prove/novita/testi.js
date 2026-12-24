/** Le parole della prova (PO-059). Se una novita' viene scelta, passano in src/i18n nelle due lingue. */
export const OPERE = { ponte: 'Il Ponte', torre: 'La Torre', arena: "L'Arena" };

export const OBIETTIVI = {
  carri: 'Fai passare {n} carri', carriUno: 'Fai passare un carro',
  crolli: 'Fai {n} crolli doppi', crolliUno: 'Fai un crollo doppio',
  spettatori: '{n} seduti', spettatoriUno: 'Uno seduto',
};

export const NOMI = {
  carro: { nome: 'Il carro', breve: 'Unisci le due sponde e fai passare il carro.', regole: [
    'Il carro aspetta a sinistra. Deve arrivare alla bandiera, a destra.',
    'Costruisci la strada: unisci le due caselle arancioni con blocchi che si toccano di lato.',
    'Quando la strada è finita il carro passa, e quei blocchi spariscono.',
    'Attento: se chiudi una riga, una colonna o un quadrante, quel pezzo di strada sparisce.',
  ] },
  crollo: { nome: 'Il crollo', breve: 'Chiudi qualcosa e tutto cade, un piano dopo l\'altro.', regole: [
    'Chiudi una riga, una colonna o un quadrante, come sempre.',
    'Poi tutti i blocchi cadono in fondo.',
    'Se cadendo chiudono qualcos\'altro, sparisce anche quello: è un crollo doppio.',
    'I massi non cadono: chi ci sta sopra si ferma lì.',
  ] },
  spettatori: { nome: 'Gli spettatori', breve: 'Costruisci i gradini e riempili di gente.', regole: [
    'Completa la riga in fondo: diventa un gradino, con nove posti.',
    'Su alcuni blocchi c\'è uno spettatore. Fai sparire il blocco e lui va a sedersi.',
    'Se non ci sono posti liberi, lo spettatore se ne va. Quindi prima costruisci!',
  ] },
  fiume: { nome: 'Il fiume sale', breve: 'L\'acqua sale: chiudi per farla scendere.', regole: [
    'Ogni tanto il fiume sale di una riga e copre le caselle vuote.',
    'Sull\'acqua non puoi appoggiare niente, ma conta come piena.',
    'Ogni volta che chiudi qualcosa, il fiume scende di una riga.',
  ] },
  vento: { nome: 'Il vento', breve: 'Una folata sposta tutti i blocchi.', regole: [
    'Ogni tanto soffia il vento: tutti i blocchi si spostano di una casella.',
    'La scritta sopra la griglia dice quando arriva e da che parte va.',
    'Usalo: anche il vento può chiudere una riga. I massi non si spostano.',
  ] },
  sabbia: { nome: 'La sabbia', breve: 'La sabbia riempie le caselle dove capita.', regole: [
    'Costruisci i gradini: completa la riga in fondo, poi quella sopra.',
    'Ogni tanto la sabbia riempie due caselle vuote, dove capita.',
    'La sabbia conta come piena e sparisce come un blocco normale.',
  ] },
};

const uno = (n, singolare, plurale) => (n === 1 ? singolare : plurale.replace('{n}', n));
/** La scritta grande durante il film. */
export const COLPI = {
  carro: () => 'Passa il carro!',
  chiude: (p) => (p.volta > 1 ? `Crollo triplo!${p.volta > 2 ? '!' : ''}` : 'Doppio!'),
  siedono: (p) => (p.siedono.length ? uno(p.siedono.length, 'Uno seduto!', '{n} seduti!') : 'Nessun posto libero!'),
  vento: () => 'Vento!',
  acqua: (p) => (p.nate.length ? 'Il fiume sale!' : 'Il fiume scende!'),
};
