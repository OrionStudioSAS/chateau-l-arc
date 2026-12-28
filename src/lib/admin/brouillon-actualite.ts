import { versDatetimeLocal } from "@/lib/admin/brouillon-competition";
import type { FichierJoint } from "@/lib/api/types";
import type { FicheActualite } from "@/lib/contenu/stockage";

/**
 * Actualité telle que l'édite le back-office : champs de formulaire, partagés
 * par l'éditeur et l'action serveur.
 */
export type BrouillonActualite = {
  id: string | null;
  titre: string;
  texte: string;
  /** « AAAA-MM-JJTHH:mm », heure de Paris (champ datetime-local) ; vide : à la publication. */
  publieLe: string;
  image: FicheActualite["image"];
  fichier: FichierJoint | null;
  /** Version anglaise, facultative : l'actu n'est listée en anglais qu'avec elle. */
  titreAnglais: string;
  texteAnglais: string;
};

/** Fichiers envoyés juste avant l'enregistrement (cf. `deposerFichier`), à ranger par celui-ci. */
export type DepotsActualite = {
  image?: { grande: string; petite: string; largeur: number; hauteur: number };
  fichier?: { depose: string; extension: string; taille: number };
};

export type EtatActualite = "brouillon" | "programmee" | "publiee";

export function etatActualite(fiche: Pick<FicheActualite, "statut" | "publieLe">, maintenant: number): EtatActualite {
  if (fiche.statut === "brouillon") return "brouillon";
  return fiche.publieLe && new Date(fiche.publieLe).getTime() > maintenant ? "programmee" : "publiee";
}

export function brouillonActualiteVide(): BrouillonActualite {
  return { id: null, titre: "", texte: "", publieLe: "", image: null, fichier: null, titreAnglais: "", texteAnglais: "" };
}

export function versBrouillonActualite(fiche: FicheActualite): BrouillonActualite {
  return {
    id: fiche.id,
    titre: fiche.titre,
    texte: fiche.texte,
    publieLe: versDatetimeLocal(fiche.publieLe),
    image: fiche.image,
    fichier: fiche.fichier,
    titreAnglais: fiche.traductions.en?.titre ?? "",
    texteAnglais: fiche.traductions.en?.texte ?? "",
  };
}

/** Ce qui manque pour publier ; un brouillon n'exige que le titre. */
export function manquantsActualite(b: BrouillonActualite, fichierAjoute = false): string[] {
  const anglais = { titre: b.titreAnglais.trim(), texte: b.texteAnglais.trim() };
  return [
    !b.titre.trim() && "le titre",
    !b.texte.trim() && !b.fichier && !fichierAjoute && "un texte ou un fichier",
    !anglais.titre && anglais.texte && "le titre anglais",
    anglais.titre && !anglais.texte && b.texte.trim() && "le texte anglais",
  ].filter((x): x is string => Boolean(x));
}
