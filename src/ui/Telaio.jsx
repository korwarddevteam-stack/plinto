import { Scena, SCENE_DELLE_OPERE } from './Scena.jsx';
import { Grafica3D } from './tre/supporto.js';

/**
 * La radice di ogni schermata: il contenitore di sempre (`pl-app`) con dietro il mondo
 * dell'opera, cioe' la sua scena scurita e i suoi colori (`pl-mondo--<opera>` in
 * src/styles/mondi.css).
 *
 * Sta qui e non in ogni schermata perche' le schermate sono sedici, e quella dimenticata
 * resterebbe col fondo vecchio senza che nessuno se ne accorga.
 *
 * `conOpera`: nel gioco si vedono anche le parti gia' costruite; nella home e nella mappa,
 * che l'opera la mostrano in primo piano, dietro resta il solo paesaggio.
 *
 * `tre`: la grafica e' in 3D (PO-054). Lo dice da qui a tutte le schermate, e chi ha una
 * scena in 3D la mette sopra a questo fondale, che si vede solo finche' il 3D si prepara.
 */
export function Telaio({ opera, superati, totale, conOpera = true, tre = false, children }) {
  return (
    <div className={`pl-app${SCENE_DELLE_OPERE ? ` pl-mondo pl-mondo--${opera}` : ''}${tre ? ' pl-tre' : ''}`}>
      <Scena opera={opera} superati={conOpera ? superati : 0} totale={totale} uso="fondale" animazioni={false} />
      <Grafica3D.Provider value={tre}>{children}</Grafica3D.Provider>
    </div>
  );
}
