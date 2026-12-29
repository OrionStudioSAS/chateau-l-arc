import { site } from "@/config/site";

/** Au-delà, Google coupe le titre : le nom du club, déjà affiché au-dessus du résultat, est alors retiré. */
const LONGUEUR_MAX = 65;

/** Titre d'une page dans Google et dans l'onglet : « Tarifs | Château l'Arc Golf Club ». */
export function titreAvecMarque(titre: string): string {
  const complet = `${titre} | ${site.nomMarque}`;
  return complet.length > LONGUEUR_MAX ? titre : complet;
}
