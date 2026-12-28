import { versDatetimeLocal } from "@/lib/admin/brouillon-competition";
import { etatActualite, type EtatActualite } from "@/lib/admin/brouillon-actualite";
import { slugifier } from "@/lib/admin/formulaire-competition";
import type { BlocArticle, TraductionArticle } from "@/lib/api/types";
import type { FicheArticle } from "@/lib/contenu/stockage";
import { blocTraduit, nombreMots, textesBloc } from "@/lib/journal";

/**
 * Article tel que l'édite le back-office, partagé par l'éditeur et l'action
 * serveur. La date est au format d'un champ datetime-local, heure de Paris.
 */
export type BrouillonArticle = Omit<FicheArticle, "id" | "statut" | "publieLe" | "modifieLe" | "traductions"> & {
  id: string | null;
  publieLe: string;
  anglais: TraductionArticle;
};

type ImageDeposee = { grande: string; petite: string; largeur: number; hauteur: number };

/** Fichiers envoyés juste avant l'enregistrement (cf. `deposerFichier`), par bloc. */
export type DepotsArticle = {
  une?: ImageDeposee;
  images: Record<string, ImageDeposee>;
  fichiers: Record<string, { depose: string; extension: string; taille: number }>;
};

/** « À actualiser » : en ligne, mais plus touché depuis un an. */
export type EtatArticle = EtatActualite | "ancienne";

const UN_AN = 365 * 24 * 3600 * 1000;

export function etatArticle(fiche: Pick<FicheArticle, "statut" | "publieLe" | "modifieLe">, maintenant: number): EtatArticle {
  const etat = etatActualite(fiche, maintenant);
  return etat === "publiee" && maintenant - new Date(fiche.modifieLe).getTime() > UN_AN ? "ancienne" : etat;
}

export const etatsArticle: Record<EtatArticle, { libelle: string; ton: "vert" | "bleu" | "gris" | "ambre" }> = {
  publiee: { libelle: "Publié", ton: "vert" },
  programmee: { libelle: "Programmé", ton: "bleu" },
  brouillon: { libelle: "Brouillon", ton: "gris" },
  ancienne: { libelle: "À actualiser", ton: "ambre" },
};

export const traductionVide = (): TraductionArticle => ({
  titre: "",
  chapo: "",
  imageAlt: "",
  imageLegende: "",
  fonction: "",
  bio: "",
  titreGoogle: "",
  descriptionGoogle: "",
  blocs: {},
});

/** Bloc neuf, avec la place d'une première ligne là où il en faut une. */
export function nouveauBloc(type: BlocArticle["type"], niveau: 2 | 3 = 2): BlocArticle {
  const id = crypto.randomUUID().slice(0, 8);
  switch (type) {
    case "titre":
      return { id, type, niveau, texte: "" };
    case "texte":
    case "essentiel":
      return { id, type, texte: "" };
    case "image":
      return { id, type, image: null, legende: "" };
    case "conseil":
      return { id, type, texte: "", nom: "", fonction: "" };
    case "tableau":
      return { id, type, lignes: [["", ""], ["", ""], ["", ""]], legende: "" };
    case "faq":
      return { id, type, questions: [{ question: "", reponse: "" }] };
    case "bouton":
      return { id, type, titre: "", libelle: "", lien: "" };
    case "lien":
      return { id, type, article: "" };
    case "fichier":
      return { id, type, fichier: null };
  }
}

export const brouillonArticleVide = (categorie: string): BrouillonArticle => ({
  id: null,
  slug: "",
  categorie,
  titre: "",
  chapo: "",
  auteur: null,
  image: null,
  blocs: [nouveauBloc("texte")],
  motsCles: [],
  alaUne: false,
  pilier: false,
  motCle: "",
  titreGoogle: "",
  descriptionGoogle: "",
  publieLe: "",
  anglais: traductionVide(),
});

