import { cacheTag } from "next/cache";
import { connection } from "next/server";

import { site } from "@/config/site";
import { disponibleEn, extraitActualite, versionActualite } from "@/lib/actualites";
import { getActualites, getArticles, tags } from "@/lib/api/content";
import { cheminFlux } from "@/lib/flux-rss-adresse";
import { cheminLocal } from "@/lib/i18n/chemins";
import { dictionnaire } from "@/lib/i18n/dictionnaires";
import { traducteur } from "@/lib/i18n";
import { localeIntl, type Langue } from "@/lib/i18n/langues";
import { articleDisponibleEn, cheminArticle, versionArticle, versionCategorie } from "@/lib/journal";

/**
 * Flux RSS du site : articles du Journal et actualités du club, du plus récent
 * au plus ancien, un flux par langue. Il suit les publications du back-office,
 * parutions programmées comprises (même cache que les pages).
 */
const NOMBRE_MAX = 30;

const absolu = (chemin: string) => new URL(chemin, site.url).toString();

/** Texte sûr dans du XML : caractères réservés échappés, caractères de contrôle retirés. */
const xml = (texte: string) =>
  texte
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const dateRss = (iso: string) => new Date(iso).toUTCString();

type Element = {
  chemin: string;
  titre: string;
  resume: string;
  rubrique: string;
  auteur: string;
  publieLe: string;
  modifieLe: string;
  image: { url: string; alt: string } | null;
};

async function contenu(langue: Langue): Promise<string> {
  "use cache";
  // Pas de `cacheLife` ici : la durée des deux listes s'applique (cf. getArticles).
  cacheTag(tags.articles, tags.categories, tags.actualites);

  const tr = traducteur(dictionnaire(langue));
  const [articles, actualites] = await Promise.all([getArticles(), getActualites()]);

  const elements: Element[] = [
    ...articles
      .filter((article) => articleDisponibleEn(article, langue))
      .map((article) => {
        const { titre, chapo, image, auteur } = versionArticle(article, langue);
        return {
          chemin: cheminArticle(article),
          titre,
          resume: chapo,
          rubrique: versionCategorie(article.categorie, langue).nom,
          auteur: auteur?.nom || site.nomMarque,
          publieLe: article.publieLe,
          modifieLe: article.modifieLe,
          image,
        };
      }),
    ...actualites
      .filter((actu) => disponibleEn(actu, langue))
      .map((actu) => {
        const { titre, texte } = versionActualite(actu, langue);
        return {
          chemin: `/actualites/${actu.slug}`,
          titre,
          resume: extraitActualite(texte, 300) || titre,
          rubrique: tr("Actualités"),
          auteur: site.nomMarque,
          publieLe: actu.publieLe,
          modifieLe: actu.modifieLe,
          image: actu.image ?? null,
        };
      }),
  ]
    .sort((a, b) => new Date(b.publieLe).getTime() - new Date(a.publieLe).getTime())
    .slice(0, NOMBRE_MAX);

  const maj = elements.reduce((date, e) => Math.max(date, new Date(e.modifieLe).getTime()), 0);
  const accueilJournal = absolu(cheminLocal("/journal", langue));

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">',
    "<channel>",
    `<title>${xml(`${site.nomMarque} · ${tr("Journal")}`)}</title>`,
    `<link>${xml(accueilJournal)}</link>`,
    `<description>${xml(tr("Débuter le golf, progresser, découvrir le parcours : les guides et conseils du golf de Château l'Arc, à Fuveau près d'Aix-en-Provence."))}</description>`,
    `<language>${localeIntl(langue).toLowerCase()}</language>`,
    ...(maj ? [`<lastBuildDate>${new Date(maj).toUTCString()}</lastBuildDate>`] : []),
    `<atom:link href="${xml(absolu(cheminFlux(langue)))}" rel="self" type="application/rss+xml"/>`,
    `<image><url>${xml(absolu("/icons/icone-192.png"))}</url><title>${xml(`${site.nomMarque} · ${tr("Journal")}`)}</title><link>${xml(accueilJournal)}</link></image>`,
    ...elements.flatMap((e) => {
      const url = xml(absolu(cheminLocal(e.chemin, langue)));
      return [
        "<item>",
        `<title>${xml(e.titre)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<pubDate>${dateRss(e.publieLe)}</pubDate>`,
        `<dc:creator>${xml(e.auteur)}</dc:creator>`,
        `<category>${xml(e.rubrique)}</category>`,
        `<description>${xml(e.resume)}</description>`,
        ...(e.image
          ? [`<media:content url="${xml(absolu(e.image.url))}" medium="image"><media:description>${xml(e.image.alt)}</media:description></media:content>`]
          : []),
        "</item>",
      ];
    }),
    "</channel>",
    "</rss>",
    "",
  ].join("\n");
}

export async function reponseFlux(langue: Langue): Promise<Response> {
  // Généré à la visite, comme le sitemap : sinon Next le figerait au build.
  await connection();
  return new Response(await contenu(langue), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
