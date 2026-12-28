import { cacheLife, cacheTag } from "next/cache";

import { dernierJour, slugCompetitionLiee } from "@/lib/bandeau";
import { avecEtat, mapperCompetition } from "@/lib/competitions";
import { lireContenu, type FicheActualite, type FicheArticle, type FichierPopup } from "@/lib/contenu/stockage";
import { aujourdhuiAParis } from "@/lib/format";
import { finEvenement, type EvenementCalendrier } from "@/lib/evenements";
import { languesActualite } from "@/lib/actualites";
import { languesArticle } from "@/lib/journal";
import type { Langue } from "@/lib/i18n/langues";
import { normaliserInstallation } from "@/lib/statut";
import type { GrilleTarifs } from "@/lib/tarifs";
import type {
  Actualite,
  Article,
  Bandeau,
  CategorieJournal,
  CompetitionAvecEtat,
  Installation,
  Popup,
} from "@/lib/api/types";

/**
 * Point d'entrée unique du contenu éditorial.
 * Chaque lecture est mise en cache (« use cache ») et étiquetée : le back-office
 * invalide l'étiquette après chaque commit dans `contenu/` (cf. lib/contenu), et
 * une source externe peut le faire via POST /api/revalidate.
 */
export const tags = {
  bandeau: "bandeau",
  statut: "statut",
  popup: "popup",
  actualites: "actualites",
  articles: "articles",
  categories: "categories",
  competitions: "competitions",
  evenements: "evenements",
  tarifs: "tarifs",
  formules: "formules",
} as const;

export type ContentTag = (typeof tags)[keyof typeof tags];

const mapperActualite = (fiche: FicheActualite & { publieLe: string }): Actualite => ({
  id: fiche.id,
  slug: fiche.slug,
  titre: fiche.titre,
  texte: fiche.texte,
  publieLe: fiche.publieLe,
  modifieLe: fiche.modifieLe,
  image: fiche.image ?? undefined,
  fichier: fiche.fichier ?? undefined,
  traductions: fiche.traductions,
});

/** Sans le statut ni l'expression visée, qui ne servent qu'au back-office. */
const mapperArticle = (fiche: FicheArticle & { publieLe: string }, categorie: CategorieJournal): Article => ({
  id: fiche.id,
  slug: fiche.slug,
  categorie,
  titre: fiche.titre,
  chapo: fiche.chapo,
  auteur: fiche.auteur,
  image: fiche.image,
  blocs: fiche.blocs,
  motsCles: fiche.motsCles,
  alaUne: fiche.alaUne,
  pilier: fiche.pilier,
  titreGoogle: fiche.titreGoogle,
  descriptionGoogle: fiche.descriptionGoogle,
  publieLe: fiche.publieLe,
  modifieLe: fiche.modifieLe,
  traductions: fiche.traductions,
});

/**
 * Fiches déjà parues, de la plus récente à la plus ancienne. Celles dont la
 * date est à venir attendent leur heure : le cache de la fonction appelante est
 * alors raccourci pour être recalculé à ce moment-là, sans tâche programmée.
 */
function parues<F extends { statut: string; publieLe: string | null; modifieLe: string }>(fiches: F[]) {
  const publiees = fiches.filter(
    (fiche): fiche is F & { publieLe: string } => fiche.statut === "publie" && fiche.publieLe !== null,
  );
  const maintenant = Date.now();
  const dates = publiees.map((fiche) => new Date(fiche.publieLe).getTime());
  const attente = Math.min(...dates.filter((date) => date > maintenant)) - maintenant;
  // Une minute au moins, une heure au plus (comme le profil « hours »). Passé
  // l'heure de parution, `expire` oblige la visite suivante à relire la liste ;
  // sous cinq minutes, Next sortirait la page du prérendu.
  const secondes = attente / 1000;
  const revalidate = Math.round(Math.min(3600, Math.max(60, secondes)));
  cacheLife({ stale: 300, revalidate, expire: Math.round(Math.min(86400, Math.max(300, secondes + 60))) });

  return publiees
    .filter((_, i) => dates[i] <= maintenant)
    .sort((a, b) => new Date(b.publieLe).getTime() - new Date(a.publieLe).getTime())
    // Écrite avant sa parution programmée, une fiche n'est pas « mise à jour » pour autant.
    .map((fiche) => (new Date(fiche.modifieLe) < new Date(fiche.publieLe) ? { ...fiche, modifieLe: fiche.publieLe } : fiche));
}

