import type { CleRepere } from "@/lib/reperes";

export type Trou = {
  numero: number;
  par: number;
  hcp: number;
  /** Distances en mètres, par repère de départ ; null : pas de départ de cette couleur sur ce trou. */
  distances: Record<CleRepere, number | null>;
  description: string;
  conseilDuPro?: string;
  /** Position de la pastille sur map.png, en % de l'image. */
  position: { x: number; y: number };
  /** Identifiant de la vidéo YouTube fournie pour ce trou. */
  videoYoutubeId: string;
};

/**
 * Carte de score du club : pars, handicaps, distances et descriptions repris
 * des fiches « Trou par trou » de l'ancien site (décembre 2026). Les totaux
 * retombent sur les longueurs officielles : blanc 5 817 m, jaune 5 287 m,
 * bleu 4 993 m, rouge 4 420 m, violet 4 901 m. Les départs orange n'existent
 * que sur les trous 1 à 9 (1 320 m).
 */
export const TROUS: Trou[] = [
  {
    numero: 1,
    videoYoutubeId: "t-nUT2nJ-Oc",
    par: 5,
    hcp: 15,
    distances: { blanc: 546, jaune: 470, bleu: 458, rouge: 383, violet: 383, orange: 240 },
    description:
      "Nous commençons par un long par 5 donnant sur la Sainte-Victoire, avec de nombreux bunkers. Idéal pour débuter votre partie.",
    conseilDuPro:
      "Jouez à droite des bunkers de fairway, le deuxième coup s'ouvre naturellement vers le green.",
    position: { x: 79.8, y: 35.8 },
  },
  {
    numero: 2,
    videoYoutubeId: "HUVRhyXntSI",
    par: 4,
    hcp: 10,
    distances: { blanc: 366, jaune: 321, bleu: 315, rouge: 278, violet: 315, orange: 120 },
    description:
      "Un par 4 en légère montée, parsemé de buttes et de bunkers, longeant une haie de mûriers-platanes.",
    position: { x: 79.2, y: 43.8 },
  },
  {
    numero: 3,
    videoYoutubeId: "C5VbGSh3RUc",
    par: 3,
    hcp: 16,
    distances: { blanc: 151, jaune: 119, bleu: 113, rouge: 109, violet: 113, orange: 80 },
    description:
      "Ce par 3, doté d'un grand green et défendu par de nombreux bunkers, propose une belle vue sur le Château l'Arc.",
    position: { x: 67.7, y: 43.1 },
  },
  {
    numero: 4,
    videoYoutubeId: "lfU7b3PpZJg",
    par: 4,
    hcp: 5,
    distances: { blanc: 358, jaune: 346, bleu: 264, rouge: 253, violet: 264, orange: 135 },
    description:
      "Un par 4 assez difficile, avec de nombreux pins, chênes et genêts aux senteurs provençales. Un grand green à deux plateaux vous y attend.",
    position: { x: 51.7, y: 56.8 },
  },
  {
    numero: 5,
    videoYoutubeId: "XMC7NVNznv8",
    par: 4,
    hcp: 4,
    distances: { blanc: 397, jaune: 326, bleu: 315, rouge: 254, violet: 315, orange: 150 },
    description:
      "Ce par 4 en dogleg gauche, avec une forte montée, est entouré de pinède. Attention, ce trou est un des plus difficiles du parcours.",
    position: { x: 29.4, y: 34.9 },
  },
  {
    numero: 6,
    videoYoutubeId: "EnF5CDGqUhc",
    par: 4,
    hcp: 18,
    distances: { blanc: 297, jaune: 274, bleu: 249, rouge: 230, violet: 249, orange: 135 },
    description:
      "Un départ en hauteur pour ce par 4, avec une vue panoramique sur les collines provençales. Vous apercevrez au loin le mont Olympe, qui culmine à 819 m.",
    position: { x: 17.7, y: 22.6 },
  },
  {
    numero: 7,
    videoYoutubeId: "3lOCbNPGRxs",
    par: 4,
    hcp: 13,
    distances: { blanc: 388, jaune: 382, bleu: 352, rouge: 322, violet: 352, orange: 220 },
    description:
      "Par 4 en descente dans la vallée, entouré de pins et de murs de pierres sèches. Aucun risque sur ce trou.",
    position: { x: 28.5, y: 14.4 },
  },
  {
    numero: 8,
    videoYoutubeId: "NerKO-rIUhk",
    par: 3,
    hcp: 17,
    distances: { blanc: 153, jaune: 128, bleu: 118, rouge: 99, violet: 118, orange: 70 },
    description:
      "Par 3 assez court : les départs sont surélevés et le green, en pente, est positionné au milieu de vieux murs en pierres.",
    position: { x: 37.8, y: 9.0 },
  },
  {
    numero: 9,
    videoYoutubeId: "AGJdI-XN2AQ",
    par: 4,
    hcp: 6,
    distances: { blanc: 361, jaune: 352, bleu: 339, rouge: 287, violet: 339, orange: 170 },
    description:
      "Un léger dogleg gauche pour ce par 4 qui longe de grands chênes, avec une vue panoramique sur la Sainte-Victoire et le lac de green. En étant attentif, vous apercevrez le moulin du Cengle.",
    position: { x: 50.7, y: 15.5 },
  },
  {
    numero: 10,
    videoYoutubeId: "EEnTKkZaA18",
    par: 3,
    hcp: 14,
    distances: { blanc: 157, jaune: 107, bleu: 101, rouge: 94, violet: 101, orange: null },
    description:
      "Par 3 aux abords du Château l'Arc, entouré de pins de plus de 300 ans. Au départ, vous apercevrez le hameau du château et son ancienne chapelle. Attention au green en descente.",
    position: { x: 48.7, y: 34.1 },
  },
  {
    numero: 11,
    videoYoutubeId: "r-BsA0Dx4Is",
    par: 4,
    hcp: 8,
    distances: { blanc: 324, jaune: 312, bleu: 304, rouge: 263, violet: 304, orange: null },
    description:
      "Ce par 4 assez étroit et bordé de pins se termine sur un green en pente entouré de buttes.",
    position: { x: 41.9, y: 44.9 },
  },
  {
    numero: 12,
    videoYoutubeId: "YOIC04HLOLk",
    par: 4,
    hcp: 2,
    distances: { blanc: 303, jaune: 274, bleu: 264, rouge: 228, violet: 264, orange: null },
    description:
      "Un par 4 très difficile pour débuter l'Amen Corner du Château l'Arc Golf Club. Vous serez entouré de pins et de chênes, avec un important dévers sur la gauche du fairway, pour finir sur un green à plateau bien défendu.",
    position: { x: 34.5, y: 83.8 },
  },
  {
    numero: 13,
    videoYoutubeId: "2rx7I3LykMU",
    par: 4,
    hcp: 1,
    distances: { blanc: 324, jaune: 300, bleu: 294, rouge: 268, violet: 294, orange: null },
    description:
      "Un dogleg gauche pour ce par 4, accompagné d'un dénivelé important, en plein massif forestier.",
    position: { x: 31.9, y: 71.8 },
  },
  {
    numero: 14,
    videoYoutubeId: "TEZdM6T2Q9A",
    par: 3,
    hcp: 11,
    distances: { blanc: 189, jaune: 176, bleu: 156, rouge: 126, violet: 146, orange: null },
    description:
      "Le par 3 signature et la fin de l'Amen Corner. Vous aurez de la distance, un green à fortes pentes et une vue imprenable sur la Sainte-Victoire au-dessus des arbres. Un plaisir pour les yeux.",
    position: { x: 31.3, y: 63.7 },
  },
  {
    numero: 15,
    videoYoutubeId: "8ylbyR_rzsQ",
    par: 4,
    hcp: 7,
    distances: { blanc: 361, jaune: 343, bleu: 336, rouge: 287, violet: 336, orange: null },
    description:
      "De nombreux pins parasols et un départ en hauteur agrémentent ce par 4 en dogleg droit.",
    position: { x: 48.1, y: 76.6 },
  },
  {
    numero: 16,
    videoYoutubeId: "6uvBnRj29HM",
    par: 4,
    hcp: 9,
    distances: { blanc: 268, jaune: 255, bleu: 237, rouge: 196, violet: 237, orange: null },
    description:
      "Un par 4 assez étroit, en dogleg gauche au milieu des arbres. Un green en pente à double plateau, à l'arrière d'une pièce d'eau. Attention à la position du drapeau.",
    position: { x: 47.4, y: 84.4 },
  },
  {
    numero: 17,
    videoYoutubeId: "zcBpWoW5jFc",
    par: 4,
    hcp: 3,
    distances: { blanc: 358, jaune: 310, bleu: 293, rouge: 265, violet: 293, orange: null },
    description:
      "Par 4 avec une montée importante au second coup, ainsi qu'un obstacle d'eau frontal. Le green, en hauteur, est entouré d'arbres et de buttes.",
    position: { x: 36.7, y: 36.5 },
  },
  {
    numero: 18,
    videoYoutubeId: "NflcvVfp7LM",
    par: 5,
    hcp: 12,
    distances: { blanc: 516, jaune: 492, bleu: 485, rouge: 478, violet: 478, orange: null },
    description:
      "Pour terminer, profitez de ce par 5 qui offre une vue à couper le souffle sur la Sainte-Victoire. Au loin, en contrebas, vous apercevrez le green, entouré en grande partie par l'eau du lac.",
    position: { x: 41.2, y: 22.3 },
  },
];
