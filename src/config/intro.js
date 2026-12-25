/**
 * Le frasi delle regole, contate una volta sola.
 *
 * Stanno qui, in un modulo senza JSX, perche' il loro NUMERO lo verificano script che pilotano
 * un browser e girano in Node, dove un .jsx non si importa. Scritto a mano in tre posti, ne
 * avevo aggiornati due, e il terzo ha fatto fallire la pubblicazione. Aggiungere una regola
 * vuol dire una voce qui e la sua traduzione.
 */

/** Le regole di base in «Come si gioca» (`intro.*`). */
export const REGOLE_INTRO = ['uno', 'due', 'tre', 'quattro'];

/** Le due frasi del primo avvio (`guida.*`): il resto si impara giocando (PO-072). */
export const REGOLE_GUIDA = ['trascina', 'riempi'];

/**
 * Le cose che si spiegano la prima volta che SUCCEDONO, invece che prima di giocare: la bomba
 * non si puo' dedurre, Intreccio, Tinta e Catena si', ma nessuno le indovinava.
 * L'ordine conta quando ne succedono due insieme: prima quella che si puo' subire.
 */
export const LEZIONI = ['bomba', 'intreccio', 'tinta', 'catena'];
