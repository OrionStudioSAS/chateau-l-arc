/**
 * Offre de l'académie. Les formules et leurs prix vivent dans la grille
 * tarifaire (contenu/tarifs.json), modifiés depuis le back-office (Tarifs ›
 * Académie) ; ici, les textes fixes des pages et leur mise en forme.
 */

import type { GrilleTarifs } from "@/lib/tarifs";

export const atoutsJuniors = [
  { libelle: "Mercredi & samedi", picto: "calendrier" },
  { libelle: "8 élèves maximum", picto: "groupe" },
  { libelle: "Prêt de club inclus", picto: "club" },
  { libelle: "30 séances par an", picto: "repetition" },
] as const;

/** École de golf juniors (prix par an). */
export const formulesJuniors = (grille: GrilleTarifs) =>
  grille.academieJuniors.map((f) => ({ id: f.id, titre: f.libelle, prix: f.prix, rythme: f.detail ?? "", description: f.description }));

/** Cours adultes Prestige (prix par mois). */
export const formulesPrestige = (grille: GrilleTarifs) =>
  grille.academiePrestige.map((f) => ({
    id: f.id,
    titre: f.libelle,
    prix: f.prix,
    description: f.detail ?? "",
    points: f.points.length ? f.points : undefined,
    etiquette: f.miseEnAvant ? "Recommandé" : undefined,
  }));

/** « Stages pendant les vacances scolaires · Licence FFGolf : 21 € (−13 ans) / 24 € (13–18 ans) » */
export const noteJuniors = (grille: GrilleTarifs, euros: (montant: number) => string, tr: (francais: string) => string = (x) => x) =>
  tr("Stages pendant les vacances scolaires · Licence FFGolf : {moins13} (−13 ans) / {de13a18} (13–18 ans)")
    .replace("{moins13}", euros(grille.academie.licenceMoins13))
    .replace("{de13a18}", euros(grille.academie.licence13a18));

/** Atouts des formules Prestige, dont la remise des membres du club. */
export const atoutsPrestige = (
  grille: GrilleTarifs,
  pourcent: (taux: number) => string,
  tr: (francais: string) => string = (x) => x,
): { libelle: string; picto: "groupe" | "horloge" | "calendrier" | "remise" }[] => [
    { libelle: tr("Cours collectifs · 6 personnes maximum"), picto: "groupe" as const },
    { libelle: tr("1 heure par jour"), picto: "horloge" as const },
    { libelle: tr("Lundi, mardi, jeudi et vendredi"), picto: "calendrier" as const },
    ...(grille.academie.remiseMembres > 0
      ? [{ libelle: tr("{remise} pour les membres du club").replace("{remise}", `−${pourcent(grille.academie.remiseMembres)}`), picto: "remise" as const }]
      : []),
  ];

export const notePrestige = "*Parcours accessible à partir de 13h l'hiver, 14h l'été.";

export const stages = [
  { titre: "Initiations découverte", texte: "Une première approche du golf, encadrée par un enseignant." },
  { titre: "Ateliers thématiques", texte: "Petit jeu, putting, sortie de bunker…" },
  { titre: "Stages tous niveaux", texte: "Pendant les vacances scolaires et toute l'année." },
];
