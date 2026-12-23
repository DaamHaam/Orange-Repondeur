import { useState } from 'react';
import { BANDEAU, DONNEES_DE_TEST } from '../constants/index.jsx';

const CLE_MASQUE = `bandeauMasque:${BANDEAU.jusquau}`;

const estEncoreAffiche = () => {
  if (!BANDEAU.texte || !BANDEAU.jusquau) return false;
  const aujourdhui = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  return aujourdhui <= BANDEAU.jusquau;
};

const lireMasque = () => {
  try {
    return window.localStorage.getItem(CLE_MASQUE) === '1';
  } catch {
    return false;
  }
};

const Bandeau = ({ type }) => {
  const [masque, setMasque] = useState(lireMasque);
  const afficherTest = type === 'test' && DONNEES_DE_TEST;
  const afficherInfo = type === 'info' && estEncoreAffiche() && !masque;

  const fermer = () => {
    setMasque(true);
    try {
      window.localStorage.setItem(CLE_MASQUE, '1');
    } catch {
      // stockage indisponible : le bandeau reviendra au prochain chargement
    }
  };

  if (!afficherTest && !afficherInfo) return null;

  return (
    <div className={`bandeaux bandeaux-${type}`}>
      {afficherTest ? (
        <p className="bandeau bandeau-test" role="status">
          Version bêta : messages de la copie de test (script Google), pas les vrais messages.
        </p>
      ) : null}
      {afficherInfo ? (
        <p className="bandeau" role="status">
          <span>{BANDEAU.texte}</span>
          <button type="button" className="bandeau-fermer" onClick={fermer} aria-label="Fermer le message">
            ×
          </button>
        </p>
      ) : null}
    </div>
  );
};

export default Bandeau;
