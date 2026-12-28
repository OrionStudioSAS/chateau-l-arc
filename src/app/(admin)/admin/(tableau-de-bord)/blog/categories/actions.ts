"use server";

import { updateTag } from "next/cache";

import { tags } from "@/lib/api/content";
import type { CategorieJournal } from "@/lib/api/types";
import { slugifier } from "@/lib/admin/formulaire-competition";
import { exigerUtilisateur } from "@/lib/admin/session";
import { commiter } from "@/lib/contenu/depot";
import { slugDisponible } from "@/lib/contenu/fiches";
import { cheminsContenu, lireDans, versJson, type FicheArticle } from "@/lib/contenu/stockage";

type Resultat = { ok: boolean; message: string };

const ligne = (valeur: unknown, max: number) =>
  String(valeur ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Lit les catégories et les articles, applique `modifier` et publie ; un texte renvoyé est un refus. */
async function publier(
  objet: string,
  succes: string,
  modifier: (categories: CategorieJournal[], articles: FicheArticle[]) => CategorieJournal[] | string,
): Promise<Resultat> {
  await exigerUtilisateur();
  let refus = null as string | null;
  try {
    await commiter(`Back-office : ${objet}`, async (lire) => {
      const resultat = modifier(...(await Promise.all([lireDans(lire, "categories"), lireDans(lire, "articles")])));
      refus = typeof resultat === "string" ? resultat : null;
      return typeof resultat === "string" ? null : [{ chemin: cheminsContenu.categories, contenu: versJson(resultat) }];
    });
  } catch (erreur) {
    console.error("Enregistrement des catégories impossible", erreur);
    return { ok: false, message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }
  if (refus) return { ok: false, message: refus };

  updateTag(tags.categories);
  return { ok: true, message: succes };
}

const INTROUVABLE = "Cette catégorie n'existe plus. Rechargez la page.";

/** Crée ou modifie une catégorie. Son adresse se fige dès qu'un de ses articles a été publié. */
export async function sauvegarderCategorie(recue: Omit<CategorieJournal, "id"> & { id: string | null }): Promise<Resultat> {
  const textes = (t: Partial<Omit<CategorieJournal, "id">> | undefined) => ({
    nom: ligne(t?.nom, 60),
    description: ligne(t?.description, 300),
    titreGoogle: ligne(t?.titreGoogle, 100),
    descriptionGoogle: ligne(t?.descriptionGoogle, 255),
  });
  const francais = textes(recue);
  const anglais = textes(recue?.traductions?.en);
  if (!francais.nom) return { ok: false, message: "Donnez un nom à la catégorie." };

  return publier(`catégorie « ${francais.nom} »`, "Catégorie enregistrée.", (categories, articles) => {
    const existante = recue.id ? categories.find((c) => c.id === recue.id) : undefined;
    if (recue.id && !existante) return INTROUVABLE;
    const id = existante?.id ?? crypto.randomUUID();
    const figee = existante && articles.some((a) => a.categorie === id && a.publieLe);
    const slug = figee ? existante.slug : slugDisponible(categories, slugifier(ligne(recue.slug, 80) || francais.nom) || "theme", id);
    const categorie: CategorieJournal = {
      id,
      slug,
      ...francais,
      traductions: Object.values(anglais).some(Boolean) ? { en: anglais } : {},
    };
    return existante ? categories.map((c) => (c.id === id ? categorie : c)) : [...categories, categorie];
  });
}

/** Monte (-1) ou descend (1) une catégorie : l'ordre est celui du Journal. */
export async function deplacerCategorie(id: string, sens: -1 | 1): Promise<Resultat> {
  return publier("ordre des catégories", "Ordre enregistré.", (categories) => {
    const rang = categories.findIndex((c) => c.id === id);
    if (rang === -1) return INTROUVABLE;
    const suite = categories.filter((c) => c.id !== id);
    suite.splice(Math.max(0, rang + (sens < 0 ? -1 : 1)), 0, categories[rang]);
    return suite;
  });
}

/** Supprime une catégorie vide ; ses articles doivent d'abord changer de catégorie. */
export async function supprimerCategorie(id: string): Promise<Resultat> {
  return publier("suppression d'une catégorie", "Catégorie supprimée.", (categories, articles) => {
    const nombre = articles.filter((a) => a.categorie === id).length;
    if (nombre) return `${nombre > 1 ? `${nombre} articles sont` : "Un article est"} dans cette catégorie : changez d'abord leur catégorie.`;
    return categories.filter((c) => c.id !== id);
  });
}
