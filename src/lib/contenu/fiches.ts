import { cheminDansDepot } from "@/lib/contenu/stockage";
import { variantePetite } from "@/lib/images-optimisees";

/** Outils communs aux listes publiées depuis le back-office (actualités, articles). */

/** Empreinte rendue par `deposer` : ce que l'éditeur renvoie à l'enregistrement. */
export const EMPREINTE = /^[0-9a-f]{40}$/;

export const entier = (valeur: unknown) => (Number.isFinite(valeur) && Number(valeur) > 0 ? Math.round(Number(valeur)) : 0);

/** Ajoute un suffixe tant que l'adresse est déjà prise par une autre fiche. */
export function slugDisponible(fiches: { id: string; slug: string }[], base: string, id: string): string {
  const pris = new Set(fiches.filter((f) => f.id !== id).map((f) => f.slug));
  let candidat = base;
  for (let suffixe = 2; pris.has(candidat); suffixe += 1) candidat = `${base}-${suffixe}`;
  return candidat;
}

/** De la plus récente à la plus ancienne, les brouillons sans date en tête. */
export const ranger = <F extends { publieLe: string | null }>(fiches: F[]) =>
  [...fiches].sort((a, b) => new Date(b.publieLe ?? "9999").getTime() - new Date(a.publieLe ?? "9999").getTime());

/** Chemins dans le dépôt des images (deux largeurs chacune) et des fichiers cités. */
export const cheminsFichiers = (images: (string | undefined)[], fichiers: (string | undefined)[]): string[] =>
  [...images.flatMap((url) => [url, url && variantePetite(url)]), ...fichiers]
    .map(cheminDansDepot)
    .filter((chemin): chemin is string => chemin !== null);
