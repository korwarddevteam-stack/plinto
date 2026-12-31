/**
 * Testi italiani. Lingua di riferimento del progetto: le altre traducono da qui.
 *
 * ACCENTI E APOSTROFI VANNO SCRITTI. Per parecchie versioni questo file e' stato in
 * ASCII puro, e in italiano non e' una semplificazione tipografica: cambia le parole.
 * "Un gruppo e una riga" significa "un gruppo E una riga"; quello che si voleva dire
 * era "un gruppo E' una riga". Lo stesso valeva per "il gioco e gratuito", "la partita
 * e la stessa per tutti" e per il pulsante "Si", che senza accento e' un pronome.
 * Un gioco scritto in italiano che sbaglia gli accenti sembra tradotto male, e qui
 * l'italiano e' la lingua di riferimento, non una traduzione.
 *
 * I commenti del codice restano in ASCII di proposito: quelli li leggono gli sviluppatori.
 * Questi testi li legge chi gioca. tests/i18n.test.js impedisce di tornare indietro.
 */
export default {
  gioco: {
    claim: 'Riga, colonna, quadrante.',
  },
  home: {
    gioca: 'Gioca',
    riprendi: 'Riprendi la partita',
    partitaLibera: 'Partita libera',
    mappa: 'Mappa dei livelli',
    nuovaPartita: 'Nuova partita',
    record: 'Record',
    maiGiocata: 'Mai giocata',
    daGiocare: 'Da giocare',
    // PO-010: lo stato a destra di «Partita libera» e «Sfida del giorno» con una partita
    // in corso; il nome della card non cambia. Le due frasi lunghe sono il nome
    // accessibile, dopo il nome della card.
    giocaStato: 'Gioca ›',
    riprendiStato: 'Riprendi ›',
    riprendiLibera: 'riprendi la partita in corso',
    riprendiSfida: 'riprendi la sfida in corso',
    // PO-023 (collaudo 1.21.18, O2): con la sfida di oggi da fare il nome accessibile
    // contiene la parola della pillola «Gioca ›», come gli altri due stati.
    giocaSfida: 'gioca la sfida di oggi',
    nuovaLibera: 'Nuova partita libera',
    // PO-020: la scritta del pulsante dentro la card «Partita libera»: la card dice gia'
    // di quale partita si parla. Il nome accessibile resta «Nuova partita libera».
    nuovaBreve: 'Nuova',
    statistiche: 'Statistiche',
    impostazioni: 'Impostazioni',
    info: 'Info',
    sostieni: 'Sostieni il progetto',
    feedback: 'Idee e segnalazioni',
    // PO-009: la riga fissa sotto il nome delle due card della home.
    spiegaLibera: 'Senza livelli: gioca finché i pezzi entrano',
    spiegaSfida: 'Nuova ogni giorno, parte uguale per tutti',
  },
  // L'invito a recensire: compare solo nell'app del Play Store. Niente stelle chieste,
  // niente "ti piace?", niente in cambio: lo vietano le regole di Google Play.
  recensione: {
    voce: 'Recensisci',
    invito: 'Recensisci sul Play Store',
  },
  // L'invito a recensire: compare solo nell'app del Play Store. Niente stelle chieste,
  // niente "ti piace?", niente in cambio: lo vietano le regole di Google Play.
  recensione: {
    voce: 'Recensisci',
    invito: 'Recensisci sul Play Store',
  },
  hud: {
    punteggio: 'Punteggio',
    record: 'Record',
    catena: 'Catena',
    catenaRiposo: 'sale a ogni eliminazione',
    respiroFinito: 'se la prossima mossa non elimina niente, la Catena scende',
    menu: 'Menu',
  },
  duello: {
    titolo: 'Duello', pagina: 'duello', paginaRisposta: 'duello-finito',
    regola: '{n} mosse, gli stessi pezzi.',
    spiega: 'Vince chi fa più punti. Mentre giochi vedi la griglia dell\'altro crescere accanto alla tua.',
    controPlinto: 'Sfida Plinto',
    controAmico: 'Sfida un amico',
    comeAmico: 'Per sfidare un amico giochi tu per primo, poi gli mandi il link. Non serve un account.',
    perAmico: 'Il tuo duello',
    tu: 'Tu', plinto: 'Plinto', amico: 'Il tuo amico',
    restano: 'Restano {n} mosse', restaUna: 'Resta 1 mossa', pari: 'Pari',
    tiSfida: 'Un amico ti sfida!',
    daBattere: 'Ha fatto {punti} punti in {n} mosse. Tu avrai gli stessi pezzi.',
    accetta: 'Accetta il duello',
    rotto: 'Questo link non funziona. Chiedi al tuo amico di mandarlo di nuovo.',
    film: 'Mossa per mossa...',
    vinto: 'Hai vinto di {n}!', perso: 'Hai perso di {n}', pareggio: 'Pareggio!', fatto: 'Ora tocca al tuo amico',
    rivedi: 'Rivedi il film',
    manda: 'Manda il duello a un amico',
    passa: 'Passa il telefono a un amico',
    rivincita: 'Rivincita',
    haRisposto: 'Il tuo amico ha risposto!',
    risultato: 'Avevate gli stessi pezzi: il tuo amico ha fatto {suoi} punti, tu {tuoi}.',
    finito: 'Duello finito!', sfidante: 'Chi ha sfidato', risponde: 'Chi ha risposto',
    risultatoAltri: 'Gli stessi pezzi per tutti e due. Chi ha sfidato ha fatto {tuoi} punti, chi ha risposto {suoi}.',
    vinceSfidante: 'Vince chi ha sfidato!', vinceRisponde: 'Vince chi ha risposto!',
    giocaAncheTu: 'Gioca anche tu',
    guarda: 'Guarda il film',
    mandaOra: 'Manda il duello', mandaRisposta: 'Manda il risultato',
    daCapo: 'Ricomincia il duello', lascia: 'Lascia il duello',
    riprendi: 'Riprendi il duello', rivediUltimo: 'Rivedi l\'ultimo duello',
    siPerde: 'Hai un duello a metà. Se ne cominci un altro, quello si perde.',
    daMandare: 'Duello da mandare',
    siPerdeDaMandare: 'Hai un duello che non hai ancora mandato. Se ne cominci un altro, quello si perde.',
    bomba: 'Se vedi una bomba: quando la sua casella sparisce, spariscono anche le otto intorno.',
    messaggio: 'Ti sfido a PLINTO: {punti} punti in {n} mosse. Hai gli stessi pezzi, riesci a battermi?',
    rispostaVinto: 'Duello finito su PLINTO: io {miei} punti, tu {suoi}. Ho vinto io! Guarda le due partite.',
    rispostaPerso: 'Duello finito su PLINTO: io {miei} punti, tu {suoi}. Hai vinto tu! Guarda le due partite.',
    rispostaPari: 'Duello finito su PLINTO: {miei} punti tutti e due. Pareggio! Guarda le due partite.',
  },
  modo: {
    libera: 'Partita libera',
    sfida: 'Sfida del giorno',
    sfidaOggi: 'Sfida di oggi, {giorno}',
    sfidaDelGiorno: 'Sfida del {giorno}',
    sfidaCosa: 'Oggi la partita parte uguale per tutti. Fai più punti che puoi.',
    sfidaCosaPassata: 'Parte come quel giorno. Fai più punti che puoi.',
    sfidaMosse: 'Restano {n} mosse. Fai più punti che puoi.',
    sfidaUltima: 'Resta 1 mossa. Fai più punti che puoi.',
  },
  gioca: {
    annulla: 'Rimetti a posto il pezzo',
    tinta: 'TINTA {quante}',
    trascina: 'Trascina un pezzo sulla griglia',
    trascinaQui: 'Trascina il pezzo sulle caselle segnate',
    ancora: 'Così! Riempi un\'altra riga',
    tocca: 'Tocca un pezzo, poi tocca dove metterlo',
  },
  /**
   * Le frasi che il gioco dice dopo una mossa riuscita.
   *
   * PIU' D'UNA PER CATEGORIA, E NON PER SFIZIO. La "buona" esce una mossa ogni sei:
   * con una frase sola, in una partita da duecento mosse la si legge trenta volte, e
   * alla terza non e' piu' un complimento ma un tic. Quante piu' varianti dove il
   * messaggio e' frequente, poche dove e' raro.
   *
   * CORTE PERCHE' LO SPAZIO E' QUELLO. Stanno nella riga sotto la plancia, alta 44
   * pixel e larga quanto lo schermo meno i margini: su un telefono stretto ci stanno
   * poco piu' di trenta caratteri. Una frase che va a capo fa saltare la riga, e con
   * lei la plancia.
   */
  incita: {
    buona: [
      'Bene', 'Via una', 'Pulito', 'Giusto', 'Bene così', 'Avanti così',
      'Ci sta', 'Fatta', 'Una in meno', 'Ordine', 'Si respira', 'Un po\' di spazio',
      'Netto', 'Tutto a posto', 'Continua così', 'Va bene', 'Spazio guadagnato',
      'Come si deve', 'Senza sbavature', 'Mossa pulita', 'Quella ci voleva',
      'Un passo avanti', 'Niente da dire', 'Buon posto', 'Piano e bene',
      'Così si tiene', 'Sempre così', 'Ecco', 'Al posto giusto', 'Pulita',
    ],
    ottima: [
      'Bella mossa', 'Così si fa', 'Bel colpo', 'Mossa precisa', 'Ottima',
      'Che pulizia', 'Proprio lì', 'Colpo secco', 'Mossa giusta', 'Molto bene',
      'Bella chiusura', 'Da manuale', 'Ben vista', 'Che occhio', 'Bel taglio',
      'Niente sprechi', 'Mossa da tenere', 'Così si gioca', 'Bella pulita',
      'Gran posto', 'Centrata', 'Bel ragionamento', 'Ottima scelta',
      'Non era facile', 'Bella trovata', 'Tutto liscio',
    ],
    eccellente: [
      'Eccellente!', 'Che mossa!', 'Gran colpo!', 'Notevole!', 'Bellissima!',
      'Che pulizia!', 'Colpo magistrale!', 'Che occhio!', 'Roba da applausi!',
      'Mossa superba!', 'Grandissima!', 'Che classe!', 'Niente male davvero!',
      'Che spettacolo!',
    ],
    perfetta: [
      'Combinazione perfetta!', 'Perfetta!', 'Capolavoro!', 'Da incorniciare!',
      'Incredibile!', 'Che intreccio!', 'Roba da fuoriclasse!', 'Mossa perfetta!',
    ],
    catenaMassima: [
      'Catena al massimo!', 'Catena piena!', 'Catena in cima!', 'Non si sale più!',
      'Catena al limite!', 'Massimo raggiunto!',
    ],
    catena: [
      'Catena {quanti}!', 'Sei a Catena {quanti}!', 'Catena {quanti}, si sale!',
      'Ecco Catena {quanti}!', 'Catena {quanti} agganciata!', 'Su fino a {quanti}!',
    ],
    recupero: [
      'Che recupero!', 'Bel salvataggio!', 'Ci voleva!', 'Che respiro!',
      'Proprio in tempo!', 'Griglia salva!', 'Si torna a giocare!',
      'Rimessa in piedi!', 'Che uscita!', 'Riaperta!',
    ],
    svuotata: [
      'Griglia pulita!', 'Griglia vuota!', 'Tutto pulito!', 'Non è rimasto niente!',
      'Ripulita tutta!', 'Griglia azzerata!',
    ],
  },
  fine: {
    titolo: 'Partita finita',
    motivo: 'Nessuno dei pezzi rimasti entra più sulla griglia.',
    // Sotto la griglia, nella pausa prima del risultato (PO-038).
    nessunoEntra: 'Nessun pezzo entra',
    mosseFinite: 'Mosse finite',
    punteggio: 'Punteggio',
    nuovoRecord: 'Nuovo record!',
    recordCatena: 'Nuovo record di Catena!',
    recordMossa: 'La tua mossa migliore di sempre!',
    rigioca: 'Gioca ancora',
    home: 'Torna alla home',
    mosse: 'Mosse',
    gruppi: 'Gruppi chiusi',
    catenaMax: 'Catena massima',
    mossaMigliore: 'Mossa migliore',
    durata: 'Durata',
    griglieSvuotate: 'Griglie svuotate',
  },
  stats: {
    titolo: 'Statistiche',
    partite: 'Partite giocate',
    mediaPunteggio: 'Punteggio medio',
    migliore: 'Record della Partita libera',
    recordSfida: 'Record della Sfida del giorno',
    recordSfidaCorta: 'Record della Sfida da {n} mosse',
    recordSfidaLibera: 'Record della Sfida senza limite',
    mosseTotali: 'Mosse totali',
    gruppiTotali: 'Gruppi chiusi',
    griglieSvuotate: 'Griglie svuotate',
    tempoTotale: 'Tempo di gioco',
    recordCatena: 'Catena record',
    recordMossa: 'Mossa record',
    recordIntreccio: 'Intreccio record',
    vuoto: 'Non hai ancora giocato nessuna partita.',
    vuotoInvito: 'Gioca una partita',
  },
  impostazioni: {
    titolo: 'Impostazioni',
    audio: 'Suoni',
    musica: 'Musica nella schermata iniziale',
    vibrazione: 'Vibrazione',
    lingua: 'Lingua',
    grafica: 'Grafica',
    grafiche: { auto: 'Automatica', '3d': '3D', leggera: 'Leggera' },
    graficaSpiega: 'Automatica sceglie da sola. Se il gioco va a scatti, scegli Leggera.',
    azzera: 'Azzera i miei dati',
    // DICEVA MENO DEL VERO. "Cancella record, statistiche e partita in corso" ometteva
    // proprio la cosa che costa di piu': i livelli superati. Chi ne aveva sessantanove
    // leggeva quella frase e poteva concludere che fossero al sicuro.
    // L'elenco dice COSA sparisce e QUANTO ce n'e': "livelli superati 69" si capisce
    // in un colpo, "cancella i tuoi dati" no. Le voci a zero non compaiono: elencare
    // cose che non esistono fa sembrare grave una cancellazione che non toglie niente.
    azzeraElenco: 'Che cosa sparisce',
    voceLivelli: 'Livelli superati',
    vocePartite: 'Partite giocate',
    voceRecord: 'Record',
    voceSfide: 'Giorni di Sfida',
    azzeraConferma: 'Spariscono anche il profilo di gioco, le impostazioni e la partita in corso.',
    azzeraSicuro: 'Sei sicuro? Non si può annullare.',
    azzeraResta: 'Se hai esportato un salvataggio, quel file resta dov\'è: è l\'unico modo di tornare indietro.',
    azzeraDavvero: 'Sì, azzera tutto',
    azzeraFatto: 'Dati cancellati.',
  },
  info: {
    titolo: 'Info',
    versione: 'Versione',
    privacyTitolo: 'Privacy',
    privacy:
      'PLINTO non raccoglie nulla. Nessun account, nessuna registrazione, nessun tracciamento, '
      + 'nessuna pubblicità. Record e impostazioni restano nel tuo dispositivo e non vengono mai inviati altrove.',
    licenzeTitolo: 'Risorse e licenze',
    // Il significato viene dal vocabolario Treccani, voce «plinto»: basamento della
    // colonna nell'architettura classica, dal greco plínthos, «mattone».
    nomeTitolo: 'Perché si chiama PLINTO',
    nome:
      'Il plinto è il blocco squadrato su cui poggia una colonna: la base che regge tutto il resto. '
      + 'La parola viene dal greco plínthos, «mattone». Nel gioco fai lo stesso: blocco dopo blocco, '
      + 'livello dopo livello, costruisci il Ponte. E Plinto, il personaggio che ti accompagna, '
      + 'è proprio questo: un blocco di pietra che ha preso vita.',
  },
  sostieni: {
    titolo: 'Sostieni il progetto',
    testo:
      'Questo gioco è gratuito e senza pubblicità. Se ti sta piacendo e vuoi contribuire, '
      + 'puoi lasciare una piccola donazione. Non sblocca niente: il gioco resta identico.',
    bottone: 'Dona con PayPal',
    noGrazie: 'Magari più avanti',
  },
  anteprima: {
    titolo: 'Prossimi tre pezzi',
    nessuna: 'Prossimi tre pezzi: non ancora pronti',
    conBomba: 'con bomba',
    spiegazione: 'Nei livelli vedi in anticipo i prossimi tre pezzi, così puoi pianificare le mosse che ti restano. Nella partita libera no: lì non sai che cosa arriva.',
    tasto: 'Premi P per leggere i prossimi tre pezzi',
  },
  scheda: {
    condividi: 'Condividi il risultato',
    copiato: 'Copiato negli appunti: incollalo dove vuoi.',
    condiviso: 'Condiviso.',
    copiaAMano: 'Non sono riuscito a copiare: seleziona il testo qui sotto e copialo tu.',
    anteprima: 'Il testo che verrà condiviso',
    sfidaDel: 'Sfida del',
    partitaLibera: 'Partita libera',
    punti: 'punti',
    mosse: 'mosse',
    catenaMax: 'Catena max',
    intrecciMax: 'Intreccio max',
    righe: 'Righe',
    colonne: 'Colonne',
    quadranti: 'Quadranti',
    mossaMigliore: 'Mossa migliore',
    separatoreMigliaia: '.',
    // La scheda dei livelli racconta le MOSSE, non i punti: nel percorso due giocatori
    // che superano lo stesso quadro hanno fatto la stessa cosa, e li distingue quello.
    condividiQuadro: 'Condividi il risultato',
    condividiPercorso: 'Condividi il tuo percorso',
    livello: 'Livello {n}',
    superatoIn: 'Superato in {mosse} mosse',
    record: 'record personale',
    percorso: '{opera}: {fatti} livelli su {totale}',
    percorsoUno: '{opera}: 1 livello su {totale}',
    livelliSu: '{fatti} livelli su {totale}',
    livelliSuUno: '1 livello su {totale}',
    condividiTrionfo: 'Condividi il traguardo',
    trionfoOpera: {
      ponte: 'Il Ponte è finito',
      torre: 'La Torre è finita',
      arena: 'L\'Arena è finita',
      piazza: 'La Piazza è finita',
    },
    tuttiILivelli: 'Tutti i {totale} livelli superati',
    mosseInTutto: '{mosse} mosse in tutto',
    alPrimoColpo: '{quanti} al primo colpo',
  },
  profilo: {
    titolo: 'Il tuo profilo di gioco',
    vuoto: 'Qui comparirà come giochi: quali gruppi chiudi, dove appoggi i pezzi, quanto tieni viva la Catena. Serve almeno una partita finita.',
    qualiPartite: 'Contano la partita libera e la Sfida del giorno. I livelli no: partono da griglie già disegnate e cambierebbero la mappa.',
    insieme: 'Nell\'insieme',
    partite: 'Partite',
    mosse: 'Mosse',
    migliorPunteggio: 'Record',
    migliorMossa: 'Mossa migliore',
    svuotamenti: 'Griglie svuotate',
    bombe: 'Bombe esplose',
    celleEsplose: 'Caselle portate via',
    comeChiudi: 'Come chiudi i gruppi',
    comeChiudiSpiega: 'Un quadrante vale {quadrante} punti base, una riga o una colonna {riga}. Se chiudi quasi solo righe, lasci da parte il gruppo che vale di più.',
    gruppo: 'Gruppo',
    quanti: 'Quanti',
    quota: 'Quota',
    righe: 'Righe',
    colonne: 'Colonne',
    quadranti: 'Quadranti',
    catena: 'A che Catena giochi',
    catenaSpiega: 'Per ogni mossa, la Catena che avevi prima di giocarla: è quella che ha moltiplicato i punti di quella mossa.',
    livello: 'Moltiplicatore',
    tue: 'Tu',
    stratega: 'Stratega',
    riferimento: 'Il confronto è con un giocatore artificiale, non con altre persone: {partite} partite simulate, misurate il {data}.',
    senzaRiferimento: 'Il confronto con il giocatore artificiale non c\'è: è stato misurato con regole diverse da quelle di adesso.',
    mappa: 'Dove appoggi i pezzi',
    mappaSpiega: 'Quante volte hai appoggiato un pezzo in ogni casella. Due giocatori con lo stesso punteggio hanno mappe diverse.',
    mappaDidascalia: 'Mappa degli appoggi, nove righe per nove colonne',
    riga: 'Riga',
    tuoiDati: 'I tuoi dati',
    tuoiDatiSpiega: 'Questi numeri stanno solo qui, sul tuo dispositivo. Puoi portarteli via quando vuoi, senza chiedere il permesso a nessuno. Per cancellarli c\'è «Azzera i miei dati» nelle impostazioni.',
    esporta: 'Copia i miei dati',
    esportato: 'Copiati negli appunti, in formato JSON.',
  },
  archivio: {
    titolo: 'Archivio delle sfide',
    spiegazione:
      'Puoi giocare anche le sfide dei giorni passati. Quelle dei giorni futuri si aprono '
      + 'quando arriva il giorno.',
    giorni: 'L,M,M,G,V,S,D',
    mesi: 'gennaio,febbraio,marzo,aprile,maggio,giugno,luglio,agosto,settembre,ottobre,novembre,dicembre',
    mesePrecedente: 'Mese precedente',
    meseSuccessivo: 'Mese successivo',
    settimana: 'Settimana',
    settimanaN: 'Settimana {n}',
    didascalia: 'Sfide di {mese}: scegli un giorno da giocare',
    oggi: 'La sfida di oggi',
    tuoPunteggio: 'Il tuo record: {punti}',
    regoleDiverse: 'Ottenuto con una versione precedente del gioco',
    nonAncora: 'Non ancora: è un giorno futuro',
    troppoIndietro: 'Prima di questa data la sfida non esisteva',
    riepilogo: 'Hai giocato {giocati} giorni di {mese}.',
    orologio:
      'Il gioco si fida dell\'orologio del telefono: senza un server non può verificarlo. '
      + 'Non c\'è nessuna classifica da proteggere, quindi spostarlo avanti serve solo a '
      + 'rovinarsi la sorpresa da soli.',
    daQuando: 'La prima sfida è quella del {giorno}: prima non esisteva.',
  },
  // La fine del percorso: l'unico momento in cui il gioco alza la voce.
  trionfo: {
    // Il traguardo ha un nome: non "li hai finiti tutti", ma l'opera che hai costruito.
    // Un titolo per opera, scritto per intero: con un segnaposto ("{opera} è finito") la
    // Torre diventava "La Torre è finito", e in italiano l'accordo non si fa da fuori.
    titoli: {
      ponte: 'Il Ponte è finito.',
      torre: 'La Torre è finita.',
      arena: 'L\'Arena è finita.',
      piazza: 'La Piazza è finita.',
    },
    sotto: '{totale} livelli, dal primo all\'ultimo.',
    livelli: 'livelli superati',
    mosse: 'mosse spese',
    primoColpo: 'al primo colpo',
    ostinato: 'Il livello {n} ha resistito {tentativi} volte. Alla fine è caduto anche quello.',
    prossimiTitolo: 'E adesso?',
    // Senza date, per scelta. Vedi il commento in testa a ui/schermate/Trionfo.jsx.
    // L'opera successiva si annuncia per nome e come lavoro in corso. Niente date, niente
    // "presto": sono le parole che fanno sembrare imminente una cosa che non ha una data,
    prossimiTesto: 'Altri livelli sono in lavorazione. Non c\'è ancora una data: quando ci saranno, li trovi qui.',
    // L'opera successiva, quando c'e' gia': si e' appena aperta, e il pulsante porta li'.
    aperta: {
      torre: 'È aperta: altri cento livelli e regole nuove: i massi, il crollo e il vento.',
      arena: 'È aperta: altri cento livelli e regole nuove: i gradini, gli spettatori e la sabbia.',
      piazza: 'È aperta: altri cento livelli e regole nuove: i vecchi mattoni, il mosaico e le fontane.',
    },
    vai: {
      torre: 'Entra nella Torre',
      arena: 'Entra nell\'Arena',
      piazza: 'Entra nella Piazza',
    },
    libera: 'Gioca in partita libera',
  },

  // PLINTO Expert (PO-093): il titolo di chi ha superato tutti i livelli del Ponte. Apre insieme
  // tutte le altre opere, che si giocano nell'ordine che si vuole. Il proprietario vuole che
  // «deve essere chiara questa regola»: la stessa frase su ogni opera chiusa e sul Ponte.
  expert: {
    titolo: 'PLINTO Expert',
    sei: 'Sei un PLINTO Expert!',
    // Tre frasi corte, una per riga: che cosa fare, che cosa si vince, a che punto si e' (27 dicembre 2026,
    // «rendila più chiara»).
    regola: 'Finisci i {ponte} livelli del Ponte e diventi PLINTO Expert.',
    premio: 'Premio: si aprono Torre, Arena e Piazza.',
    punto: 'Sei a {n} su {ponte}.',
    breve: 'Finisci i {ponte} livelli e diventi PLINTO Expert: si aprono Torre, Arena e Piazza.',
    aperte: 'Hai finito il Ponte e hai ricevuto i galloni. La Torre, l\'Arena e la Piazza sono aperte: giocale nell\'ordine che vuoi.',
    vaiMappa: 'Vai alla mappa',
    tutte: 'Hai finito il Ponte e hai ricevuto i galloni. E hai già finito anche tutte le altre opere: complimenti!',
    perdi: 'Perdi anche i galloni di PLINTO Expert: le altre opere si richiudono finché non rifai tutto il Ponte.',
  },

  /**
   * I nomi degli atti e delle opere. Stanno QUI e non nel file dei livelli, che e'
   * generato: li' erano scritti in italiano e non passavano da nessuna traduzione, quindi
   * chi giocava in inglese leggeva "Le basi" dentro un'interfaccia inglese.
   *
   * Il campo semantico e' il cantiere, e viene dal nome del gioco: un plinto e' il blocco
   * su cui poggia una colonna, e Plinto e' un blocco di pietra squadrato. Ogni nome dice
   * anche che cosa chiede quel tratto: la roccia e' il terreno duro, cioe' i livelli che
   * partono con la griglia gia' occupata; il vuoto e' il tratto senza appoggi, cioe' meno
   * spazio e meno mosse; l'arco e' dove non si puo' sbagliare di un dito.
   */
  attrezzi: {
    titolo: 'Attrezzi del cantiere',
    su: 'gettoni su',
    carriola: 'La carriola',
    carriolaSpiega: 'Cambia un pezzo della mano con uno nuovo. Non costa una mossa.',
    carriolaScegli: 'Quale pezzo cambio?',
    gessetto: 'Il gessetto',
    gessettoSpiega: 'Ti mostra dove conviene mettere un pezzo.',
    piccone: 'Il piccone',
    picconeSpiega: 'Svuota una casella occupata della griglia, tranne i massi, le fontane e le righe dell\'acqua. Non costa una mossa.',
    picconeScegli: 'Quale casella svuoto?',
    picconeScegliMassi: 'Quale casella svuoto? I massi no: restano dove sono.',
    picconeScegliAcqua: 'Quale casella svuoto? Non nelle righe dell\'acqua.',
    picconeScegliGradini: 'Quale casella svuoto? I gradini no: restano dove sono.',
    picconeScegliFontane: 'Quale casella svuoto? Le fontane no: restano dove sono.',
    mensola: 'La mensola',
    mensolaSpiega: 'Mette da parte un pezzo: lo riprendi quando vuoi.',
    mensolaScegli: 'Quale pezzo metto da parte?',
    mensolaRiprendi: 'Riprendi il pezzo dalla mensola',
    mensolaScambia: 'La mano è piena: con quale pezzo lo scambio?',
    lasciaStare: 'Lascia stare',
    quantiHaiUno: 'Hai 1 gettone. Con un gettone usi un attrezzo, quello che scegli tu. Il gettone si spende solo se l\'attrezzo fa davvero qualcosa.',
    quantiHai: 'Hai {n} gettoni. Con ogni gettone usi un attrezzo, quello che scegli tu. Il gettone si spende solo se l\'attrezzo fa davvero qualcosa.',
    comeSiGuadagnano: 'Non hai gettoni. Ne guadagni 1 ogni {n} livelli superati, e ne tieni al massimo 3. Con ogni gettone usi un attrezzo.',
    guadagnato: 'Hai guadagnato 1 gettone per gli attrezzi.',
    guadagnatiTanti: 'Hai guadagnato {n} gettoni per gli attrezzi.',
    oraNeHai: 'Adesso hai {n} gettoni.',
    oraNeHaiUno: 'Adesso hai 1 gettone.',
    perso: 'Avevi già il massimo di 3 gettoni, quindi quello appena guadagnato è andato perso. Usa un attrezzo per fare posto.',
    persiTanti: 'Avevi già il massimo di 3 gettoni, quindi {n} gettoni appena guadagnati sono andati persi. Usa un attrezzo per fare posto.',
    // O6 (collaudo 1.22.0): quando nella stessa vittoria se ne guadagnano e se ne perdono.
    // «Avevi gia' il massimo» li' era falso: subito sopra c'e' «Hai guadagnato N gettoni».
    persoOltre: 'Puoi tenerne al massimo {max}: l\'altro è andato perso.',
    persiOltre: 'Puoi tenerne al massimo {max}: gli altri {n} sono andati persi.',
  },

  atti: {
    fondamenta: 'Le fondamenta',
    pilastri: 'I pilastri',
    roccia: 'La roccia',
    vuoto: 'Il vuoto',
    strada: 'La strada',
    arco: 'L\'arco',
    ultimaPietra: 'L\'ultima pietra',
    // La Torre: dal basamento alla vetta, salendo.
    basamento: 'Il basamento',
    mura: 'Le mura',
    chiocciola: 'La scala a chiocciola',
    feritoie: 'Le feritoie',
    loggia: 'La loggia',
    merli: 'I merli',
    vetta: 'La vetta',
    // L'Arena: da quello che sta sotto al telo che la copre.
    sotterranei: 'I sotterranei',
    piano: 'Il piano',
    podio: 'Il podio',
    gradinate: 'Le gradinate',
    arcate: 'Le arcate',
    uscite: 'Le uscite',
    velario: 'Il velario',
    // La Piazza: si sgombra, si lastrica, arriva l'acqua, si costruisce intorno, si inaugura.
    sgombero: 'Lo sgombero',
    selciato: 'Il selciato',
    acquedotto: 'L\'acquedotto',
    botteghe: 'Le botteghe',
    portici: 'I portici',
    campanile: 'Il campanile',
    inaugurazione: 'L\'inaugurazione',
  },

  opere: {
    ponte: 'Il Ponte',
    torre: 'La Torre',
    arena: 'L\'Arena',
    piazza: 'La Piazza',
  },

  salvataggio: {
    titolo: 'Salvataggio',
    // Si dice come stanno le cose, non "fai il backup": la ragione per cui questa schermata
    // esiste e' che i progressi stanno in un posto solo, e chi gioca non ha modo di saperlo.
    nota: 'I tuoi progressi stanno soltanto su questo dispositivo. Esportali se non vuoi perderli cambiando telefono o cancellando i dati del browser.',
    portaVia: 'Crea un salvataggio',
    rimetti: 'Carica un salvataggio',
    scarica: 'Scarica il file',
    copia: 'Copia il testo',
    // Il testo non e' un ripiego del file: finisce in un posto diverso. Il file va nella
    // cartella dei download, dove quasi nessuno entra e dove il prossimo svuotamento lo
    // porta via; il testo lo incolli dove tieni le cose che non vuoi perdere. Detto qui,
    // perche' due pulsanti che sembrano fare la stessa cosa costringono a indovinare.
    copiaSpiega: 'Comodo per incollarlo in una nota o in un messaggio a te stesso.',
    copiato: 'Copiato. Incollalo dove vuoi tenerlo al sicuro.',
    importa: 'Scegli un file da importare',
    incolla: 'Oppure incolla qui un salvataggio',
    leggi: 'Leggi',
    trovato: 'Nel salvataggio ci sono {file} livelli superati. Adesso ne hai {ora}.',
    unisci: 'Unisci ai miei',
    sostituisci: 'Sostituisci tutto',
    sostituisciConferma: 'Sostituendo perdi quello che hai adesso e resta solo quello che c\'è nel salvataggio. Vuoi continuare?',
    fatto: 'Fatto. Adesso hai {livelli} livelli superati.',
    errore: {
      illeggibile: 'Questo file non si riesce a leggere.',
      altroGioco: 'Questo salvataggio non è di PLINTO.',
      formatoIgnoto: 'Questo salvataggio è stato scritto da una versione più recente del gioco.',
      rovinato: 'Il salvataggio è incompleto o è stato modificato: non lo importo, per non rovinare quello che hai già.',
    },
  },

  quadri: {
    avanzamento: '{fatti} di {totale}',
    legendaAttrezzo: 'La cassetta segna i livelli che ti fanno guadagnare 1 gettone per gli attrezzi: uno ogni {n} livelli superati.',
    quiAttrezzo: 'Superandolo guadagni 1 gettone per gli attrezzi',
    superato: 'Superato',
    attoDaAprire: 'Si apre quando arrivi al livello {n}',
    bloccato: 'Supera il livello precedente',
    opere: 'Le opere',
    operaChiusaBreve: 'chiusa',
    // O2 (collaudo 1.22.0): sotto il nome della scheda chiusa, in piccolo. Senza punto: e'
    // un'etichetta, non una frase.
    schedaMancano: 'mancano {n}',
    schedaMancaUno: 'manca 1',
    massiRegola: 'Le caselle grigie sono massi: non spariscono mai.',
    ultimoChiuso: 'Il livello {n} si apre quando hai superato tutti gli altri. Ti mancano: {elenco}.',
    ultimoChiusoUno: 'Il livello {n} si apre quando hai superato tutti gli altri. Ti manca il livello {m}.',
    eAltri: 'e altri {n}',
    ultimoBloccato: 'Supera prima tutti gli altri livelli',
    quadro: 'Livello {n}',
    prova: 'Prova',
    riprendiLivello: 'Riprendi il livello {n}',
    mosse: 'Mosse',
    tuoRecord: 'Il tuo record: {mosse} mosse',
    riprova: 'Riprova',
    apertoPerInsistenza: 'Il livello successivo si è aperto lo stesso: ci hai provato abbastanza. Questo resta da superare, quando vorrai.',
    prossimo: 'Livello successivo',
    elenco: 'Torna ai livelli',
    tuttiLivelli: 'Tutti i livelli',
    vinto: 'Livello superato!',
    // Le mosse rimaste a livello vinto: sulla griglia e nella schermata dell'esito (PO-070).
    avanzate: '{n} mosse avanzate!',
    avanzataUna: '1 mossa avanzata!',
    avanzateCorta: '{n} avanzate',
    avanzataUnaCorta: '1 avanzata',
    perso: 'Livello non superato',
    persoMosse: 'Hai finito le mosse.',
    persoBloccato: 'Nessun pezzo entra più sulla griglia.',
    nuovoRecord: 'Nuovo record: {mosse} mosse',
    // Ultimo livello raggiunto, ma con dei buchi indietro: al centesimo si arriva anche
    // per insistenza, e dire "li hai superati tutti" a chi ne ha lasciati cinque e' la
    // bugia piu' facile da dire e la piu' facile da scoprire.
    finitoConBuchi: 'Sei in fondo al percorso, ma qualche livello è ancora da superare: li trovi in elenco senza la spunta.',
    finitoConBuchiApre: 'Hai vinto l\'ultimo livello di quest\'opera, ma qualche livello è ancora da superare: li trovi in elenco senza la spunta. Superali tutti e diventi PLINTO Expert.',
    attoChiuso: '{nome}: completo',
    attoFatti: 'Tutti i livelli dal {da} al {a}, superati.',
    // Una frase per atto, nell'ordine del percorso. Dice che cosa ha chiesto DAVVERO
    // quell'atto, e ogni riga viene da come l'atto e' costruito in tools/genera-livelli.mjs
    // (tipi di obiettivo, motivi della griglia di partenza, mosse concesse, margine di
    // taratura). Non sono complimenti: sono il motivo per cui quei livelli erano diversi
    // dai precedenti, e per cui chiuderli vuol dire qualcosa.
    // Una frase per atto, cercata per nome dell'atto: con due opere "il primo atto"
    // sono due atti diversi.
    attoFrasi: {
      fondamenta: 'Dieci livelli per imparare le righe, le colonne e il carro che attraversa il Ponte.',
      pilastri: 'Più carri da far passare, e la griglia che parte già occupata.',
      roccia: 'Qui è arrivato il fiume, che sale e copre le caselle vuote.',
      vuoto: 'Il carro e il fiume insieme, per la prima volta.',
      strada: 'Strade più lunghe, e due obiettivi nello stesso livello.',
      arco: 'Il carro e il fiume, quasi sempre insieme.',
      ultimaPietra: 'Gli otto livelli più difficili del Ponte.',
      basamento: 'Dieci livelli per imparare il crollo: chiudi qualcosa e tutto cade.',
      mura: 'Crolli e massi: un blocco che sta sopra un masso non cade.',
      chiocciola: 'Qui ha cominciato a soffiare il vento, che sposta tutti i blocchi.',
      feritoie: 'Il crollo e il vento insieme, per la prima volta.',
      loggia: 'Due obiettivi nello stesso livello, mentre il vento sposta tutto.',
      merli: 'Sedici livelli in cui il margine di mosse si fa sottile.',
      vetta: 'Gli ultimi otto livelli: sei in cima alla Torre.',
      sotterranei: 'Dieci livelli per imparare i gradini e far sedere i primi spettatori.',
      piano: 'Un gradino dopo l\'altro, sempre più spettatori da far sedere.',
      podio: 'Qui è arrivata la sabbia, che riempie le caselle vuote.',
      gradinate: 'Gli spettatori e la sabbia insieme, per la prima volta.',
      arcate: 'Più gradini, più spettatori e la sabbia sempre in arrivo.',
      uscite: 'Sedici livelli in cui il margine di mosse si fa sottile.',
      velario: 'Gli ultimi otto livelli: l\'Arena è completa.',
      sgombero: 'Dieci livelli per demolire i vecchi mattoni e fare posto alla piazza.',
      selciato: 'Qui è arrivato il mosaico, nascosto sotto la griglia.',
      acquedotto: 'Qui è arrivata l\'acqua: fontane da accendere, una dopo l\'altra.',
      botteghe: 'Due regole nello stesso livello, per la prima volta.',
      portici: 'Diciotto livelli in cui il margine di mosse si fa sottile.',
      campanile: 'Mattoni, mosaico e fontane, tutti nello stesso cantiere.',
      inaugurazione: 'Gli ultimi otto livelli: la Piazza è pronta per la festa.',
    },
    attiChiusi: '{n} atti su {totale} completati.',
    // Le forme al singolare. "1 atti su 7 completati" e' il genere di dettaglio che fa
    // sembrare tradotto male un gioco scritto in italiano, ed e' la stessa regola che
    // gli obiettivi dei Quadri seguono gia' con le loro chiavi "...Uno".
    attiChiusiUno: '1 atto su {totale} completato.',
    restanoIndietro: 'Restano {n} livelli indietro, in elenco senza la spunta.',
    restanoIndietroUno: 'Resta 1 livello indietro, in elenco senza la spunta.',
    ricomincia: 'Ricomincia dal livello 1',
    // La posta in gioco si dice con il NUMERO in evidenza, non annegato in una frase:
    // "69" letto di colpo pesa quanto merita, "i 69 livelli che hai superato" scorre via.
    ricominciaAvviso: 'Ripartirai dal livello 1. Vuoi continuare?',
    ricominciaSicuro: 'Sei sicuro? Questa cosa non si può annullare.',
    ricominciaResta: 'Restano il record della partita libera, le statistiche e la Sfida del giorno: si azzerano solo i livelli.',
    ricominciaConferma: 'Sì, ricomincia',
    consiglio: 'Come fare',
    hai: 'Hai {n} mosse.',
    senzaLimite: 'Nessun limite di mosse: giochi finché i pezzi entrano.',
    spiegazioni: {
      carri: 'Costruisci una strada di blocchi dal carro alla bandiera, e il carro passa.',
      crolli: 'Chiudi qualcosa: i blocchi cadono. Se cadendo chiudono altro, è un crollo.',
      spettatori: 'Fai sparire i blocchi con gli spettatori: si siedono sui gradini.',
      tessere: 'Dove fai sparire un blocco, sotto compare il mosaico. Scoprilo tutto.',
      fontane: 'Riempi le otto caselle intorno alla fontana: si accende, e quelle si svuotano.',
      mattoni: 'Chiudi una riga con un mattone: si crepa. Chiudila ancora: sparisce.',
      righe: 'Riempi nove caselle in fila, da sinistra a destra.',
      colonne: 'Riempi nove caselle una sopra l\'altra.',
      quadranti: 'Riempi un quadrante: tre caselle per tre.',
      gruppi: 'Un gruppo è una riga, una colonna o un quadrante. Vale uno qualunque.',
      celle: 'Ogni casella che sparisce conta. Una riga ne vale nove.',
      punteggio: 'Fai punti chiudendo righe, colonne e quadranti.',
      catena: 'Chiudi qualcosa quasi a ogni mossa: la Catena sale di uno ogni volta.',
      intreccio: 'Chiudi due cose insieme, per esempio una riga e una colonna, con una sola mossa.',
      intrecci: 'Chiudi due cose insieme, per esempio una riga e una colonna, con una sola mossa.',
      pulizia: 'Lascia la griglia tutta vuota.',
      sopravvivi: 'Appoggia un pezzo a ogni mossa, senza restare bloccato.',
      gradini: 'Riempi la riga più in basso: diventa un gradino. Poi tocca a quella sopra.',
    },
    consigli: {
      carri: 'Se chiudi una riga o una colonna, quel pezzo di strada sparisce. Falla passare dove c\'è più vuoto.',
      crolli: 'Prepara in basso una riga quasi piena. Poi chiudi quella sopra: i blocchi cadono nei buchi.',
      spettatori: 'Prima costruisci un gradino: senza posto, lo spettatore se ne va.',
      tessere: 'Guarda dove manca il disegno, e chiudi le righe e le colonne che passano di lì.',
      fontane: 'Lascia per ultime le caselle piccole, dove entra quasi ogni pezzo. Attento a non chiudere righe che svuotano il giro.',
      mattoni: 'Un mattone conta come pieno: la sua riga ha una casella in meno da riempire. Comincia da lì.',
      righe: 'Scegline una e finiscila, invece di riempirne tre a metà. E non lasciare buchi da una casella sola: poi serve esattamente il pezzo giusto.',
      colonne: 'I pezzi alti e stretti sono i tuoi amici. Tieni libera la colonna che stai costruendo.',
      quadranti: 'Spesso è la strada più corta: un quadrante lo riempi da tre lati invece che da uno solo.',
      gruppi: 'Non sceglierne uno in anticipo: prendi ogni volta quello che si chiude prima.',
      celle: 'Chiudere due gruppi insieme fa salire il conto in fretta: nove caselle diventano diciotto in una mossa.',
      punteggio: 'Tieni viva la Catena: con il moltiplicatore alto le stesse eliminazioni valgono il doppio.',
      catena: 'Meglio eliminare poco ma quasi a ogni mossa, che tanto ogni tre. Quando la barra della Catena cambia colore, chiudi qualcosa con la prossima mossa.',
      intreccio: 'Porta due gruppi a una casella dal completarsi, poi cerca il pezzo che li tocca entrambi. Gli incroci fra una riga e un quadrante sono il posto giusto.',
      intrecci: 'Non chiudere i gruppi appena sono pronti: lasciane due a una casella dalla fine e aspetta il pezzo che li tocca entrambi. Costa qualche mossa e ne vale la pena.',
      pulizia: 'Verso la fine conta ogni casella: non appoggiare niente che non serva a chiudere qualcosa.',
      sopravvivi: 'Non fare punti a tutti i costi: tieni la griglia sgombra, perché qui perdere significa restare senza spazio.',
      gradini: 'Lavora sulla riga segnata. Attento alle colonne: se ne chiudi una, porta via anche la casella della riga che stai costruendo.',
    },
    obiettivi: {
      carri: 'Fai passare {n} carri',
      carriUno: 'Fai passare un carro',
      crolli: 'Fai {n} crolli',
      crolliUno: 'Fai un crollo',
      spettatori: 'Fai sedere {n} spettatori',
      spettatoriUno: 'Fai sedere uno spettatore',
      tessere: 'Scopri {n} tessere del mosaico',
      tessereUno: 'Scopri una tessera del mosaico',
      fontane: 'Accendi {n} fontane',
      fontaneUno: 'Accendi la fontana',
      mattoni: 'Togli {n} vecchi mattoni',
      mattoniUno: 'Togli un vecchio mattone',
      punteggio: 'Fai {n} punti',
      gruppi: 'Chiudi {n} gruppi',
      righe: 'Chiudi {n} righe',
      colonne: 'Chiudi {n} colonne',
      quadranti: 'Chiudi {n} quadranti',
      celle: 'Elimina {n} caselle',
      catena: 'Arriva a Catena {n}',
      intreccio: 'Chiudi {n} gruppi in una mossa',
      intrecci: 'Fai {n} Intrecci',
      intrecciUno: 'Fai un Intreccio',
      gradini: 'Costruisci {n} gradini',
      gradiniUno: 'Costruisci un gradino',
      gruppiUno: 'Chiudi un gruppo',
      righeUno: 'Chiudi una riga',
      colonneUno: 'Chiudi una colonna',
      quadrantiUno: 'Chiudi un quadrante',
      pulizia: 'Svuota la griglia',
      sopravvivi: 'Resisti {n} mosse',
    },
  },
  // Le novita' delle opere (PO-058): due per opera, tre nella Piazza (PO-092), src/core/novita.js.
  novita: {
    nomi: { carro: 'Il carro', fiume: 'Il fiume', crollo: 'Il crollo', vento: 'Il vento', spettatori: 'Gli spettatori', sabbia: 'La sabbia', mosaico: 'Il mosaico', fontane: 'Le fontane', mattoni: 'I vecchi mattoni' },
    // Prima del livello, una frase per novita'. Il carro e gli spettatori li spiega gia' l'obiettivo.
    regole: {
      fiume: 'Ogni {ogni} mosse l\'acqua sale. Chiudi qualcosa e scende.',
      crollo: 'Quando chiudi qualcosa, tutti i blocchi cadono in basso.',
      vento: 'Ogni {ogni} mosse il vento sposta tutti i blocchi di una casella.',
      sabbia: 'Ogni {ogni} mosse la sabbia riempie due caselle vuote.',
      mosaico: 'Dove fai sparire un blocco, sotto compare il mosaico.',
      fontane: 'Riempi le otto caselle intorno a una fontana: quelle si svuotano.',
      mattoni: 'Per togliere un vecchio mattone devi colpirlo due volte.',
    },
    // La riga sopra la griglia durante la partita.
    cartello: {
      carro: 'Costruisci la strada dal carro alla bandiera',
      crollo: 'Chiudi qualcosa e tutti i blocchi cadono',
      mosaico: 'Fai sparire i blocchi sopra il disegno',
      fontane: 'Riempi le otto caselle intorno alla fontana',
      mattoni: 'Ogni mattone va colpito due volte',
      posti: 'Posti liberi: {n}', postiZero: 'Nessun posto: costruisci un gradino',
      fiume: 'Il fiume sale fra {n} mosse', fiumeUno: 'Il fiume sale alla prossima mossa',
      ventoDestra: 'Vento a destra fra {n} mosse', ventoDestraUno: 'Vento a destra alla prossima mossa',
      ventoSinistra: 'Vento a sinistra fra {n} mosse', ventoSinistraUno: 'Vento a sinistra alla prossima mossa',
      sabbia: 'Sabbia fra {n} mosse', sabbiaUno: 'Sabbia alla prossima mossa',
    },
    // La scritta grande, e quello che sente chi usa un lettore di schermo.
    colpi: {
      carro: 'Passa il carro!', crollo: 'Crollo!', ancora: 'Un altro crollo!', chiuso: 'Chiuso!',
      seduti: '{n} seduti!', sedutiUno: 'Uno seduto!', senzaPosto: 'Nessun posto libero!',
      sale: 'Il fiume sale!', scende: 'Il fiume scende!', vento: 'Vento!', sabbia: 'Sabbia!',
      fontana: 'Fontana accesa!', mosaico: 'Mosaico finito!',
    },
  },
  sfida: {
    titolo: 'Sfida del giorno',
    breve: 'Sfida del giorno',
    spiegazione: 'Oggi la partita parte uguale per tutti: stessa griglia, stessi primi pezzi. Poi i pezzi cambiano secondo come giochi.',
    spiegazioneMosse: 'Oggi la partita parte uguale per tutti: stessa griglia, stessi primi pezzi e {n} mosse a testa. Poi i pezzi cambiano secondo come giochi.',
    tuoRecordOggi: 'Il tuo record di oggi',
    tentativi: 'Tentativi',
    nuovoRecordOggi: 'Nuovo record di giornata!',
    storico: 'Ultimi giorni',
    riprendi: 'Riprendi la sfida',
  },
  intro: {
    uno: 'Trascina i pezzi sulla griglia. Non si possono girare.',
    due: 'Riempi una riga, una colonna o un quadrante 3x3: sparisce e fai punti. Righe, colonne e quadranti si chiamano gruppi.',
    tre: 'Hai tre pezzi alla volta. Quando li hai messi tutti, ne arrivano altri tre.',
    quattro: 'La partita finisce quando nessuno dei tuoi pezzi entra più.',
    esempio: 'quadrante chiuso',
    esempioBomba: 'nove caselle via',
  },
  guida: {
    trascina: 'Trascina i pezzi sulla griglia.',
    riempi: 'Riempi una riga, una colonna o un quadrante 3x3: sparisce.',
    home: 'Vai alla home',
    catenaTitolo: 'La Catena',
    intreccioTitolo: 'L\'Intreccio',
    tintaTitolo: 'La Tinta',
    percorsoTitolo: 'Il percorso',
    percorso: 'Il gioco vero sono i livelli: {ponte} nel Ponte, poi {torre} nella Torre, {arena} nell\'Arena e {piazza} nella Piazza. Ognuno ti dice che cosa fare e in quante mosse. A volte gli obiettivi sono due insieme. Ogni opera ha le sue sorprese: carri e fiume nel Ponte, crolli e vento nella Torre, spettatori e sabbia nell\'Arena, vecchi mattoni, mosaico e fontane nella Piazza. Ogni {attrezziOgni} livelli superati guadagni 1 gettone per usare un attrezzo: la carriola, il gessetto, il piccone o la mensola.',
    altreModalita: 'Ci sono anche la partita libera, che dura finché entra un pezzo, e la Sfida del giorno, che parte uguale per tutti.',
  },
  // Le spiegazioni date mentre si gioca, la prima volta che la cosa succede (PO-072).
  lezione: {
    bombaTitolo: 'Un pezzo con la bomba!',
    bomba: 'Quando la sua casella sparisce, spariscono anche le otto intorno.',
    intreccioTitolo: 'Hai fatto un Intreccio!',
    intreccio: 'Hai chiuso più gruppi con una mossa sola: i punti si moltiplicano.',
    tintaTitolo: 'Hai fatto una Tinta!',
    tinta: 'Un gruppo con almeno {soglia} caselle dello stesso colore vale più punti.',
    catenaTitolo: 'La Catena sale!',
    catena: 'Più è alta, più punti fai. Se per un po\' non elimini niente, scende.',
  },
  aiuto: {
    duello: 'Nel Duello si gioca in due: {n} mosse, gli stessi pezzi, vince chi fa più punti. Puoi sfidare Plinto, passare il telefono a chi ti sta vicino, o giocare per primo e mandare il link a un amico. Quando l\'amico ha giocato può mandarti un link: lo apri e vedi chi ha vinto. Il Duello non cambia i tuoi livelli, i record e i gettoni.',
    sfidaMosse: 'Dal {anno} la Sfida del giorno dura {n} mosse, uguali per tutti: conta come le usi. Le sfide di prima, nell\'archivio, non hanno un limite.',
    citta: 'Con la grafica 3D la mappa dei livelli è una città. Trascina il dito per girarci intorno, usa due dita per avvicinarti, tocca un\'opera per guardarla. Ogni 3 livelli superati nasce una casa. Mentre giochi, tocca Plinto in alto per aprire il menu. Ogni colore ha un suo simbolo del cantiere, come il casco o il martello: serve solo a riconoscerlo meglio. Se il gioco va a scatti, nelle impostazioni scegli la grafica Leggera.',
    sigla: 'Nella schermata iniziale c\'è la musica di PLINTO: parte al primo tocco e si ferma quando giochi. Se vuoi il silenzio, apri le Impostazioni e spegni la musica. I suoni del gioco restano.',
    expert: 'Finisci i {ponte} livelli del Ponte e diventi PLINTO Expert. Ricevi i galloni, e si aprono Torre, Arena e Piazza. Le giochi nell\'ordine che vuoi. I galloni li vedi nella schermata iniziale e nel tuo profilo di gioco.',
    operaCresce: 'Il Ponte, la Torre, l\'Arena e la Piazza si costruiscono mentre giochi: ogni livello superato aggiunge un pezzetto. Le linee tratteggiate mostrano quello che manca. Il disegno è in cima alla mappa dei livelli.',
    titolo: 'Come si gioca',
    intro: 'Le regole stanno tutte qui. Non ce ne sono altre nascoste: quello che leggi è tutto quello che succede.',
    baseTitolo: 'Le regole',
    muovereTitolo: 'Due modi per muovere',
    trascinare: 'Trascina il pezzo dove vuoi metterlo. Mentre lo muovi vedi in anteprima dove finirà, e se non ci sta te lo dice prima che tu lo lasci.',
    dueTocchi: 'Oppure tocca il pezzo una volta per prenderlo, poi tocca la casella dove appoggiarlo. Comodo con una mano sola.',
    // PO-038: la pausa sulla plancia finale, prima del risultato.
    fine: 'Quando la partita finisce, la griglia resta ferma un momento: così vedi i tuoi punti. Se nessun pezzo entra, sotto la griglia leggi «{scritta}». Poi arriva il risultato. Per non aspettare, tocca lo schermo.',
    tastiera: 'Si gioca anche da tastiera: Tab per scegliere il pezzo, Invio per prenderlo, le frecce per muoverti sulla griglia, Invio per appoggiarlo, Esc per annullare. Col piccone le frecce scelgono la casella e Invio la svuota. Ogni mossa viene descritta a voce ai lettori di schermo.',
    rimetti: 'Se lasci il pezzo dove non volevi, sotto la griglia compare "Rimetti a posto il pezzo": la partita torna esattamente com\'era. Funziona solo se quella mossa non ha eliminato niente e non ha chiuso la partita, e serve a correggere un tocco sbagliato, non a cambiare idea.',
    punteggioTitolo: 'Intreccio, Catena e Tinta',
    intreccio: 'Un Intreccio è chiudere due o più gruppi con una sola mossa, e moltiplica i punti di quella mossa: tre gruppi insieme valgono ×{n}. Il modo più semplice è il punto in cui una riga e una colonna si incrociano: un pezzo solo può chiuderle tutte e due.',
    catena: 'Ogni volta che elimini qualcosa la Catena sale di uno, e a ogni aumento cresce il moltiplicatore che vedi sulla barra: si parte da ×{base} e si arriva a ×{max}. Quel moltiplicatore vale su tutti i punti della mossa. Se passi {n} mosse di fila senza eliminare niente la Catena scende, e la barra te lo dice prima che succeda. Nei livelli la barra e i punti si vedono solo quando servono a vincere.',
    avanzate: 'Se superi un livello con delle mosse ancora da usare, prima del risultato fanno scoppiare quello che resta sulla griglia.',
    tinta: 'Un gruppo è fatto di nove caselle. Quando almeno {soglia} di quelle nove hanno lo stesso colore, il gruppo vale di più; con tutte e nove uguali arriva a +{massimo}%. I colori dei pezzi non li scegli, ma scegli dove appoggiarli: la maggioranza si costruisce così.',
    bombeTitolo: 'Le bombe',
    massiTitolo: 'I massi',
    massi: 'Nei livelli della Torre la griglia parte con dei massi: le caselle grigie con i segni scolpiti. Un masso conta come pieno, quindi aiuta a chiudere la riga, la colonna e il quadrante in cui si trova, ma non sparisce mai: quando il gruppo si chiude, le altre caselle se ne vanno e il masso resta dov\'è.',
    massiEccezioni: 'Non ci si può appoggiare sopra, le bombe non lo portano via e il piccone non lo toglie. Non ha colore, quindi non conta per la Tinta. E se sulla griglia restano solo massi, la griglia conta come svuotata.',
    gradiniTitolo: 'I gradini',
    gradini: 'Nell\'Arena costruisci una gradinata, dal basso verso l\'alto. Quando chiudi la riga più in basso, quella riga non sparisce: diventa un gradino di pietra e resta lì. Poi tocca alla riga subito sopra, e così via. La riga da costruire è segnata. Vinci quando hai costruito tutti i gradini richiesti e raggiunto gli altri obiettivi, se ci sono.',
    gradiniEccezioni: 'Le altre righe, se le chiudi, spariscono come sempre. Un gradino conta come pieno, quindi aiuta a chiudere le colonne, ma non sparisce mai: non ci si può appoggiare sopra, le bombe non lo portano via e il piccone non lo toglie. Un quadrante con dentro un gradino non si chiude più.',
    novitaTitolo: 'Le novità di ogni opera',
    novita: 'Ogni opera ha regole tutte sue: due nel Ponte, nella Torre e nell\'Arena, tre nella Piazza. Le incontri una alla volta, poi anche insieme. Prima di ogni livello ti dico quali ci sono.',
    carro: 'Nel Ponte devi far passare il carro. Costruisci una strada di blocchi dal carro alla bandiera: i blocchi devono toccarsi di lato. Quando la strada è finita il carro passa e quei blocchi spariscono. Poi carro e bandiera si spostano.',
    fiume: 'Ogni tanto il fiume del Ponte sale di una riga e riempie le caselle vuote. Sull\'acqua non puoi appoggiare niente, nelle sue righe il piccone non funziona, il carro non ci passa, e una riga, una colonna o un quadrante con dentro dell\'acqua non si chiude. Scende di una riga ogni volta che chiudi qualcosa o fai passare un carro.',
    crollo: 'In molti livelli della Torre, quando chiudi qualcosa tutti i blocchi cadono in fondo. Se cadendo chiudono qualcos\'altro, sparisce anche quello: è un crollo, e vale più punti. I massi non cadono, e fermano quello che hanno sopra.',
    vento: 'Nella Torre a volte soffia il vento: ogni blocco si sposta di una casella, se davanti ha posto. La scritta sopra la griglia ti dice quando arriva e da che parte va. Anche il vento può chiudere una riga per te. I massi non si spostano.',
    spettatori: 'Nell\'Arena alcuni blocchi portano uno spettatore. Quando il blocco sparisce, lo spettatore va a sedersi su un gradino. Ogni gradino ha {posti} posti: se sono tutti occupati, lo spettatore se ne va.',
    sabbia: 'Nell\'Arena ogni tanto arriva la sabbia e riempie due caselle vuote. Conta come piena e sparisce come un blocco normale. Non ha colore.',
    mosaico: 'In molti livelli della Piazza sotto la griglia c\'è un mosaico. Dove fai sparire un blocco compare la sua tessera, e non si copre più. Vinci quando hai scoperto tutto il disegno.',
    fontane: 'Nella Piazza trovi delle fontane di pietra. Riempi tutte e otto le caselle intorno a una fontana: l\'acqua parte, e quelle caselle si svuotano. Una fontana conta come piena, ma non sparisce mai: le bombe non la portano via e il piccone non la toglie.',
    mattoni: 'I vecchi mattoni sono già sulla griglia della Piazza. Contano come pieni, ma vanno colpiti due volte: la prima volta che chiudi la loro riga, colonna o quadrante si crepano, la seconda spariscono. Anche una bomba li colpisce. Il piccone li toglie con un colpo solo.',
    bombe: 'La bomba è una casella segnata dentro un pezzo, e capita ogni tanto. Appoggiata sulla griglia non fa niente: esplode quando viene eliminata insieme al suo gruppo, e allora porta via anche le otto caselle intorno.',
    bombeCatena: 'Due bombe che si toccano si innescano a vicenda: tre in fila portano via quindici caselle. Se fra l\'una e l\'altra c\'è una casella libera, non succede. Le caselle fatte saltare fanno punti e seguono la Catena.',
    bombeGrandi: 'Ogni casella fatta saltare vale {punti} punti. E le esplosioni grandi rendono di più: oltre le {soglia} caselle, ogni casella in più fa valere un {premio}% in più tutta l\'esplosione, non solo quella casella. Per questo a volte conviene aspettare il momento buono invece di usare la bomba appena arriva.',
    attrezzi: 'Gli attrezzi sono quattro: la carriola, il gessetto, il piccone e la mensola. Per usarli servono i gettoni: ne guadagni 1 ogni {ogni} livelli superati, e ne tieni al massimo {massimo}. Con ogni gettone usi un attrezzo, quello che scegli tu. Aprire il pannello per guardarli non costa niente: il gettone si spende solo quando l\'attrezzo fa davvero qualcosa.',
    attrezziSfida: 'Nella Sfida del giorno gli attrezzi non ci sono, ed è voluto: la partita parte uguale per tutti, e due punteggi ottenuti usando gli attrezzi un numero diverso di volte non sarebbero più confrontabili.',
    equitaTitolo: 'Nessuna difficoltà nascosta',
    equita: 'I pezzi che ricevi non dipendono da come stai andando: il gioco non ti manda pezzi scomodi perché stai vincendo, né pezzi comodi perché stai perdendo. Il moltiplicatore che leggi sulla barra è esattamente quello che ti verrà applicato, senza calcoli nascosti fra quello che leggi e quello che incassi. Le uniche regole che non vedi servono ad aiutarti: a inizio partita il gioco evita di darti tre pezzi che non entrano da nessuna parte, e con la griglia molto piena ti garantisce almeno un pezzo piccolo. Non ci sono vite, non c\'è tempo, non c\'è niente da comprare.',
  },
  // La scritta che compare sulla plancia quando una mossa chiude due o piu' gruppi.
  // Stessa parola delle statistiche e degli obiettivi, cosi' il giocatore la riconosce.
  plancia: {
    intreccio: 'Intreccio',
  },
  a11y: {
    riga: 'riga', righe: 'righe',
    colonna: 'colonna', colonne: 'colonne',
    quadrante: 'quadrante', quadranti: 'quadranti',
    // O5 (collaudo 1.22.0): il participio si accorda con cio' che si e' eliminato.
    eliminata: 'eliminata', eliminato: 'eliminato',
    eliminate: 'eliminate', eliminati: 'eliminati',
    piu: 'più',
    punto: 'punto',
    punti: 'punti',
    grigliaVuota: 'Griglia completamente svuotata',
    cella: 'Casella riga {r} colonna {c}',
    cellaLibera: 'libera',
    cellaOccupata: 'occupata',
    cellaMasso: 'masso',
    cellaGradino: 'gradino',
    cellaAcqua: 'acqua',
    cellaSabbia: 'sabbia',
    cellaSpettatore: 'occupata, con uno spettatore',
    cellaFontana: 'fontana',
    cellaMattone: 'mattone',
    cellaCrepato: 'mattone crepato',
    pezzoSpettatore: 'con uno spettatore',
    partenza: 'qui parte il carro',
    arrivo: 'qui arriva il carro',
    gradinoPosato: 'un gradino costruito',
    gradiniPosati: '{quanti} gradini costruiti',
    istruzioni: 'Usa Tab per scegliere un pezzo, Invio per prenderlo, le frecce per muoverti sulla griglia e Invio per appoggiarlo. Esc annulla.',
  },
  varie: {
    licenzeTesto: 'Grafica, suoni e testi sono realizzati per questo progetto. Nessun font esterno, nessuna risorsa caricata da domini di terze parti.',
    donazioneNonAttiva: 'Il link di donazione non è ancora stato configurato.',
    pezzo: 'Pezzo {n}, {celle} caselle',
    pezzoMorto: 'non entra più sulla griglia',
  },
  errore: {
    titolo: 'Qualcosa si è rotto',
    testo: 'Il gioco si è fermato per un errore. Non è colpa tua e non hai perso niente.',
    ricarica: 'Ricarica il gioco',
    dati: 'Record, statistiche e livelli superati sono al sicuro: restano sul tuo dispositivo.',
  },
  installa: {
    azione: 'Installa sul telefono',
    play: 'Scarica da Google Play',
    voce: 'Scarica l\'app',
    // Su iPhone e iPad. Le parole fra virgolette sono quelle di iOS 26, lette nel simulatore.
    voceApple: 'Installa l\'app',
    comeTitolo: 'Come si installa',
    passo1: 'Tocca Condividi: è il quadrato con la freccia in su. Se non lo vedi, tocca prima «…».',
    passo2: 'Scegli «Aggiungi alla schermata Home». Se non la vedi, scorri in basso o tocca «Visualizza altro».',
    passo3: 'Tocca «Aggiungi». PLINTO si apre come un\'app, a schermo intero e anche senza connessione.',
    portaTitolo: 'Porta i tuoi progressi',
    porta: 'L\'app parte da zero: non vede i livelli che hai superato qui. Copia i progressi adesso. Poi apri l\'app e tocca «Ho già giocato nel browser».',
    copia: 'Copia i progressi',
    copiato: 'Copiati. Adesso installa l\'app.',
    nonCopiato: 'Non si riesce a copiare. Prova da Impostazioni, alla voce Salvataggio.',
    link: 'Ho già giocato nel browser',
    riprendiTitolo: 'Riprendi da dove eri',
    riprendi1: 'Apri PLINTO nel browser, tocca «Installa l\'app» e poi «Copia i progressi».',
    riprendi2: 'Torna qui e tocca «Incolla i progressi». Se il telefono chiede il permesso, tocca «Consenti».',
    incolla: 'Incolla i progressi',
    nonTrovati: 'Non trovo i tuoi progressi. Copiali di nuovo dal browser e riprova, oppure incollali qui sotto.',
  },
  // PO-008: la domanda prima di perdere una partita lasciata a meta' (collaudo 1.21.9).
  // Ogni pulsante dice CHE COSA fa: la prima versione diceva «se continui la perdi» con un
  // pulsante «Continua», e il proprietario l'ha trovata poco chiara (17 ottobre 2026).
  conferma: {
    livelloTitolo: 'Il livello {n} è a metà.',
    risultatoTitolo: 'Non hai ancora mandato il risultato.',
    risultatoTesto: 'Se rigiochi adesso, questa partita si perde e il tuo amico non sa com\'è finita.',
    risultatoTorna: 'Torna al risultato',
    livelloTesto: 'Se giochi il livello {altro}, perdi le mosse fatte nel livello {n}.',
    riprendiLivello: 'Riprendi il livello {n}',
    giocaLivello: 'Gioca il livello {altro}',
    riprovaTitolo: 'Vuoi ricominciare il livello {n}?',
    riprovaProva: 'Vuoi ricominciare la prova?',
    riprovaTesto: 'Le mosse che hai fatto finora si perdono.',
    riprovaSi: 'Sì, ricomincia da capo',
    sfidaTitolo: 'La sfida del {giorno} è a metà.',
    sfidaTesto: 'Se apri {nuova}, perdi le mosse fatte nella sfida del {giorno}.',
    riprendiSfida: 'Riprendi la sfida del {giorno}',
    apri: 'Apri {nuova}',
    sfidaOggi: 'la sfida di oggi',
    sfidaDel: 'la sfida del {giorno}',
    // H1 (collaudo 1.21.11): «Nuova partita libera» con una libera a meta'.
    liberaTitolo: 'La partita libera è a metà.',
    liberaTesto: 'Se inizi una nuova partita, perdi le mosse fatte in quella a metà.',
    riprendiLibera: 'Riprendi la partita',
    nuovaLibera: 'Nuova partita',
  },
  // O1 (collaudo 1.22.0, decisione del PO del 3 novembre 2026): l'opera nuova si annuncia una
  // volta sola a chi puo' gia' giocarla. Dalla PO-093 il primo annuncio e' quello del titolo
  // (`expert`), che dice tutte le opere aperte in quel momento. Il titolo
  // e' il nome dell'opera (opere.torre); il pulsante e' quello della festa del Ponte
  // (trionfo.vai.torre). «cento» e' scritto in lettere come in trionfo.aperta.torre: lo
  // tiene allineato al numero vero dei livelli della Torre tests/avviso-torre.test.js.
  avvisoOpera: {
    testi: {
      torre: 'La Torre è aperta: altri cento livelli e regole nuove: i massi, il crollo e il vento.',
      arena: 'L\'Arena è aperta: altri cento livelli e regole nuove: i gradini, gli spettatori e la sabbia.',
      piazza: 'La Piazza è aperta: altri cento livelli e regole nuove: i vecchi mattoni, il mosaico e le fontane.',
    },
    nonOra: 'Non ora',
  },
  comune: {
    /* «Chiudi» non diceva CHE COSA chiude: il menu o il gioco? Segnalato da un tester.
       In un menu sospeso sopra la partita l'ambiguita' pesa, perche' la voce sotto
       («Torna ai livelli») una destinazione la dichiara, e il contrasto rende la prima
       ancora piu' muta. Adesso dice dove porta. */
    tornaAllaPartita: 'Torna alla partita',
    indietro: 'Indietro',
    si: 'Sì',
    no: 'No',
    // Usata da TUTTE le conferme in due passi: una sola stringa, cosi' non possono
    // divergere fra una schermata e l'altra.
    passoConferma: 'Conferma {n} di 2',
  },
};
