"use server";

import { updateTag } from "next/cache";

import { tags } from "@/lib/api/content";
import { exigerUtilisateur } from "@/lib/admin/session";
import { commiter } from "@/lib/contenu/depot";
import { cheminsContenu, versJson } from "@/lib/contenu/stockage";
import { analyser, CHEMIN_CONSTANTES } from "@/lib/cms/constantes";
import { anneeAbonnements, euros, valeursTarifs, type GrilleTarifs, type LigneTarif } from "@/lib/tarifs";

const texteCourt = (t: unknown, max: number) => typeof t === "string" && t.length <= max;
import { avertissementValeurs, valeursInconnues } from "@/lib/valeurs";

const MMJJ = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const JJMM = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])$/;
const prixValide = (p: unknown) => typeof p === "number" && Number.isFinite(p) && p >= 0 && p <= 100_000;

function verifierLigne(ligne: LigneTarif, rubrique: string): string | null {
  if (!ligne.id || typeof ligne.id !== "string") return `${rubrique} : identifiant manquant.`;
  if (!ligne.libelle?.trim()) return `${rubrique} : un tarif n'a pas d'intitulé.`;
  if (ligne.libelle.length > 80) return `${rubrique} : intitulé trop long (« ${ligne.libelle.slice(0, 30)}… »).`;
  if (ligne.detail && ligne.detail.length > 120) return `${rubrique} : précision trop longue pour « ${ligne.libelle} ».`;
  if (!prixValide(ligne.prix)) return `${rubrique} : prix invalide pour « ${ligne.libelle} ».`;
  return null;
}

/** Contrôle complet de la grille reçue du navigateur (types, bornes, doublons). */
function verifier(g: GrilleTarifs): string | null {
  if (!g || !MMJJ.test(g.saisons?.hauteDebut) || !MMJJ.test(g.saisons?.hauteFin)) return "Dates de saison invalides.";
  if (g.saisons.hauteDebut >= g.saisons.hauteFin) return "La haute saison doit commencer avant de finir.";
  if (!(g.remiseComptant?.taux >= 0 && g.remiseComptant.taux <= 0.5)) return "Remise en paiement comptant invalide (0 à 50 %).";
  if (!JJMM.test(g.remiseComptant.jusquau)) return "Date limite de la remise invalide (JJ/MM).";
  if (g.anneeAbonnements !== undefined && !(Number.isInteger(g.anneeAbonnements) && g.anneeAbonnements >= 2020 && g.anneeAbonnements <= 2100)) {
    return "Année des abonnements invalide.";
  }

  const rubriques: [string, LigneTarif[]][] = [
    ["Green fees", g.greenFees],
    ["Carnets", g.carnets],
    ["Locations & practice", g.locations],
    ["Abonnements", g.abonnements],
    ["École de golf juniors", g.academieJuniors],
    ["Cours Prestige", g.academiePrestige],
  ];
  const ids = new Set<string>();
  for (const [nom, lignes] of rubriques) {
    if (!Array.isArray(lignes) || lignes.length > 50) return `${nom} : liste invalide.`;
    for (const ligne of lignes) {
      const erreur = verifierLigne(ligne, nom);
      if (erreur) return erreur;
      if (ids.has(ligne.id)) return `${nom} : tarif en double.`;
      ids.add(ligne.id);
    }
  }
  if (g.greenFees.some((l) => l.saison !== null && l.saison !== "haute" && l.saison !== "basse")) return "Green fees : saison invalide.";
  if (g.carnets.some((l) => !Number.isInteger(l.parties) || l.parties < 1 || l.parties > 100)) {
    return "Carnets : nombre de parties invalide.";
  }
  if (g.locations.some((l) => (l.membres !== null && !prixValide(l.membres)) || !["location", "practice"].includes(l.groupe))) {
    return "Locations : tarif membre invalide.";
  }
  if (g.academieJuniors.some((l) => !texteCourt(l.description, 200))) return "École de golf juniors : description trop longue.";
  if (g.academiePrestige.some((l) => !Array.isArray(l.points) || l.points.length > 6 || !l.points.every((p) => texteCourt(p, 60)))) {
    return "Cours Prestige : avantages invalides (6 au plus, 60 caractères chacun).";
  }
  const a = g.academie;
  if (!a || !prixValide(a.licenceMoins13) || !prixValide(a.licence13a18)) return "Académie : prix de licence invalide.";
  if (!(a.remiseMembres >= 0 && a.remiseMembres <= 0.5)) return "Académie : remise des membres invalide (0 à 50 %).";
  return null;
}

/** Ne garde que les champs attendus (rien d'autre n'entre dans le dépôt). */
function nettoyer(g: GrilleTarifs): GrilleTarifs {
  const base = (l: LigneTarif) => ({
    id: l.id,
    libelle: l.libelle.trim(),
    detail: l.detail?.trim() || null,
    prix: Math.round(l.prix * 100) / 100,
  });
  return {
    saisons: { hauteDebut: g.saisons.hauteDebut, hauteFin: g.saisons.hauteFin },
    remiseComptant: { taux: g.remiseComptant.taux, jusquau: g.remiseComptant.jusquau },
    anneeAbonnements: anneeAbonnements(g),
    greenFees: g.greenFees.map((l) => ({ ...base(l), saison: l.saison, miseEnAvant: Boolean(l.miseEnAvant) })),
    carnets: g.carnets.map((l) => ({ ...base(l), parties: l.parties })),
    locations: g.locations.map((l) => ({
      ...base(l),
      membres: l.membres === null ? null : Math.round(l.membres * 100) / 100,
      groupe: l.groupe,
    })),
    abonnements: g.abonnements.map((l) => ({ ...base(l), miseEnAvant: Boolean(l.miseEnAvant) })),
    academieJuniors: g.academieJuniors.map((l) => ({ ...base(l), description: l.description.trim() })),
    academiePrestige: g.academiePrestige.map((l) => ({
      ...base(l),
      points: l.points.map((p) => p.trim()).filter(Boolean),
      miseEnAvant: Boolean(l.miseEnAvant),
    })),
    academie: {
      licenceMoins13: Math.round(g.academie.licenceMoins13 * 100) / 100,
      licence13a18: Math.round(g.academie.licence13a18 * 100) / 100,
      remiseMembres: g.academie.remiseMembres,
    },
  };
}

/** Publie la grille tarifaire : un commit, puis toutes les pages qui l'affichent sont à jour. */
export async function publierTarifs(grille: GrilleTarifs): Promise<{ ok: boolean; message: string }> {
  await exigerUtilisateur();

  const erreur = verifier(grille);
  if (erreur) return { ok: false, message: erreur };

  let inconnues: string[] = [];
  try {
    await commiter("Back-office : tarifs", async (lire) => {
      // Prix automatiques des textes ({Voiturette 18 trous}…) qu'un intitulé renommé laisserait orphelins.
      const textes = analyser((await lire(CHEMIN_CONSTANTES)) ?? "").flatMap((s) => s.champs.map((c) => c.valeur));
      inconnues = valeursInconnues(textes, valeursTarifs(nettoyer(grille), euros));
      return [{ chemin: cheminsContenu.tarifs, contenu: versJson(nettoyer(grille)) }];
    });
  } catch (e) {
    console.error("Publication des tarifs impossible", e);
    return { ok: false, message: "La publication a échoué. Réessayez dans un instant." };
  }

  updateTag(tags.tarifs);
  return { ok: true, message: `Tarifs publiés : le site est à jour.${avertissementValeurs(inconnues)}` };
}
