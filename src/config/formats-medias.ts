/**
 * Formats conseillés des images et des vidéos, affichés dans le back-office à
 * côté de chaque champ. Les dimensions viennent de la taille réelle des zones
 * sur le site (mobile, ordinateur, grand écran), doublée pour les écrans nets.
 * À revoir si la mise en page d'une section change.
 */
export type FormatImage = {
  largeur: number;
  hauteur: number;
  /** Ce que le site coupe ou montre : à savoir avant de choisir la photo. */
  conseil?: string;
};

const BANNIERE: FormatImage = {
  largeur: 2400,
  hauteur: 1350,
  conseil: "Sujet au centre : les côtés sont coupés sur mobile, le haut et le bas sur ordinateur.",
};
const QUATRE_TIERS: FormatImage = { largeur: 1600, hauteur: 1200 };
const CINQ_QUARTS: FormatImage = { largeur: 1500, hauteur: 1200 };

/**
 * Par constante de constants.ts ; « NOM.0 » précise un élément de liste qui n'a
 * pas la même forme que les autres.
 */
const formatsImages: Record<string, FormatImage> = {
  BANNER_IMAGE: BANNIERE,
  PARCOURS_PAGE_BANNIERE_IMAGE: BANNIERE,
  HISTOIRE_BANNIERE_IMAGE: BANNIERE,
  COMPETITIONS_PAGE_BANNIERE_IMAGE: BANNIERE,
  JOURNAL_BANNIERE_IMAGE: BANNIERE,
  ACTUALITES_BANNIERE_IMAGE: BANNIERE,
  TARIFS_PAGE_BANNIERE_IMAGE: BANNIERE,
  ACADEMIE_BANNIERE_IMAGE: BANNIERE,
  FAQ_IMAGE: BANNIERE,
  CONTACT_IMAGE: BANNIERE,
  ADHESION_IMAGE: { ...BANNIERE, conseil: "Affichée en bande très large sur ordinateur, derrière un voile sombre : sujet au centre." },
  PRESENTATION_VIGNETTES: { largeur: 560, hauteur: 280, conseil: "Petite vignette, visible sur ordinateur seulement." },
  PROFITER_CARTES: { largeur: 1200, hauteur: 750 },
  PARCOURS_IMAGE: CINQ_QUARTS,
  ART_DE_VIVRE_CARTES: { largeur: 1600, hauteur: 800, conseil: "Sujet au centre : la carte est en hauteur sur mobile." },
  "ART_DE_VIVRE_CARTES.0": { largeur: 1600, hauteur: 1000, conseil: "Sujet au centre : la carte est en hauteur sur mobile." },
  PARTENAIRES_LISTE: { largeur: 400, hauteur: 400, conseil: "Logo montré en entier, sur fond blanc." },
  PARCOURS_PRESENTATION_PHOTOS: { largeur: 1200, hauteur: 800, conseil: "Carrée sur mobile : sujet au centre." },
  "PARCOURS_PRESENTATION_PHOTOS.0": { largeur: 1200, hauteur: 1600, conseil: "En hauteur sur ordinateur, en largeur sur mobile : sujet au centre." },
  FRISE_CHAPITRES: QUATRE_TIERS,
  DOMAINE_CARTES: QUATRE_TIERS,
  VENIR_IMAGE: QUATRE_TIERS,
  AVANTAGES_IMAGE: QUATRE_TIERS,
  CONTACT_VENIR_IMAGE: QUATRE_TIERS,
  ACADEMIE_JUNIORS_IMAGE: { largeur: 1200, hauteur: 1200 },
  ACADEMIE_PRESTIGE_IMAGE: { largeur: 1200, hauteur: 1600 },
  ACADEMIE_STAGES_IMAGE: CINQ_QUARTS,
  ACADEMIE_ENSEIGNANTS: { largeur: 400, hauteur: 400, conseil: "Portrait, visage au centre." },
};

/** Format conseillé d'un champ de l'éditeur visuel (« NOM », et le rang dans une liste). */
export const formatImage = (nom: string, rang?: number): FormatImage | undefined =>
  formatsImages[`${nom}.${rang}`] ?? formatsImages[nom];

/** Images des autres rubriques du back-office. */
export const FORMAT_POPUP: FormatImage = { largeur: 1600, hauteur: 1067 };
export const FORMAT_AFFICHE: FormatImage = { largeur: 1130, hauteur: 1600 };
export const FORMAT_ACTUALITE: FormatImage = { largeur: 1600, hauteur: 960 };
export const FORMAT_ARTICLE: FormatImage = { largeur: 1600, hauteur: 900 };

const RAPPORTS: [string, number][] = [
  ["2:1", 2], ["16:9", 16 / 9], ["5:3", 5 / 3], ["16:10", 1.6], ["3:2", 1.5], ["4:3", 4 / 3], ["5:4", 1.25],
  ["3:4", 0.75], ["A4", 1 / Math.SQRT2],
];

/** « 1600 × 1200 px, paysage (4:3) ». */
export function texteFormat({ largeur, hauteur }: FormatImage): string {
  const dimensions = `${largeur} × ${hauteur} px`;
  if (largeur === hauteur) return `${dimensions}, carré`;
  const rapport = RAPPORTS.find(([, valeur]) => Math.abs(valeur - largeur / hauteur) < 0.01)?.[0];
  return `${dimensions}, ${largeur > hauteur ? "paysage" : "portrait"}${rapport ? ` (${rapport})` : ""}`;
}

export const FORMATS_FICHIER_IMAGE = "JPEG, PNG ou WebP, allégée automatiquement";

/** Avertissement sur une image choisie trop petite ou d'une autre forme, sinon null. */
export function ecartFormat(image: { largeur: number; hauteur: number }, format: FormatImage): string | null {
  // Les dimensions conseillées sont doublées : sous la moitié, l'image est agrandie à l'écran.
  if (image.largeur < format.largeur / 2 || image.hauteur < format.hauteur / 2) {
    return "Image plus petite que conseillé : elle risque d'être floue.";
  }
  const ecart = image.largeur / image.hauteur / (format.largeur / format.hauteur);
  return ecart > 1.4 || ecart < 1 / 1.4 ? "Forme différente du format conseillé : une partie de l'image sera coupée." : null;
}

/** Champs qui portent une vidéo YouTube : constante « …_VIDEO », ou clé « video » d'une liste. */
export const estChampVideo = (nom: string, cle?: string | null) =>
  cle ? cle === "video" : /_VIDEO$|^VIDEO_YOUTUBE_ID$/.test(nom);
export const FORMAT_VIDEO = "Vidéo YouTube en paysage 16:9, 1920 × 1080 px (Full HD), publique ou non répertoriée.";
