import "server-only";

import { lang } from "next/root-params";

import { constantes, dictionnaire } from "@/lib/i18n/dictionnaires";
import {
  estLangue,
  formateurEuros,
  LANGUE_PRINCIPALE,
  localeIntl,
  traducteur,
  type Langue,
} from "@/lib/i18n";
import { cheminLocal } from "@/lib/i18n/chemins";
import { getGrilleTarifs } from "@/lib/api/content";
import { valeursTarifs } from "@/lib/tarifs";
import { avecValeurs, type Valeurs } from "@/lib/valeurs";

/** Langue de la page en cours de rendu (segment racine `[lang]`). */
export async function langue(): Promise<Langue> {
  try {
    const valeur = await lang();
    return estLangue(valeur) ? valeur : LANGUE_PRINCIPALE;
  } catch {
    // Hors du site public (back-office, routes techniques).
    return LANGUE_PRINCIPALE;
  }
}

/**
 * Outils de traduction des composants serveur :
 *   const { T, tr, lien } = await i18n();
 * `T` : textes de constants.ts ; `tr` : libellés de l'interface ;
 * `lien` : chemin français → adresse dans la langue de la page.
 */
export async function i18n() {
  const code = await langue();
  const valeurs = await valeursDe(code);
  return {
    langue: code,
    /** Textes de constants.ts, prix automatiques ({Voiturette 18 trous}…) remplacés. */
    T: avecValeurs(constantes(code), valeurs),
    valeurs,
    tr: traducteur(dictionnaire(code)),
    lien: (chemin: string) => cheminLocal(chemin, code),
    locale: localeIntl(code),
    euros: formateurEuros(code),
  };
}

/** Prix automatiques de la grille Tarifs, dans la langue de la page (cf. lib/valeurs). */
export async function valeursDe(code: Langue): Promise<Valeurs> {
  const grille = await getGrilleTarifs();
  return valeursTarifs(grille, formateurEuros(code), localeIntl(code), traducteur(dictionnaire(code)));
}
