import { texteBrut } from "@/components/ui/texte-riche";
import { slugifier } from "@/lib/admin/formulaire-competition";
import type { Article, BlocArticle, CategorieJournal, TraductionArticle } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { LANGUE_PRINCIPALE, languesPubliees, type Langue } from "@/lib/i18n/langues";

/** Journal (articles du blog) : règles communes au site et au back-office. */

export const LIMITES_ARTICLE = {
  titre: 110,
  chapo: 320,
  texte: 8000,
  titreBloc: 120,
  ligne: 300,
  bio: 400,
  blocs: 100,
  colonnes: 5,
  lignesTableau: 30,
  questions: 20,
  motsCles: 12,
} as const;

/* ─── Traduction des blocs ───────────────────────────────────────────── */

/** Textes d'un bloc à traduire, toujours dans le même ordre pour un bloc donné. */
export function textesBloc(bloc: BlocArticle): string[] {
  switch (bloc.type) {
    case "titre":
    case "texte":
    case "essentiel":
      return [bloc.texte];
    case "image":
      return [bloc.image?.alt ?? "", bloc.legende];
    case "conseil":
      return [bloc.texte, bloc.fonction];
    case "tableau":
      return [...bloc.lignes.flat(), bloc.legende];
    case "faq":
      return bloc.questions.flatMap((q) => [q.question, q.reponse]);
    case "bouton":
      return [bloc.titre, bloc.libelle];
    case "fichier":
      return [bloc.fichier?.nom ?? ""];
    case "lien":
      return [];
  }
}

const memeType = <B extends BlocArticle>(modele: B, bloc: BlocArticle | undefined) =>
  bloc?.type === modele.type ? (bloc as B) : undefined;

/** Un prix ou un nombre seul (« 140 € ») se lit partout : il suit toujours le français. */
export const aTraduire = (francais: string) => /\p{L}/u.test(francais);

const traduit = (francais: string, traduction: string | undefined) =>
  aTraduire(francais) ? (traduction ?? "") : francais;

/**
 * Bloc français avec les textes de sa traduction (vides s'ils manquent). Tout
 * le reste vient du français : image, lien, fichier, nombre de lignes…
 */
export function traduireBloc(bloc: BlocArticle, traduction: BlocArticle | undefined): BlocArticle {
  switch (bloc.type) {
    case "titre":
    case "texte":
    case "essentiel":
      return { ...bloc, texte: traduit(bloc.texte, memeType(bloc, traduction)?.texte) };
    case "image": {
      const t = memeType(bloc, traduction);
      return {
        ...bloc,
        image: bloc.image && { ...bloc.image, alt: traduit(bloc.image.alt, t?.image?.alt) },
        legende: traduit(bloc.legende, t?.legende),
      };
    }
    case "conseil": {
      const t = memeType(bloc, traduction);
      return { ...bloc, texte: traduit(bloc.texte, t?.texte), fonction: traduit(bloc.fonction, t?.fonction) };
    }
    case "tableau": {
      const t = memeType(bloc, traduction);
      return {
        ...bloc,
        lignes: bloc.lignes.map((ligne, i) => ligne.map((cellule, j) => traduit(cellule, t?.lignes[i]?.[j]))),
        legende: traduit(bloc.legende, t?.legende),
      };
    }
    case "faq": {
      const t = memeType(bloc, traduction);
      return {
        ...bloc,
        questions: bloc.questions.map((q, i) => ({
          question: traduit(q.question, t?.questions[i]?.question),
          reponse: traduit(q.reponse, t?.questions[i]?.reponse),
        })),
      };
    }
    case "bouton": {
      const t = memeType(bloc, traduction);
      return { ...bloc, titre: traduit(bloc.titre, t?.titre), libelle: traduit(bloc.libelle, t?.libelle) };
    }
    case "fichier": {
      const t = memeType(bloc, traduction);
      return { ...bloc, fichier: bloc.fichier && { ...bloc.fichier, nom: traduit(bloc.fichier.nom, t?.fichier?.nom) } };
    }
    case "lien":
      return bloc;
  }
}

/** Vrai si chaque texte du bloc français a sa traduction. */
export function blocTraduit(bloc: BlocArticle, traduction: BlocArticle | undefined): boolean {
  const traduits = textesBloc(traduireBloc(bloc, traduction));
  return textesBloc(bloc).every((texte, i) => !texte.trim() || Boolean(traduits[i].trim()));
}

type ArticleTraduisible = Pick<Article, "blocs" | "traductions">;

/** Vrai si l'article existe en entier dans cette langue (le français, toujours). */
export function articleDisponibleEn(article: ArticleTraduisible, langue: Langue): boolean {
  if (langue === LANGUE_PRINCIPALE) return true;
  const t = article.traductions[langue];
  return Boolean(t?.titre && t.chapo && article.blocs.every((bloc) => blocTraduit(bloc, t.blocs[bloc.id])));
}

/** Langues publiées du site dans lesquelles l'article peut être lu. */
export const languesArticle = (article: ArticleTraduisible) =>
  languesPubliees.map((l) => l.code).filter((code) => articleDisponibleEn(article, code));

/** Espaces insécables du français : « : », « ? » ou « ! » ne commencent jamais une ligne. */
const insecables = (texte: string) => texte.replace(/ (?=[:;?!»])|(?<=«) /g, "\u00a0");

