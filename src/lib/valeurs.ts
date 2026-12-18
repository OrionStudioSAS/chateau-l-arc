/**
 * Prix automatiques dans les textes du site : écrit entre accolades dans un
 * texte de Pages (ou de l'interface), le nom d'un tarif est remplacé par son
 * prix tiré de la grille du back-office : « {Voiturette 18 trous} » → « 42 € ».
 * Les noms disponibles sont ceux de valeursTarifs (lib/tarifs) ; un nom
 * inconnu reste affiché tel quel, pour se voir.
 *
 * Module sans dépendance serveur : partagé avec le navigateur.
 */

export type Valeurs = Record<string, string>;

/** Nom de valeur sans casse, accents, tirets ni espaces doubles : « 9 trous · Basse saison » = « 9 trous basse saison ». */
export const cleValeur = (nom: string) =>
  nom
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[·•–—−_\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function remplacerValeurs(texte: string, valeurs: Valeurs): string {
  if (!texte.includes("{")) return texte;
  return texte.replace(/\{([^{}\n]{1,80})\}/g, (tel, nom: string) => valeurs[cleValeur(nom)] ?? tel);
}

/** Repères remplacés ailleurs (confirmation de la page Contact) : pas des prix. */
const AUTRES_REPERES = new Set(["prenom", "equipe", "email", "formule"]);

/** Tous les textes d'une valeur de constants.ts (texte, liste ou objets). */
const textesDe = (valeur: unknown): string[] =>
  typeof valeur === "string"
    ? [valeur]
    : Array.isArray(valeur)
      ? valeur.flatMap(textesDe)
      : valeur && typeof valeur === "object"
        ? Object.values(valeur).flatMap(textesDe)
        : [];

/** Prix automatiques de ces textes qui ne correspondent à aucun tarif (« {Voiturette 18T} »). */
export function valeursInconnues(textes: unknown, valeurs: Valeurs): string[] {
  const noms = textesDe(textes).flatMap((texte) => [...texte.matchAll(/\{([^{}\n]{1,80})\}/g)].map((m) => m[1]));
  return [...new Set(noms.filter((nom) => !(cleValeur(nom) in valeurs) && !AUTRES_REPERES.has(cleValeur(nom))))];
}

/** Phrase d'avertissement pour le back-office, ou "" si tout est trouvé. */
export const avertissementValeurs = (inconnues: string[]) =>
  inconnues.length
    ? ` Attention : ${inconnues.map((n) => `{${n}}`).join(", ")} ne correspond à aucun tarif (intitulé changé dans Tarifs ?) et reste affiché tel quel.`
    : "";

const memoire = new WeakMap<object, Map<string, unknown>>();

/** Constantes du site avec leurs prix automatiques remplacés (tableaux et objets compris). */
export function avecValeurs<T extends object>(constantes: T, valeurs: Valeurs): T {
  const signature = JSON.stringify(valeurs);
  const parConstantes = memoire.get(constantes) ?? new Map<string, unknown>();
  memoire.set(constantes, parConstantes);
  const deja = parConstantes.get(signature);
  if (deja) return deja as T;

  const remplacer = (valeur: unknown): unknown =>
    typeof valeur === "string"
      ? remplacerValeurs(valeur, valeurs)
      : Array.isArray(valeur)
        ? valeur.map(remplacer)
        : valeur && typeof valeur === "object"
          ? Object.fromEntries(Object.entries(valeur).map(([cle, v]) => [cle, remplacer(v)]))
          : valeur;
  const resultat = Object.fromEntries(Object.entries(constantes).map(([cle, v]) => [cle, remplacer(v)])) as T;
  parConstantes.set(signature, resultat);
  return resultat;
}
