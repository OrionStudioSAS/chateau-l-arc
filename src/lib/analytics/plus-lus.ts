import "server-only";

import { cacheLife } from "next/cache";

import type { Article } from "@/lib/api/types";
import { clePages, jourEtHeure } from "@/lib/analytics/cles";
import { redis, stockageConfigure } from "@/lib/analytics/redis";
import { cheminLocal } from "@/lib/i18n/chemins";
import { languesPubliees } from "@/lib/i18n/langues";
import { cheminArticle } from "@/lib/journal";

const JOURS = 30;
/** En dessous, un classement ne voudrait rien dire : il n'est pas affiché. */
const MINIMUM = 3;

/** Vues des articles sur trente jours, d'après le suivi d'audience du site (chemin visité → vues). */
async function getVuesJournal(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");

  if (!stockageConfigure) return {};
  const maintenant = Date.now();
  const jours = Array.from({ length: JOURS }, (_, i) => jourEtHeure(new Date(maintenant - i * 86_400_000)).jour);
  try {
    const vues: Record<string, number> = {};
    for (const jour of (await redis(jours.map((j) => ["HGETALL", clePages(j)]))) as (string[] | null)[]) {
      // Liste plate d'Upstash : chemin, vues, chemin, vues…
      for (let i = 0; i < (jour?.length ?? 0); i += 2) {
        const chemin = jour![i];
        if (chemin.includes("/journal/")) vues[chemin] = (vues[chemin] ?? 0) + Number(jour![i + 1]);
      }
    }
    return vues;
  } catch (erreur) {
    console.error("Articles les plus lus indisponibles", erreur);
    return {};
  }
}

/** Les articles les plus lus du mois, toutes langues confondues ; aucun tant qu'il n'y a pas assez de lectures. */
export async function lesPlusLus(articles: Article[], nombre = 5): Promise<Article[]> {
  const vues = await getVuesJournal();
  const classes = articles
    .map((article) => ({
      article,
      vues: languesPubliees.reduce((total, l) => total + (vues[cheminLocal(cheminArticle(article), l.code)] ?? 0), 0),
    }))
    .filter((a) => a.vues > 0)
    .sort((a, b) => b.vues - a.vues);
  return classes.length >= MINIMUM ? classes.slice(0, nombre).map((a) => a.article) : [];
}
