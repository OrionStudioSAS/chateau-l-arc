/**
 * Contrats de données du site.
 * Ils décrivent ce que le front attend ; l'API (à définir) devra s'y conformer,
 * ou bien un adaptateur sera ajouté dans src/lib/api/ pour mapper sa réponse.
 */

export type Image = {
  url: string;
  alt: string;
  width?: number;
  height?: number;
};

/** Fichier à télécharger joint à une actualité (PDF, Word, Excel, image). */
export type FichierJoint = {
  url: string;
  /** Nom affiché, sans extension. */
  nom: string;
  /** En octets. */
  taille: number;
};

/** Actualité du club : un titre, un texte, une image et un fichier joint. */
export type Actualite = {
  id: string;
  slug: string;
  titre: string;
  /** Texte enrichi du back-office (cf. TexteRiche). */
  texte: string;
  publieLe: string; // ISO 8601
  modifieLe: string; // ISO 8601
  image?: Required<Image>;
  fichier?: FichierJoint;
  /** Versions traduites, par code de langue. */
  traductions: Record<string, { titre: string; texte: string }>;
};

/** Signature d'un article. Sans auteur, il est signé par le club. */
export type AuteurArticle = {
  nom: string;
  fonction: string;
  /** Présentation en fin d'article ; vide : pas de bloc « À propos de l'auteur ». */
  bio: string;
};

/**
 * Contenu d'un article : une suite de blocs. `id` relie chaque bloc à sa
 * traduction. Les textes acceptent la mise en forme de TexteRiche là où
 * c'est précisé.
 */
export type BlocArticle = { id: string } & (
  | { type: "titre"; niveau: 2 | 3; texte: string }
  /** Texte enrichi. */
  | { type: "texte"; texte: string }
  | { type: "image"; image: Required<Image> | null; legende: string }
  /** Encadré de résumé : un point par ligne. */
  | { type: "essentiel"; texte: string }
  | { type: "conseil"; texte: string; nom: string; fonction: string }
  /** La première ligne porte les en-têtes. */
  | { type: "tableau"; lignes: string[][]; legende: string }
  /** Réponses en texte enrichi. */
  | { type: "faq"; questions: { question: string; reponse: string }[] }
  | { type: "bouton"; titre: string; libelle: string; lien: string }
  /** « À lire aussi » : identifiant d'un autre article. */
  | { type: "lien"; article: string }
  | { type: "fichier"; fichier: FichierJoint | null }
);

export type TraductionArticle = {
  titre: string;
  chapo: string;
  imageAlt: string;
  imageLegende: string;
  /** Fonction de l'auteur (« State-qualified instructor »). */
  fonction: string;
  bio: string;
  titreGoogle: string;
  descriptionGoogle: string;
  /** Blocs traduits, par identifiant du bloc français. */
  blocs: Record<string, BlocArticle>;
};

/** Thème du Journal : une page qui liste ses articles. */
export type CategorieJournal = {
  id: string;
  slug: string;
  nom: string;
  description: string;
  titreGoogle: string;
  descriptionGoogle: string;
  traductions: Record<string, { nom: string; description: string; titreGoogle: string; descriptionGoogle: string }>;
};

/** Article paru du Journal. */
export type Article = {
  id: string;
  slug: string;
  categorie: CategorieJournal;
  titre: string;
  chapo: string;
  auteur: AuteurArticle | null;
  image: (Required<Image> & { legende: string }) | null;
  blocs: BlocArticle[];
  motsCles: string[];
  /** Article mis en avant en haut du Journal (un seul). */
  alaUne: boolean;
  /** Guide de référence de sa catégorie (un seul par catégorie). */
  pilier: boolean;
  titreGoogle: string;
  descriptionGoogle: string;
  publieLe: string; // ISO 8601
  modifieLe: string; // ISO 8601
  traductions: Record<string, TraductionArticle>;
};

export type StatutCompetition = "brouillon" | "publie";

export type CategorieCompetition = "club" | "grand-prix" | "seniors";

