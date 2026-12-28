import type { CarteActualite } from "@/components/sections/actualites-liste";
import { texteBrut } from "@/components/ui/texte-riche";
import type { Actualite } from "@/lib/api/types";
import { extensionAcceptee, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";
import { formatDate } from "@/lib/format";
import { LANGUE_PRINCIPALE, languesPubliees, type Langue } from "@/lib/i18n/langues";

/** Actualités du club : règles communes au site et au back-office. */

export const LONGUEUR_MAX_TITRE_ACTU = 110;
export const LONGUEUR_MAX_TEXTE_ACTU = 8000;

/** Vrai si l'actu existe en entier dans cette langue (le français, toujours). */
export function disponibleEn(actu: Pick<Actualite, "texte" | "traductions">, langue: Langue): boolean {
  if (langue === LANGUE_PRINCIPALE) return true;
  const traduction = actu.traductions[langue];
  return Boolean(traduction?.titre && (traduction.texte || !actu.texte));
}

/** Langues publiées du site dans lesquelles l'actu peut être lue. */
export const languesActualite = (actu: Pick<Actualite, "texte" | "traductions">) =>
  languesPubliees.map((l) => l.code).filter((code) => disponibleEn(actu, code));

/** Titre et texte dans la langue demandée, à défaut en français (`langue` dit laquelle est servie). */
export function versionActualite(actu: Actualite, langue: Langue): { titre: string; texte: string; langue: Langue } {
  const traduction = disponibleEn(actu, langue) ? actu.traductions[langue] : undefined;
  return traduction ? { ...traduction, langue } : { titre: actu.titre, texte: actu.texte, langue: LANGUE_PRINCIPALE };
}

/**
 * Début du texte sans mise en forme, coupé entre deux mots : cartes et balises
 * meta. Intertitres et listes sont laissés de côté, sauf s'il n'y a rien d'autre.
 */
export function extraitActualite(texte: string, longueur = 155): string {
  const phrases = texte.split("\n").filter((ligne) => !/^\s*(#{1,6}|[-*•])\s/.test(ligne));
  const brut = texteBrut(phrases.join("\n")) || texteBrut(texte);
  if (brut.length <= longueur) return brut;
  const coupe = brut.slice(0, longueur);
  return `${coupe.slice(0, Math.max(coupe.lastIndexOf(" "), longueur - 25)).replace(/[\s,;:.·–—-]+$/, "")}…`;
}

/** Ce qu'une carte affiche, et rien de plus : seul ce résumé part au navigateur. */
export function carteActualite(actu: Actualite, langue: Langue, locale: string): CarteActualite {
  const { titre, texte } = versionActualite(actu, langue);
  const extension = actu.fichier ? extensionAcceptee(actu.fichier.url) : null;
  return {
    slug: actu.slug,
    date: formatDate(actu.publieLe, locale),
    titre,
    extrait: extraitActualite(texte),
    image: actu.image && { url: actu.image.url, alt: actu.image.alt },
    format: extension ? TYPES_FICHIERS[extension].libelle : undefined,
  };
}
