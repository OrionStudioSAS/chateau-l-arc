/**
 * Grille tarifaire du club. Les prix vivent dans contenu/tarifs.json, modifiés
 * depuis le back-office (rubrique « Tarifs ») et lus par getGrilleTarifs()
 * (lib/api/content) : un prix changé est à jour partout sur le site.
 */

export type CleSaison = "haute" | "basse";

/** Une ligne de prix (TTC, en euros). */
export type LigneTarif = { id: string; libelle: string; detail: string | null; prix: number };

export type GreenFee = LigneTarif & { saison: CleSaison | null; miseEnAvant: boolean };
export type Carnet = LigneTarif & { parties: number };
/** `prix` : visiteurs ; `membres` : prix membre, ou null s'il n'y en a pas. */
export type Location = LigneTarif & { membres: number | null; groupe: "location" | "practice" };
export type Abonnement = LigneTarif & { miseEnAvant: boolean };

export type GrilleTarifs = {
  /** Bornes de la haute saison, « MM-JJ » ; la basse saison couvre le reste de l'année. */
  saisons: { hauteDebut: string; hauteFin: string };
  /** Remise en paiement comptant (0,05 = 5 %) et sa date limite, « JJ/MM ». */
  remiseComptant: { taux: number; jusquau: string };
  greenFees: GreenFee[];
  carnets: Carnet[];
  locations: Location[];
  abonnements: Abonnement[];
};

const versJJMM = (mmjj: string) => mmjj.split("-").reverse().join("/");

/** « MM-JJ » décalé d'un jour (bornes de la basse saison). */
function decaler(mmjj: string, jours: number): string {
  const [m, j] = mmjj.split("-").map(Number);
  const date = new Date(Date.UTC(2001, m - 1, j + jours));
  return `${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** « 16 avril » (« 1er mai ») en français, « 16 April » ailleurs. */
const enLettres = (mmjj: string, locale: string) => {
  const [m, j] = mmjj.split("-").map(Number);
  const texte = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2001, m - 1, j)),
  );
  return locale.startsWith("fr") ? texte.replace(/^1 /, "1er ") : texte;
};

/**
 * Libellés des saisons, au format affiché sur le site (dans la langue de la
 * page si `tr` et `locale` sont fournis).
 */
export function saisonsDe(
  grille: GrilleTarifs,
  tr: (francais: string) => string = (x) => x,
  locale = "fr-FR",
) {
  const { hauteDebut, hauteFin } = grille.saisons;
  const basseDebut = decaler(hauteFin, 1);
  const basseFin = decaler(hauteDebut, -1);
  const periode = (debut: string, fin: string) =>
    `${tr("Du")} ${enLettres(debut, locale)} ${tr("au")} ${enLettres(fin, locale)}.`;
  return {
    haute: {
      libelle: tr("Haute saison"),
      periode: `${versJJMM(hauteDebut)} – ${versJJMM(hauteFin)}`,
      detail: periode(hauteDebut, hauteFin),
    },
    basse: {
      libelle: tr("Basse saison"),
      periode: `${versJJMM(basseDebut)} – ${versJJMM(basseFin)}`,
      detail: periode(basseDebut, basseFin),
    },
  } as const;
}

export type Saisons = ReturnType<typeof saisonsDe>;

/**
 * Prix du green fee standard (« 9 trous », « 18 trous », pas « fin de
 * journée » ni « moins de 26 ans ») pour une saison : la ligne rattachée à
 * cette saison dans le back-office, sinon celle qui n'en a pas.
 */
export function prixGreenFee(grille: GrilleTarifs, trous: 9 | 18, saison: CleSaison): number | null {
  const standard = grille.greenFees.filter((g) =>
    new RegExp(`^${trous}\\s*trous(\\s*·\\s*(haute|basse)\\s+saison)?$`, "i").test(g.libelle.trim()),
  );
  return (standard.find((g) => g.saison === saison) ?? standard.find((g) => g.saison === null))?.prix ?? null;
}

/** « Haute saison du 1er avril au 15 novembre · basse saison du 16 novembre au 31 mars. » */
export function phraseSaisons(saisons: Saisons): string {
  const enMinuscule = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1);
  return `${saisons.haute.libelle} ${enMinuscule(saisons.haute.detail.replace(/\.$/, ""))} · ${enMinuscule(saisons.basse.libelle)} ${enMinuscule(saisons.basse.detail)}`;
}

/** Saison d'une date (heure de Paris). */
export function saisonDu(date: Date, saisons: GrilleTarifs["saisons"]): CleSaison {
  const mmjj = new Intl.DateTimeFormat("fr-CA", { month: "2-digit", day: "2-digit", timeZone: "Europe/Paris" })
    .format(date)
    .replace("/", "-");
  return mmjj >= saisons.hauteDebut && mmjj <= saisons.hauteFin ? "haute" : "basse";
}

/** Prix d'une partie dans un carnet, arrondi à l'euro. */
export const parPartie = (carnet: Carnet) => Math.round(carnet.prix / Math.max(1, carnet.parties));

/** TODO : liste reprise de la maquette, à valider avec le club. */
/**
 * TODO : questions de la maquette ; réponses provisoires, rédigées pour ne
 * rien promettre, à remplacer par celles du club.
 */
export const questionsTarifs = [
  {
    question: "Peut-on régler l'abonnement en plusieurs fois ?",
    reponse:
      "Contactez l'accueil pour connaître les modalités de paiement. Une remise de 5 % s'applique en paiement comptant jusqu'au 31 décembre.",
  },
  {
    question: "Faut-il un index ou une carte verte pour jouer ?",
    reponse:
      "Une carte verte ou un index est demandé pour jouer le parcours. En cas de doute, l'accueil vous renseigne avant votre venue.",
  },
  // {periode} : dates de la basse saison, tirées de la grille (cf. QuestionsTarifs).
  {
    question: "Les tarifs basse saison s'appliquent-ils automatiquement ?",
    reponse:
      "Oui : les tarifs basse saison s'appliquent aux départs {periode}. L'accueil vous confirme le tarif lors de votre réservation.",
  },
  {
    question: "Peut-on offrir un green fee ou un carnet ?",
    reponse: "Contactez l'accueil du club pour toute demande de cadeau.",
  },
];

const prixFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** « 2 280 € » : espace insécable fine des milliers, euro séparé. */
export function euros(montant: number): string {
  return `${prixFormatter.format(montant)} €`;
}