/** Actualités parues, de la plus récente à la plus ancienne. */
export async function getActualites(): Promise<Actualite[]> {
  "use cache";
  cacheTag(tags.actualites);

  return parues(await lireContenu("actualites")).map(mapperActualite);
}

/** Une actualité parue, ou null. */
export async function getActualite(slug: string): Promise<Actualite | null> {
  return (await getActualites()).find((actu) => actu.slug === slug) ?? null;
}

/** Articles parus du Journal, du plus récent au plus ancien, avec leur catégorie. */
export async function getArticles(): Promise<Article[]> {
  "use cache";
  cacheTag(tags.articles, tags.categories);

  const [fiches, categories] = await Promise.all([lireContenu("articles"), lireContenu("categories")]);
  return parues(fiches).flatMap((fiche) => {
    const categorie = categories.find((c) => c.id === fiche.categorie);
    return categorie ? [mapperArticle(fiche, categorie)] : [];
  });
}

/** Un article paru, ou null. L'adresse d'un article est unique dans tout le Journal. */
export async function getArticle(slug: string): Promise<Article | null> {
  return (await getArticles()).find((article) => article.slug === slug) ?? null;
}

/** Thèmes du Journal, dans l'ordre choisi par le club, même sans article. */
export async function getCategories(): Promise<CategorieJournal[]> {
  "use cache";
  cacheTag(tags.categories);
  cacheLife("days");

  return lireContenu("categories");
}

/**
 * Langues où le Journal et les actualités ont quelque chose à lire : le menu,
 * l'accueil et le pied de page ne proposent que ce qui existe. Résumé à part,
 * pour ne pas charger tous les textes sur chaque page.
 */
export async function getRubriquesEditoriales(): Promise<{ journal: Langue[]; actualites: Langue[] }> {
  "use cache";
  cacheTag(tags.articles, tags.categories, tags.actualites);

  // Pas de `cacheLife` ici : la durée des deux listes s'applique, parutions programmées comprises.
  const [articles, actualites] = await Promise.all([getArticles(), getActualites()]);
  return {
    journal: [...new Set(articles.flatMap(languesArticle))],
    actualites: [...new Set(actualites.flatMap(languesActualite))],
  };
}

/**
 * Compétitions publiées, de la plus proche à la plus lointaine.
 * L'état est calculé ici, dans le scope mis en cache : les composants n'ont
 * donc pas besoin de lire l'horloge, ce qui les garderait dynamiques.
 */
export async function getCompetitions(): Promise<CompetitionAvecEtat[]> {
  "use cache";
  cacheTag(tags.competitions);
  cacheLife("hours");

  const fiches = await lireContenu("competitions");
  const maintenant = new Date();

  return fiches
    .filter((fiche) => fiche.statut === "publie")
    .map((fiche) => avecEtat(mapperCompetition(fiche), maintenant))
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
}

/** Les trois prochaines compétitions à venir, pour l'accueil. */
export async function getProchainesCompetitions(
  limite = 3,
): Promise<CompetitionAvecEtat[]> {
  "use cache";
  cacheTag(tags.competitions);
  cacheLife("hours");

  // Seules les compétitions « mises en avant » dans le back-office (par défaut).
  const competitions = (await getCompetitions()).filter((c) => c.miseEnAvant !== false);
  const aVenir = competitions.filter(
    (competition) => competition.etat.cle !== "terminee",
  );

  return (aVenir.length > 0 ? aVenir : competitions).slice(0, limite);
}

export async function getCompetition(
  slug: string,
): Promise<CompetitionAvecEtat | null> {
  "use cache";
  cacheTag(tags.competitions, `competition:${slug}`);
  cacheLife("hours");

  const competitions = await getCompetitions();
  return competitions.find((competition) => competition.slug === slug) ?? null;
}

