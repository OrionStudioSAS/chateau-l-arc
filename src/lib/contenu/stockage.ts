import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import actualitesEmbarquees from "@contenu/actualites.json";
import articlesEmbarques from "@contenu/articles.json";
import categoriesEmbarquees from "@contenu/categories.json";
import competitionsEmbarquees from "@contenu/competitions.json";
import evenementsEmbarques from "@contenu/evenements.json";
import mediathequeEmbarquee from "@contenu/mediatheque.json";
import popupEmbarquee from "@contenu/popup.json";
import statutEmbarque from "@contenu/statut.json";
import tarifsEmbarques from "@contenu/tarifs.json";

import type {
  Actualite,
  Article,
  CategorieCompetition,
  CategorieJournal,
  Installation,
  StatutCompetition,
} from "@/lib/api/types";
import type { EvenementCalendrier } from "@/lib/evenements";
import type { FicheMedia } from "@/lib/medias";
import { completerGrille, type GrilleTarifs } from "@/lib/tarifs";
import { analyser, CHEMIN_CONSTANTES, type SectionCms } from "@/lib/cms/constantes";
import { depotConfigure, lireTexte } from "@/lib/contenu/depot";

/**
 * Forme des fichiers JSON de `contenu/`, tels qu'écrits par le back-office.
 * Les champs vides sont enregistrés à `null` (JSON n'a pas d'`undefined`).
 */
export type FichierStatut = {
  bandeau: {
    actif: boolean;
    message: string;
    lien: { label: string; href: string } | null;
    publieLe: string | null;
  };
  installations: Installation[];
};

export type FichierPopup = {
  actif: boolean;
  titre: string;
  texte: string;
  boutonLibelle: string | null;
  boutonLien: string | null;
  debut: string | null;
  fin: string | null;
  afficheUrl: string | null;
  version: string;
};

export type FicheCompetition = {
  id: string;
  slug: string;
  nom: string;
  dateDebut: string;
  dateFin: string | null;
  formule: string;
  depart: string;
  trous: string;
  indexMaximum: string | null;
  categories: string | null;
  sponsor: string | null;
  inscriptionOuverture: string | null;
  inscriptionCloture: string | null;
  places: number | null;
  inscrits: number;
  modeInscription: string | null;
  droitJeuMembres: string | null;
  droitJeuVisiteurs: string | null;
  inclus: string | null;
  description: string | null;
  afficheUrl: string | null;
  categorie: CategorieCompetition;
  ouverteVisiteurs: boolean;
  vainqueurs: string | null;
  statut: StatutCompetition;
  resultatsUrl: string | null;
  resultatsPublies: boolean;
  reglementUrl?: string | null;
  miseEnAvant?: boolean;
  annonceBandeau?: boolean;
};

export type FicheActualite = {
  id: string;
  slug: string;
  titre: string;
  texte: string;
  statut: "brouillon" | "publie";
  /** Date affichée ; à venir, l'actu publiée attend cette heure pour paraître. Null : jamais publiée. */
  publieLe: string | null;
  modifieLe: string;
  image: Required<NonNullable<Actualite["image"]>> | null;
  fichier: NonNullable<Actualite["fichier"]> | null;
  traductions: Actualite["traductions"];
};

export type FicheArticle = Omit<Article, "categorie" | "publieLe"> & {
  /** Identifiant de la catégorie. */
  categorie: string;
  statut: "brouillon" | "publie";
  /** Comme pour une actualité : à venir, l'article attend cette heure ; null, jamais publié. */
  publieLe: string | null;
  /** Expression visée sur Google : sert aux vérifications de l'éditeur, pas au site. */
  motCle: string;
};

type Fichiers = {
  actualites: FicheActualite[];
  // ponytail: tous les articles dans un seul fichier, comme les autres contenus. À
  // découper (un fichier par article) avant 2 Mo, soit une centaine d'articles longs.
  articles: FicheArticle[];
  categories: CategorieJournal[];
  statut: FichierStatut;
  popup: FichierPopup;
  competitions: FicheCompetition[];
  evenements: EvenementCalendrier[];
  /** Fichiers ajoutés depuis la Médiathèque, du plus récent au plus ancien. */
  mediatheque: FicheMedia[];
  tarifs: GrilleTarifs;
};

