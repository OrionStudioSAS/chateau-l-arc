/** Médiathèque du back-office : ce que partagent l'écran, la fenêtre de choix et le serveur. */

export type TypeMedia = "image" | "document" | "video";

export type Media = {
  /** « site:… » : fichier du site ou d'une fiche, protégé. */
  id: string;
  type: TypeMedia;
  /** Adresse d'origine, à copier dans un lien. */
  src: string;
  /** Petite version pour la grille ; null pour un document. */
  vignette: string | null;
  /** Version à reprendre dans une page ou un article (allégée si l'original est lourd). */
  copie: string;
  nom: string;
  /** Description de l'image. */
  alt: string;
  w: number;
  h: number;
  /** En octets ; 0 : inconnu. */
  poids: number;
  categorie: string;
  /** Endroits du site qui l'utilisent (« Accueil · Bannière »). */
  usages: string[];
  protege: boolean;
  /** Date d'ajout (ISO) d'un fichier de la médiathèque. */
  ajoute: string | null;
};

/** Fichier ajouté depuis la Médiathèque, tel qu'enregistré dans contenu/mediatheque.json. */
export type FicheMedia = Pick<Media, "id" | "src" | "vignette" | "nom" | "alt" | "w" | "h" | "poids"> & {
  type: "image" | "document";
  ajoute: string;
};

/** Fichier déjà déposé (cf. `deposerFichier`), prêt à rejoindre la médiathèque. */
export type AjoutMedia = {
  nom: string;
  depose: string;
  extension: string;
  taille: number;
  /** Images seulement. */
  image: { vignette: { depose: string; extension: string }; largeur: number; hauteur: number } | null;
};

export const CATEGORIE_AJOUTS = "Ajouts du back-office";
export const LONGUEUR_MAX_NOM = 120;
export const LONGUEUR_MAX_ALT = 160;
export const MEDIAS_MAX = 500;
/** Fichiers enregistrés ensemble : un seul commit par lot. */
export const TAILLE_LOT = 12;

export const extensionMedia = (media: Pick<Media, "src">) => media.src.split(".").pop()!.toUpperCase();

/** « cms-1934-094-1794838444984-0.jpg » → « 1934 094 » : nom lisible d'un fichier. */
export function nomLisible(fichier: string): string {
  const nom = fichier
    .split("/")
    .pop()!
    .replace(/\.[^.]+$/, "")
    .replace(/^cms-/, "")
    .replace(/-\d{13}(-\d+)?(-1600)?$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return nom.charAt(0).toUpperCase() + nom.slice(1);
}

const normaliser = (texte: string) =>
  texte.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[-_]/g, " ");

/** Recherche sans accents, dans le nom, la description, la catégorie, le fichier et les usages. */
export const correspond = (media: Media, recherche: string) =>
  normaliser([media.nom, media.alt, media.categorie, media.src, ...media.usages].join(" ")).includes(normaliser(recherche.trim()));