/**
 * Autres dates du calendrier (entretien, fermetures, animations) visibles sur
 * le site, à venir ou en cours, par date.
 */
export async function getEvenements(): Promise<EvenementCalendrier[]> {
  "use cache";
  cacheTag(tags.evenements);
  cacheLife("hours");

  const aujourdhui = aujourdhuiAParis();
  return (await lireContenu("evenements"))
    .filter((e) => e.public && finEvenement(e) >= aujourdhui)
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
}

/** Grille tarifaire publiée (contenu/tarifs.json), modifiée depuis le back-office. */
export async function getGrilleTarifs(): Promise<GrilleTarifs> {
  "use cache";
  cacheTag(tags.tarifs);
  cacheLife("days");

  return lireContenu("tarifs");
}

/**
 * Bandeau d'information. Une compétition « annoncée dans le bandeau » le prend
 * pendant ses inscriptions (de l'ouverture à la clôture) ; sinon, le message
 * saisi dans le back-office. Revalidé chaque heure pour suivre ces dates.
 */
export async function getBandeau(): Promise<Bandeau> {
  "use cache";
  cacheTag(tags.bandeau, tags.competitions);
  cacheLife("hours");

  const [{ bandeau }, competitions] = await Promise.all([
    lireContenu("statut"),
    getCompetitions(),
  ]);

  const annoncee = competitions.find((c) => c.annonceBandeau && c.etat.cle === "ouverte");
  if (annoncee) {
    const limite = annoncee.inscriptionCloture ?? `${annoncee.dateDebut}T12:00:00Z`;
    return {
      actif: true,
      message: "",
      annonce: { nom: annoncee.nom, limite },
      lien: { label: "S'inscrire", href: `/competitions/${annoncee.slug}` },
      publieLe: bandeau.publieLe ?? undefined,
    };
  }

  // Bandeau qui renvoie vers une compétition : il s'efface après l'épreuve.
  const slug = slugCompetitionLiee(bandeau.lien?.href);
  const liee = slug ? competitions.find((c) => c.slug === slug) : undefined;
  const expire = liee ? dernierJour(liee) < aujourdhuiAParis() : false;

  return {
    actif: bandeau.actif && !expire,
    message: bandeau.message,
    lien: bandeau.lien ?? undefined,
    publieLe: bandeau.publieLe ?? undefined,
  };
}

/** Compétitions dont les résultats sont en ligne, la plus récente d'abord. */
export async function getCompetitionsAvecResultats(
  limite = 3,
): Promise<CompetitionAvecEtat[]> {
  "use cache";
  cacheTag(tags.competitions);
  cacheLife("hours");

  const competitions = await getCompetitions();

  return competitions
    .filter((competition) => competition.resultatsPublies && competition.resultatsUrl)
    .sort((a, b) => b.dateDebut.localeCompare(a.dateDebut))
    .slice(0, limite);
}

/** État des installations, dans l'ordre d'affichage (par groupe puis par ordre). */
export async function getStatutInstallations(): Promise<Installation[]> {
  "use cache";
  cacheTag(tags.statut);
  cacheLife("days");

  const { installations } = await lireContenu("statut");
  return installations.map(normaliserInstallation);
}

/**
 * Pop-up active, ou null. La période d'affichage n'est pas filtrée ici : le
 * contrôle se fait dans le navigateur, avec l'horloge du visiteur, pour que la
 * pop-up disparaisse à minuit pile et non à l'expiration du cache.
 */
export async function getPopupActive(): Promise<Popup | null> {
  "use cache";
  cacheTag(tags.popup);
  cacheLife("hours");

  const popup = await lireContenu("popup");
  return popup.actif ? mapperPopup(popup) : null;
}

export function mapperPopup(fichier: FichierPopup): Popup {
  return {
    actif: fichier.actif,
    titre: fichier.titre,
    texte: fichier.texte,
    boutonLibelle: fichier.boutonLibelle ?? undefined,
    boutonLien: fichier.boutonLien ?? undefined,
    debut: fichier.debut ?? undefined,
    fin: fichier.fin ?? undefined,
    afficheUrl: fichier.afficheUrl ?? undefined,
    version: fichier.version,
  };
}
