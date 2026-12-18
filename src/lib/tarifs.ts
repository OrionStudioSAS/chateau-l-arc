/**
 * Grille tarifaire du club. Les prix vivent dans contenu/tarifs.json, modifiés
 * depuis le back-office (rubrique « Tarifs ») et lus par getGrilleTarifs()
 * (lib/api/content) : un prix changé est à jour partout sur le site.
 */

import { cleValeur, type Valeurs } from "@/lib/valeurs";

export type CleSaison = "haute" | "basse";

/** Une ligne de prix (TTC, en euros). */
export type LigneTarif = { id: string; libelle: string; detail: string | null; prix: number };

export type GreenFee = LigneTarif & { saison: CleSaison | null; miseEnAvant: boolean };
export type Carnet = LigneTarif & { parties: number };
/** `prix` : visiteurs ; `membres` : prix membre, ou null s'il n'y en a pas. */
export type Location = LigneTarif & { membres: number | null; groupe: "location" | "practice" };
export type Abonnement = LigneTarif & { miseEnAvant: boolean };
/** École de golf juniors, prix par an : `libelle` = public (« 4 – 7 ans »), `detail` = rythme. */
export type FormuleJuniors = LigneTarif & { description: string };
/** Cours adultes Prestige, prix par mois : `detail` = description, `miseEnAvant` = « Recommandé ». */
export type FormulePrestige = LigneTarif & { points: string[]; miseEnAvant: boolean };
/** Licence FFGolf et remise des membres sur les cours (0,1 = 10 %). */
export type ReglagesAcademie = { licenceMoins13: number; licence13a18: number; remiseMembres: number };

export type GrilleTarifs = {
  /** Bornes de la haute saison, « MM-JJ » ; la basse saison couvre le reste de l'année. */
  saisons: { hauteDebut: string; hauteFin: string };
  /** Remise en paiement comptant (0,05 = 5 %) et sa date limite, « JJ/MM ». */
  remiseComptant: { taux: number; jusquau: string };
  /** Année des abonnements en vente (« Abonnements 2027 »). */
  anneeAbonnements?: number;
  greenFees: GreenFee[];
  carnets: Carnet[];
  locations: Location[];
  abonnements: Abonnement[];
  academieJuniors: FormuleJuniors[];
  academiePrestige: FormulePrestige[];
  academie: ReglagesAcademie;
};

/** Offre de l'académie avant sa gestion au back-office (grilles enregistrées plus tôt). */
const ACADEMIE_PAR_DEFAUT: Pick<GrilleTarifs, "academieJuniors" | "academiePrestige" | "academie"> = {
  academieJuniors: [
    { id: "juniors-4-7", libelle: "4 – 7 ans", detail: "1h30 par semaine", prix: 310, description: "Éveil golfique par le jeu, en petits groupes." },
    { id: "juniors-7-plus", libelle: "7 ans et +", detail: "2h00 par semaine", prix: 410, description: "Technique, parcours et premières compétitions jeunes." },
  ],
  academiePrestige: [
    { id: "prestige-1", libelle: "Prestige · 1 mois", detail: "Pour essayer le rythme des cours collectifs.", prix: 140, points: [], miseEnAvant: false },
    { id: "prestige-3", libelle: "Prestige · 3 mois", detail: "Le bon tempo pour installer les fondamentaux.", prix: 110, points: [], miseEnAvant: false },
    { id: "prestige-6", libelle: "Prestige · 6 mois", detail: "La progression sur la durée, au meilleur tarif.", prix: 90, points: [], miseEnAvant: false },
    {
      id: "prestige-plus-6",
      libelle: "Prestige + · 6 mois",
      detail: "Idéal pour les nouveaux joueurs.",
      prix: 200,
      points: ["Cours à volonté", "Parcours 9 trous à volonté*"],
      miseEnAvant: true,
    },
  ],
  academie: { licenceMoins13: 21, licence13a18: 24, remiseMembres: 0.1 },
};

/** Grille lue du dépôt, complétée des rubriques ajoutées depuis son enregistrement. */
export function completerGrille(grille: Omit<GrilleTarifs, keyof typeof ACADEMIE_PAR_DEFAUT> & Partial<GrilleTarifs>): GrilleTarifs {
  return {
    ...grille,
    academieJuniors: grille.academieJuniors ?? ACADEMIE_PAR_DEFAUT.academieJuniors,
    academiePrestige: grille.academiePrestige ?? ACADEMIE_PAR_DEFAUT.academiePrestige,
    academie: { ...ACADEMIE_PAR_DEFAUT.academie, ...grille.academie },
  };
}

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