export function versBrouillonArticle(fiche: FicheArticle): BrouillonArticle {
  return {
    id: fiche.id,
    slug: fiche.slug,
    categorie: fiche.categorie,
    titre: fiche.titre,
    chapo: fiche.chapo,
    auteur: fiche.auteur,
    image: fiche.image,
    blocs: fiche.blocs.length ? fiche.blocs : [nouveauBloc("texte")],
    motsCles: fiche.motsCles,
    alaUne: fiche.alaUne,
    pilier: fiche.pilier,
    motCle: fiche.motCle,
    titreGoogle: fiche.titreGoogle,
    descriptionGoogle: fiche.descriptionGoogle,
    publieLe: versDatetimeLocal(fiche.publieLe),
    anglais: fiche.traductions.en ?? traductionVide(),
  };
}

/** Bloc sans rien dedans : retiré à l'enregistrement. */
export function blocVide(bloc: BlocArticle): boolean {
  if (bloc.type === "image") return !bloc.image;
  if (bloc.type === "fichier") return !bloc.fichier;
  if (bloc.type === "lien") return !bloc.article;
  return textesBloc(bloc).every((texte) => !texte.trim()) && !(bloc.type === "bouton" && bloc.lien.trim());
}

/** Vrai dès qu'un texte anglais est saisi, même partiel. */
export const anglaisCommence = ({ blocs, ...textes }: TraductionArticle) =>
  Object.values(textes).some((texte) => texte.trim()) || Object.values(blocs).some((bloc) => textesBloc(bloc).some((t) => /\p{L}/u.test(t)));

/** Blocs français dont l'anglais manque ou est incomplet. */
export const blocsATraduire = (b: Pick<BrouillonArticle, "blocs" | "anglais">) =>
  b.blocs.filter((bloc) => !blocVide(bloc) && !blocTraduit(bloc, b.anglais.blocs[bloc.id])).length;

/** Ce qui manque pour publier ; un brouillon n'exige que le titre. */
export function manquantsArticle(b: BrouillonArticle): string[] {
  const blocs = b.blocs.filter((bloc) => !blocVide(bloc));
  return [
    !b.titre.trim() && "le titre",
    !b.chapo.trim() && "l'introduction",
    !blocs.length && "le contenu",
    b.image && !b.image.alt.trim() && "la description de l'image principale",
    blocs.some((bloc) => bloc.type === "image" && !bloc.image?.alt.trim()) && "la description de chaque image",
    blocs.some((bloc) => bloc.type === "bouton" && !(bloc.libelle.trim() && bloc.lien.trim())) && "le texte et le lien du bouton",
    blocs.some((bloc) => bloc.type === "faq" && bloc.questions.some((q) => Boolean(q.question.trim()) !== Boolean(q.reponse.trim()))) &&
      "la question ou la réponse laissée vide",
    b.auteur && !b.auteur.nom.trim() && "le nom de l'auteur",
  ].filter((x): x is string => Boolean(x));
}

/* ─── Référencement ──────────────────────────────────────────────────── */

export const TITRE_GOOGLE_MAX = 60;
export const DESCRIPTION_GOOGLE_MAX = 155;

export type Controle = { ok: boolean; texte: string };

/** Mots utiles comparés sans accents ni ordre : « golf débuter Aix » trouve « Débuter le golf à Aix ». */
const contient = (texte: string, motCle: string) => {
  const mots = slugifier(texte).split("-");
  return slugifier(motCle)
    .split("-")
    .filter((mot) => mot.length > 2)
    .every((mot) => mots.some((m) => m.startsWith(mot)));
};

/** Sections (titres principaux ou secondaires) sans rien dessous. */
export function sectionsVides(blocs: BlocArticle[]): string[] {
  const utiles = blocs.filter((bloc) => !blocVide(bloc));
  return utiles.flatMap((bloc, i) => {
    if (bloc.type !== "titre") return [];
    const suivant = utiles[i + 1];
    const vide = !suivant || (suivant.type === "titre" && suivant.niveau <= bloc.niveau);
    return vide ? [bloc.texte] : [];
  });
}