/** Article dans la langue demandée, à défaut en français (`langue` dit laquelle est servie). */
export function versionArticle(article: Article, langue: Langue) {
  const t: TraductionArticle | undefined =
    langue !== LANGUE_PRINCIPALE && articleDisponibleEn(article, langue) ? article.traductions[langue] : undefined;
  if (!t) {
    const { image, auteur, titreGoogle, descriptionGoogle } = article;
    const titre = insecables(article.titre);
    const blocs = article.blocs.map((bloc) => (bloc.type === "titre" ? { ...bloc, texte: insecables(bloc.texte) } : bloc));
    return { langue: LANGUE_PRINCIPALE, titre, chapo: insecables(article.chapo), blocs, image, auteur, titreGoogle, descriptionGoogle };
  }
  return {
    langue,
    titre: t.titre,
    chapo: t.chapo,
    blocs: article.blocs.map((bloc) => traduireBloc(bloc, t.blocs[bloc.id])),
    image: article.image && { ...article.image, alt: t.imageAlt, legende: t.imageLegende },
    auteur: article.auteur && { nom: article.auteur.nom, fonction: t.fonction, bio: t.bio },
    titreGoogle: t.titreGoogle,
    descriptionGoogle: t.descriptionGoogle,
  };
}

/** Nom et textes d'une catégorie dans la langue demandée, champ par champ, à défaut en français. */
export function versionCategorie(categorie: CategorieJournal, langue: Langue) {
  const t = categorie.traductions[langue];
  return {
    nom: t?.nom || categorie.nom,
    description: t?.description || categorie.description,
    titreGoogle: t ? t.titreGoogle : categorie.titreGoogle,
    descriptionGoogle: t ? t.descriptionGoogle : categorie.descriptionGoogle,
  };
}

/* ─── Lecture ────────────────────────────────────────────────────────── */

export const cheminCategorie = (categorie: Pick<CategorieJournal, "slug">) => `/journal/${categorie.slug}`;
export const cheminArticle = (article: { slug: string; categorie: Pick<CategorieJournal, "slug"> }) =>
  `${cheminCategorie(article.categorie)}/${article.slug}`;

export function nombreMots(chapo: string, blocs: BlocArticle[]): number {
  const texte = texteBrut([chapo, ...blocs.flatMap(textesBloc)].join(" "));
  return texte ? texte.split(" ").length : 0;
}

/** Temps de lecture en minutes, sur la base de 200 mots par minute. */
export const minutesLecture = (chapo: string, blocs: BlocArticle[]) => Math.max(1, Math.round(nombreMots(chapo, blocs) / 200));

export const TITRE_ESSENTIEL = "L'essentiel en 30 secondes";
export const TITRE_FAQ = "Questions fréquentes";

/** Sections de l'article (titres principaux, essentiel, questions), avec l'ancre de chacune. */
export function sommaireArticle(blocs: BlocArticle[], tr: (francais: string) => string) {
  const prises = new Set<string>();
  return blocs.flatMap((bloc) => {
    const titre =
      bloc.type === "titre" && bloc.niveau === 2
        ? bloc.texte
        : bloc.type === "essentiel"
          ? tr(TITRE_ESSENTIEL)
          : bloc.type === "faq"
            ? tr(TITRE_FAQ)
            : "";
    if (!titre) return [];
    const racine = slugifier(titre) || "section";
    let ancre = racine;
    for (let n = 2; prises.has(ancre); n += 1) ancre = `${racine}-${n}`;
    prises.add(ancre);
    return [{ id: bloc.id, titre, ancre }];
  });
}

/* ─── Cartes et recherche ────────────────────────────────────────────── */

/** Ce qu'une carte affiche et ce que la recherche parcourt : seul ce résumé part au navigateur. */
export type CarteArticle = {
  id: string;
  chemin: string;
  titre: string;
  chapo: string;
  categorie: string;
  date: string;
  /** Null pour une actualité. */
  minutes: number | null;
  auteur: string | null;
  image: { url: string; alt: string } | null;
  recherche: string;
};

/** Minuscules sans accents, pour une recherche tolérante (« epaule » trouve « Épaule »). */
export const normaliser = (texte: string) =>
  texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function carteArticle(article: Article, langue: Langue, locale: string): CarteArticle {
  const { titre, chapo, blocs, image } = versionArticle(article, langue);
  const categorie = versionCategorie(article.categorie, langue).nom;
  return {
    id: article.id,
    chemin: cheminArticle(article),
    titre,
    chapo,
    categorie,
    date: formatDate(article.publieLe, locale),
    minutes: minutesLecture(chapo, blocs),
    auteur: article.auteur?.nom ?? null,
    image: image && { url: image.url, alt: image.alt },
    recherche: normaliser([titre, chapo, categorie, ...article.motsCles].join(" ")),
  };
}

/** Articles à proposer après la lecture : même thème et mots-clés communs d'abord, puis les plus récents. */
export function articlesLies(article: Article, articles: Article[], nombre = 3): Article[] {
  const mots = new Set(article.motsCles.map(normaliser));
  const cites = new Set(article.blocs.flatMap((bloc) => (bloc.type === "lien" ? [bloc.article] : [])));
  const score = (autre: Article) =>
    (autre.categorie.id === article.categorie.id ? 2 : 0) + autre.motsCles.filter((mot) => mots.has(normaliser(mot))).length;
  return articles
    .filter((autre) => autre.id !== article.id && !cites.has(autre.id))
    .sort((a, b) => score(b) - score(a))
    .slice(0, nombre);
}
