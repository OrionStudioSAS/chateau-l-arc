import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { site } from "@/config/site";
import { estPagePubliqueVisible } from "@/config/visibilite";
import { languesActualite } from "@/lib/actualites";
import { getActualites, getArticles, getCompetitions } from "@/lib/api/content";
import { cheminLocal } from "@/lib/i18n/chemins";
import { languesPubliees, type Langue } from "@/lib/i18n/langues";
import { cheminArticle, cheminCategorie, languesArticle } from "@/lib/journal";

/**
 * Pages indexées, avec leur image principale. Les pages encore en
 * construction (noindex) n'y figurent pas : les ajouter ici quand elles auront
 * leur contenu (et retirer leur noindex). Compétitions, articles et
 * actualités sont ajoutés plus bas, d'après le back-office.
 */
const pages: { chemin: string; priorite: number; frequence: MetadataRoute.Sitemap[number]["changeFrequency"]; image?: string }[] = [
  { chemin: "/", priorite: 1, frequence: "weekly", image: "/og/accueil.jpg" },
  { chemin: "/le-parcours", priorite: 0.9, frequence: "monthly", image: "/og/parcours.jpg" },
  { chemin: "/tarifs", priorite: 0.9, frequence: "monthly", image: "/og/tarifs.jpg" },
  { chemin: "/academie", priorite: 0.8, frequence: "monthly", image: "/og/academie.jpg" },
  { chemin: "/competitions", priorite: 0.8, frequence: "weekly", image: "/og/competitions.jpg" },
  { chemin: "/competitions/resultats", priorite: 0.6, frequence: "weekly" },
  { chemin: "/histoire", priorite: 0.6, frequence: "yearly", image: "/og/histoire.jpg" },
  { chemin: "/faq", priorite: 0.6, frequence: "monthly" },
  { chemin: "/mentions-legales", priorite: 0.2, frequence: "yearly" },
  { chemin: "/politique-de-confidentialite", priorite: 0.2, frequence: "yearly" },
  { chemin: "/contact", priorite: 0.5, frequence: "yearly" },
];

const absolu = (chemin: string) => new URL(chemin, site.url).toString();

/**
 * Une entrée par page et par langue publiée, chacune déclarant ses versions
 * dans les autres langues (hreflang), comme dans l'en-tête des pages.
 * `langues` : celles où la page a un contenu (actualités pas toujours traduites).
 */
function versions(cheminFrancais: string, langues?: Langue[]) {
  const publiees = languesPubliees.filter((l) => !langues || langues.includes(l.code));
  const languages = Object.fromEntries(
    publiees.map((l) => [l.code, absolu(cheminLocal(cheminFrancais, l.code))]),
  );
  return publiees.map((l) => ({
    url: absolu(cheminLocal(cheminFrancais, l.code)),
    alternates: { languages: { ...languages, "x-default": absolu(cheminFrancais) } },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Next fige ce fichier au build par défaut : une compétition publiée depuis
  // le back-office n'y entrerait qu'à la mise en ligne suivante. On le génère
  // donc à chaque visite ; les listes, elles, restent en cache.
  await connection();

  const [competitions, actualites, articles] = await Promise.all([
    estPagePubliqueVisible("/competitions") ? getCompetitions() : [],
    estPagePubliqueVisible("/actualites") ? getActualites() : [],
    estPagePubliqueVisible("/journal") ? getArticles() : [],
  ]);
  const themes = [...new Map(articles.map((article) => [article.categorie.id, article.categorie])).values()];

  return [
    ...pages
      .filter((page) => estPagePubliqueVisible(page.chemin))
      .flatMap((page) =>
        versions(page.chemin).map((version) => ({
          ...version,
          changeFrequency: page.frequence,
          priority: page.priorite,
          ...(page.image ? { images: [absolu(page.image)] } : {}),
        })),
      ),
    ...competitions.flatMap((competition) =>
      versions(`/competitions/${competition.slug}`).map((version) => ({
        ...version,
        changeFrequency: "weekly" as const,
        priority: 0.5,
        ...(competition.afficheUrl ? { images: [absolu(competition.afficheUrl)] } : {}),
      })),
    ),
    // Journal, ses thèmes, puis chaque article : datés de leur dernière modification.
    ...(articles.length
      ? [
          { chemin: "/journal", siens: articles, priorite: 0.8 },
          ...themes.map((theme) => ({
            chemin: cheminCategorie(theme),
            siens: articles.filter((article) => article.categorie.id === theme.id),
            priorite: 0.6,
          })),
        ].flatMap(({ chemin, siens, priorite }) =>
          versions(chemin, siens.flatMap(languesArticle)).map((version) => ({
            ...version,
            lastModified: siens.reduce((a, b) => (new Date(b.modifieLe) > new Date(a.modifieLe) ? b : a)).modifieLe,
            changeFrequency: "weekly" as const,
            priority: priorite,
          })),
        )
      : []),
    ...articles.flatMap((article) =>
      versions(cheminArticle(article), languesArticle(article)).map((version) => ({
        ...version,
        lastModified: article.modifieLe,
        changeFrequency: "monthly" as const,
        priority: article.pilier ? 0.8 : 0.7,
        ...(article.image ? { images: [absolu(article.image.url)] } : {}),
      })),
    ),
    ...(actualites.length
      ? versions("/actualites", actualites.flatMap(languesActualite)).map((version) => ({
          ...version,
          lastModified: actualites[0].publieLe,
          changeFrequency: "weekly" as const,
          priority: 0.6,
        }))
      : []),
    ...actualites.flatMap((actu) =>
      versions(`/actualites/${actu.slug}`, languesActualite(actu)).map((version) => ({
        ...version,
        lastModified: actu.modifieLe,
        changeFrequency: "yearly" as const,
        priority: 0.5,
        ...(actu.image ? { images: [absolu(actu.image.url)] } : {}),
      })),
    ),
  ];
}