/** Vérifications simples, faites sur ce qui est écrit : elles guident, elles ne garantissent aucun classement. */
export function controlesGoogle(b: BrouillonArticle): { score: number; controles: Controle[] } {
  const blocs = b.blocs.filter((bloc) => !blocVide(bloc));
  const titres = blocs.flatMap((bloc) => (bloc.type === "titre" ? [bloc.niveau] : []));
  const images = blocs.flatMap((bloc) => (bloc.type === "image" && bloc.image ? [bloc.image] : []));
  const toutesImages = b.image ? [b.image, ...images] : images;
  const decrites = toutesImages.filter((image) => image.alt.trim()).length;
  const mots = nombreMots(b.chapo, blocs);
  const motCle = b.motCle.trim();
  const slug = b.slug || slugifier(b.titre);
  const titreGoogle = b.titreGoogle.trim() || b.titre.trim();
  const description = b.descriptionGoogle.trim() || b.chapo.trim();
  const premier = blocs.find((bloc) => bloc.type === "texte");
  const liens = blocs.filter(
    (bloc) => (bloc.type === "bouton" && bloc.lien) || (bloc.type === "texte" && /\]\(\/[^)]*\)/.test(bloc.texte)) || bloc.type === "lien",
  ).length;
  const vides = sectionsVides(b.blocs);

  const controles: Controle[] = [
    { ok: Boolean(motCle), texte: motCle ? "Expression visée choisie" : "Choisissez l'expression à viser sur Google" },
    { ok: Boolean(motCle) && contient(b.titre, motCle), texte: "Expression visée dans le titre" },
    { ok: Boolean(motCle) && contient(slug, motCle), texte: "Expression visée dans l'adresse" },
    {
      ok: Boolean(motCle) && contient(`${b.chapo} ${premier?.type === "texte" ? premier.texte : ""}`, motCle),
      texte: "Expression visée dans l'introduction ou le premier texte",
    },
    {
      ok: Boolean(titreGoogle) && titreGoogle.length <= TITRE_GOOGLE_MAX,
      texte: titreGoogle.length > TITRE_GOOGLE_MAX ? `Titre Google trop long (${titreGoogle.length} caractères sur ${TITRE_GOOGLE_MAX})` : "Titre Google de la bonne longueur",
    },
    {
      ok: description.length >= 70 && description.length <= DESCRIPTION_GOOGLE_MAX,
      texte:
        description.length > DESCRIPTION_GOOGLE_MAX
          ? `Description Google trop longue (${description.length} caractères sur ${DESCRIPTION_GOOGLE_MAX})`
          : description.length < 70
            ? "Description Google trop courte (70 caractères au moins)"
            : "Description Google de la bonne longueur",
    },
    { ok: mots >= 300, texte: mots >= 300 ? `${mots} mots` : `${mots} mots : visez 300 au moins` },
    {
      ok: titres.filter((niveau) => niveau === 2).length >= 2 && titres[0] !== 3,
      texte: titres[0] === 3 ? "Un sous-titre arrive avant le premier titre" : "Au moins deux titres pour découper le texte",
    },
    {
      ok: toutesImages.length > 0 && decrites === toutesImages.length,
      texte: toutesImages.length ? `${decrites} image${decrites > 1 ? "s" : ""} sur ${toutesImages.length} avec une description` : "Ajoutez au moins une image",
    },
    { ok: liens > 0, texte: liens ? "Lien vers une page du site ou un autre article" : "Ajoutez un lien vers une page du site ou un autre article" },
    {
      ok: titres.length > 0 && vides.length === 0,
      texte: vides.length ? `Section vide : « ${vides[0]} »` : titres.length ? "Aucune section vide" : "Ajoutez du texte sous chaque titre",
    },
  ];
  return { score: Math.round((controles.filter((c) => c.ok).length / controles.length) * 100), controles };
}