/** Compétition du club, telle que saisie dans le back-office. */
export type Competition = {
  id: string;
  slug: string;
  nom: string;
  dateDebut: string; // ISO (date)
  dateFin?: string;
  formule: string;
  depart: string;
  trous: string;
  indexMaximum?: string;
  categories?: string;
  sponsor?: string;
  inscriptionOuverture?: string;
  inscriptionCloture?: string;
  places?: number;
  inscrits: number;
  modeInscription?: string;
  droitJeuMembres?: string;
  droitJeuVisiteurs?: string;
  inclus?: string;
  description?: string;
  afficheUrl?: string;
  categorie: CategorieCompetition;
  /** Ouverte aux visiteurs (badge « Ouvert à tous »). */
  ouverteVisiteurs: boolean;
  /** Vainqueurs, affichés avec les résultats. */
  vainqueurs?: string;
  statut: StatutCompetition;
  resultatsUrl?: string;
  resultatsPublies: boolean;
  /** Règlement en PDF (/fichiers/…). */
  reglementUrl?: string;
  /** Proposée dans « Prochaines compétitions » de l'accueil (vrai par défaut). */
  miseEnAvant?: boolean;
  /** Annoncée dans le bandeau pendant les inscriptions. */
  annonceBandeau?: boolean;
};

/** État dérivé des dates, calculé côté serveur pour rester déterministe. */
/**
 * État d'inscription, déduit de la fenêtre d'inscription :
 * avant l'ouverture, pendant, puis après la clôture.
 */
export type EtatCompetition = {
  cle: "a-venir" | "ouverte" | "terminee";
  libelle: string;
  ton: "vert" | "ambre" | "neutre";
  action: string;
};

export type CompetitionAvecEtat = Competition & { etat: EtatCompetition };

export type Tarif = {
  id: string;
  libelle: string;
  detail?: string;
  prix: number; // en euros
  unite?: string; // ex. « / personne », « / an »
  categorie: "green-fee" | "abonnement" | "academie" | "location";
};

export type Trou = {
  numero: number;
  par: number;
  longueurs: { serie: string; metres: number }[];
  description?: string;
  image?: Image;
};

/**
 * Bandeau d'information affiché en haut du site public.
 * Édité depuis le back-office (/admin) ; le champ libre `message` est le seul
 * modifiable pour l'instant, le reste viendra avec l'API.
 */
export type Bandeau = {
  actif: boolean;
  /** Compétition annoncée pendant ses inscriptions : la phrase est composée dans la langue de la page. */
  annonce?: { nom: string; limite: string };
  message: string;
  lien?: { label: string; href: string };
  publieLe?: string; // ISO 8601
};

/**
 * Carte du bloc « Green fees » de l'accueil.
 * `prix` est une chaîne déjà formatée (« 85€ », « dès 45€ ») : les cartes
 * mélangent montants fermes et tarifs d'appel, et c'est le club qui rédige.
 */
export type FormuleAccueil = {
  id: string;
  titre: string;
  prix: string;
  detail: string;
};

/** Une installation du domaine et son état, pour le menu « Informations sur le parcours ». */
export type Installation = {
  cle: string;
  libelle: string;
  groupe: number;
  type: "ouverture" | "autorisation";
  feminin: boolean;
  /** État courant parmi ceux de `optionsStatut` (lib/statut). */
  etat?: string;
  /** Déduit de l'état : vrai sauf fermé ou interdit. */
  actif: boolean;
  /** Repère affiché sous le nom dans le back-office (« Courts 1 et 2 »). */
  description?: string | null;
  /** Remplace « Ouvert » quand l'installation l'est (« 8h – 19h », « Ouvert midi »). */
  precision: string | null;
  /** Dernière publication par l'accueil (ISO). */
  majLe: string;
};

/** Pop-up marketing (une seule à la fois). `version` change à chaque publication. */
export type Popup = {
  actif: boolean;
  titre: string;
  texte: string;
  boutonLibelle?: string;
  boutonLien?: string;
  debut?: string; // AAAA-MM-JJ
  fin?: string; // AAAA-MM-JJ
  afficheUrl?: string;
  version: string;
};