/** Année des abonnements en vente ; 2027 pour une grille enregistrée avant ce réglage. */
export const anneeAbonnements = (grille: GrilleTarifs) => grille.anneeAbonnements ?? 2027;

/**
 * Prix automatiques (cf. lib/valeurs) : chaque tarif sous son intitulé du
 * back-office, plus quelques noms calculés. Exemples : {Voiturette 18 trous},
 * {1 seau de balles membres}, {9 trous basse saison}, {Individuel 7/7 par mois},
 * {remise}, {remise jusqu'au}, {période basse saison}, {année des abonnements}.
 */
export function valeursTarifs(
  grille: GrilleTarifs,
  euros: (montant: number) => string,
  locale = "fr-FR",
  tr: (francais: string) => string = (x) => x,
): Valeurs {
  const valeurs: Valeurs = {};
  const poser = (nom: string, valeur: string) => {
    const cle = cleValeur(nom);
    if (!(cle in valeurs)) valeurs[cle] = valeur;
  };
  for (const trous of [9, 18] as const) {
    for (const saison of ["haute", "basse"] as const) {
      const prix = prixGreenFee(grille, trous, saison);
      if (prix !== null) poser(`${trous} trous ${saison} saison`, euros(prix));
    }
  }
  for (const ligne of [...grille.greenFees, ...grille.carnets, ...grille.locations, ...grille.abonnements]) {
    poser(ligne.libelle, euros(ligne.prix));
  }
  for (const ligne of grille.locations) if (ligne.membres !== null) poser(`${ligne.libelle} membres`, euros(ligne.membres));
  for (const ligne of grille.abonnements) poser(`${ligne.libelle} par mois`, euros(Math.round(ligne.prix / 12)));
  // Académie : {École de golf 4 – 7 ans}, {Prestige · 6 mois}, {licence moins de 13 ans}…
  for (const ligne of grille.academieJuniors) poser(`École de golf ${ligne.libelle}`, euros(ligne.prix));
  for (const ligne of grille.academiePrestige) poser(ligne.libelle, euros(ligne.prix));
  if (grille.academiePrestige.length) poser("Prestige dès", euros(Math.min(...grille.academiePrestige.map((l) => l.prix))));
  poser("licence moins de 13 ans", euros(grille.academie.licenceMoins13));
  poser("licence 13 18 ans", euros(grille.academie.licence13a18));
  const pourcent = (taux: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(taux);
  poser("remise membres académie", pourcent(grille.academie.remiseMembres));

  poser("remise", pourcent(grille.remiseComptant.taux));
  const [jour, mois] = grille.remiseComptant.jusquau.split("/");
  poser("remise jusqu'au", enLettres(`${mois}-${jour}`, locale));
  const saisons = saisonsDe(grille, tr, locale);
  const periode = (detail: string) => detail.replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase());
  poser("période haute saison", periode(saisons.haute.detail));
  poser("période basse saison", periode(saisons.basse.detail));
  poser("année des abonnements", String(anneeAbonnements(grille)));
  return valeurs;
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
 * rien promettre, à remplacer par celles du club. Les prix et dates entre
 * accolades viennent de la grille (cf. valeursTarifs).
 */
export const questionsTarifs = [
  {
    question: "Peut-on régler l'abonnement en plusieurs fois ?",
    reponse:
      "Contactez l'accueil pour connaître les modalités de paiement. Une remise de {remise} s'applique en paiement comptant jusqu'au {remise jusqu'au}.",
  },
  {
    question: "Faut-il un index ou une carte verte pour jouer ?",
    reponse:
      "Une carte verte ou un index est demandé pour jouer le parcours. En cas de doute, l'accueil vous renseigne avant votre venue.",
  },
  {
    question: "Les tarifs basse saison s'appliquent-ils automatiquement ?",
    reponse:
      "Oui : les tarifs basse saison s'appliquent aux départs {période basse saison}. L'accueil vous confirme le tarif lors de votre réservation.",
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