export type CleContenu = keyof Fichiers;

/** Emplacement de chaque fichier dans le dépôt. */
export const cheminsContenu: Record<CleContenu, string> = {
  actualites: "contenu/actualites.json",
  articles: "contenu/articles.json",
  categories: "contenu/categories.json",
  statut: "contenu/statut.json",
  popup: "contenu/popup.json",
  competitions: "contenu/competitions.json",
  evenements: "contenu/evenements.json",
  mediatheque: "contenu/mediatheque.json",
  tarifs: "contenu/tarifs.json",
};

/** Dossier des fichiers déposés (PDF, affiches), servis par /fichiers/… */
export const DOSSIER_FICHIERS = "contenu/fichiers";

/** Chemin dans le dépôt d'un fichier servi par /fichiers/…, ou null. */
export const cheminDansDepot = (url: string | null | undefined) =>
  url?.startsWith("/fichiers/") ? `${DOSSIER_FICHIERS}/${url.slice("/fichiers/".length)}` : null;

/** Version embarquée au build : secours si GitHub est injoignable. */
const embarques: Fichiers = {
  actualites: actualitesEmbarquees as FicheActualite[],
  articles: articlesEmbarques as FicheArticle[],
  categories: categoriesEmbarquees as CategorieJournal[],
  statut: statutEmbarque as FichierStatut,
  popup: popupEmbarquee as FichierPopup,
  competitions: competitionsEmbarquees as FicheCompetition[],
  evenements: evenementsEmbarques as EvenementCalendrier[],
  mediatheque: mediathequeEmbarquee as FicheMedia[],
  tarifs: completerGrille(tarifsEmbarques as GrilleTarifs),
};

/** Mise à niveau d'un fichier lu : rubriques ajoutées depuis son enregistrement. */
const completer = <C extends CleContenu>(cle: C, valeur: Fichiers[C]): Fichiers[C] =>
  cle === "tarifs" ? (completerGrille(valeur as GrilleTarifs) as Fichiers[C]) : valeur;

/**
 * Dernière version publiée d'un fichier de contenu, lue sur GitHub. Sans jeton
 * ou en cas d'échec, la copie embarquée au build prend le relais : le site
 * reste en ligne, avec le contenu du dernier déploiement.
 */
export async function lireContenu<C extends CleContenu>(cle: C): Promise<Fichiers[C]> {
  if (!depotConfigure()) return embarques[cle];

  try {
    const texte = await lireTexte(cheminsContenu[cle]);
    if (texte !== null) return completer(cle, JSON.parse(texte) as Fichiers[C]);
    console.error(`Contenu « ${cle} » absent du dépôt : copie embarquée utilisée.`);
  } catch (erreur) {
    console.error(`Lecture du contenu « ${cle} » sur GitHub impossible`, erreur);
  }
  return embarques[cle];
}

/** Même lecture, au sein d'un commit (cf. `commiter`) : version figée du dépôt. */
export async function lireDans<C extends CleContenu>(
  lire: (chemin: string) => Promise<string | null>,
  cle: C,
): Promise<Fichiers[C]> {
  const texte = await lire(cheminsContenu[cle]);
  return texte === null ? embarques[cle] : completer(cle, JSON.parse(texte) as Fichiers[C]);
}

/** Textes et images des pages (src/constants.ts) : la dernière version publiée fait foi. */
export async function lireConstantes(): Promise<SectionCms[]> {
  const contenu =
    (depotConfigure() ? await lireTexte(CHEMIN_CONSTANTES) : null) ??
    (await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), CHEMIN_CONSTANTES), "utf8").catch(() => ""));
  return analyser(contenu);
}

/** Sérialisation stable, lisible dans les diffs GitHub. */
export const versJson = (valeur: unknown) => `${JSON.stringify(valeur, null, 2)}\n`;
