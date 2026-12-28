"use server";

import { updateTag } from "next/cache";

import { tags } from "@/lib/api/content";
import type { BlocArticle, TraductionArticle } from "@/lib/api/types";
import { etatActualite } from "@/lib/admin/brouillon-actualite";
import {
  anglaisCommence,
  blocVide,
  DESCRIPTION_GOOGLE_MAX,
  manquantsArticle,
  versBrouillonArticle,
  type BrouillonArticle,
  type DepotsArticle,
} from "@/lib/admin/brouillon-article";
import { slugifier } from "@/lib/admin/formulaire-competition";
import { lienAutorise } from "@/lib/admin/popup";
import { exigerUtilisateur } from "@/lib/admin/session";
import { commiter, type Changement } from "@/lib/contenu/depot";
import { cheminsFichiers, EMPREINTE, entier, ranger, slugDisponible } from "@/lib/contenu/fiches";
import { cheminDansDepot, cheminsContenu, lireDans, versJson, type FicheArticle } from "@/lib/contenu/stockage";
import { extensionAcceptee } from "@/lib/contenu/types-fichiers";
import { isoDepuisParis } from "@/lib/format";
import { variantePetite } from "@/lib/images-optimisees";
import { LIMITES_ARTICLE as MAX } from "@/lib/journal";

type Resultat = { ok: boolean; message: string };

export type ResultatArticle = { ok: true; message: string; fiche: FicheArticle } | { ok: false; message: string };

const ligne = (valeur: unknown, max: number = MAX.ligne) =>
  String(valeur ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
const paragraphes = (valeur: unknown, max: number = MAX.texte) => String(valeur ?? "").replace(/\r/g, "").trim().slice(0, max);
const liste = (valeur: unknown): unknown[] => (Array.isArray(valeur) ? valeur : []);

/**
 * Bloc reçu du navigateur, ramené à sa forme exacte : rien d'inattendu n'entre
 * dans le dépôt. Les adresses d'image et de fichier sont vérifiées plus loin.
 */
function nettoyerBloc(recu: unknown): BlocArticle | null {
  const b = (recu ?? {}) as Record<string, unknown> & { type?: BlocArticle["type"] };
  const id = /^[\w-]{1,40}$/.test(String(b.id)) ? String(b.id) : crypto.randomUUID().slice(0, 8);
  switch (b.type) {
    case "titre":
      return { id, type: "titre", niveau: b.niveau === 3 ? 3 : 2, texte: ligne(b.texte, MAX.titreBloc) };
    case "texte":
    case "essentiel":
      return { id, type: b.type, texte: paragraphes(b.texte) };
    case "image": {
      const image = b.image as Extract<BlocArticle, { type: "image" }>["image"];
      return {
        id,
        type: "image",
        image: image ? { url: String(image.url ?? ""), alt: ligne(image.alt, 160), width: entier(image.width), height: entier(image.height) } : null,
        legende: ligne(b.legende),
      };
    }
    case "conseil":
      return { id, type: "conseil", texte: paragraphes(b.texte, 1000), nom: ligne(b.nom, 80), fonction: ligne(b.fonction, 80) };
    case "tableau": {
      const lignes = liste(b.lignes)
        .slice(0, MAX.lignesTableau)
        .map((l) => liste(l).slice(0, MAX.colonnes).map((cellule) => ligne(cellule)));
      const colonnes = Math.max(1, ...lignes.map((l) => l.length));
      return {
        id,
        type: "tableau",
        lignes: lignes.map((l) => Array.from({ length: colonnes }, (_, i) => l[i] ?? "")),
        legende: ligne(b.legende),
      };
    }
    case "faq":
      return {
        id,
        type: "faq",
        questions: liste(b.questions)
          .slice(0, MAX.questions)
          .map((q) => ({
            question: ligne((q as { question?: unknown })?.question),
            reponse: paragraphes((q as { reponse?: unknown })?.reponse, 2000),
          })),
      };
    case "bouton": {
      const lien = ligne(b.lien, 500);
      return { id, type: "bouton", titre: ligne(b.titre, 120), libelle: ligne(b.libelle, 40), lien: lienAutorise(lien) ? lien : "" };
    }
    case "lien":
      return { id, type: "lien", article: ligne(b.article, 60) };
    case "fichier": {
      const fichier = b.fichier as Extract<BlocArticle, { type: "fichier" }>["fichier"];
      return {
        id,
        type: "fichier",
        fichier: fichier ? { url: String(fichier.url ?? ""), nom: ligne(fichier.nom, 100), taille: entier(fichier.taille) } : null,
      };
    }
    default:
      return null;
  }
}

const nettoyerBlocs = (recus: unknown) =>
  liste(recus)
    .slice(0, MAX.blocs)
    .map(nettoyerBloc)
    .filter((bloc): bloc is BlocArticle => bloc !== null);

function nettoyerTraduction(recue: TraductionArticle | undefined, blocs: BlocArticle[]): TraductionArticle {
  const traduits = blocs.flatMap((bloc) => {
    const traduit = nettoyerBloc(recue?.blocs?.[bloc.id]);
    return traduit?.type === bloc.type ? [[bloc.id, { ...traduit, id: bloc.id }] as const] : [];
  });
  return {
    titre: ligne(recue?.titre, MAX.titre),
    chapo: ligne(recue?.chapo, MAX.chapo),
    imageAlt: ligne(recue?.imageAlt, 160),
    imageLegende: ligne(recue?.imageLegende),
    fonction: ligne(recue?.fonction, 80),
    bio: paragraphes(recue?.bio, MAX.bio),
    titreGoogle: ligne(recue?.titreGoogle, 100),
    descriptionGoogle: ligne(recue?.descriptionGoogle, DESCRIPTION_GOOGLE_MAX + 100),
    blocs: Object.fromEntries(traduits),
  };
}

/** Images et fichiers d'un article dans le dépôt. */
const fichiersDe = (fiche: Pick<FicheArticle, "image" | "blocs"> | undefined) =>
  cheminsFichiers(
    [fiche?.image?.url, ...(fiche?.blocs ?? []).map((bloc) => (bloc.type === "image" ? bloc.image?.url : undefined))],
    (fiche?.blocs ?? []).map((bloc) => (bloc.type === "fichier" ? bloc.fichier?.url : undefined)),
  );

/**
 * Une seule une pour le Journal, un seul guide par catégorie : l'article en
 * ligne prend la place de celui qui l'occupait. Les brouillons et les programmés
 * gardent leur réglage sans toucher à la une en cours : à leur parution, le plus
 * récent l'emporte sur le site.
 */
function seulEnTete(fiches: FicheArticle[], fiche: FicheArticle) {
  const enLigne = (f: FicheArticle) => etatActualite(f, Date.now()) === "publiee";
  if (!enLigne(fiche)) return fiches;
  return fiches.map((autre) =>
    autre.id === fiche.id || !enLigne(autre)
      ? autre
      : {
          ...autre,
          alaUne: autre.alaUne && !fiche.alaUne,
          pilier: autre.pilier && !(fiche.pilier && autre.categorie === fiche.categorie),
        },
  );
}

/**
 * Enregistre un article, en brouillon ou publié, avec ses images et fichiers :
 * tout part dans un seul commit, les fichiers remplacés quittent le dépôt.
 * Renvoie la fiche enregistrée, sur laquelle l'éditeur continue.
 */
export async function sauvegarderArticle(
  recu: BrouillonArticle,
  statut: "publie" | "brouillon",
  depots: DepotsArticle,
): Promise<ResultatArticle> {
  await exigerUtilisateur();

  const titre = ligne(recu?.titre, MAX.titre);
  if (!titre) return { ok: false, message: "Donnez un titre à l'article." };
  if (recu.publieLe && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(recu.publieLe)) {
    return { ok: false, message: "La date de publication est incomplète." };
  }

  const imagesDeposees = [depots?.une, ...Object.values(depots?.images ?? {})].filter((d) => d !== undefined);
  const fichiersDeposes = Object.values(depots?.fichiers ?? {});
  if (
    !imagesDeposees.every((d) => EMPREINTE.test(d.grande) && EMPREINTE.test(d.petite)) ||
    !fichiersDeposes.every((d) => EMPREINTE.test(d.depose) && extensionAcceptee(`x.${d.extension}`))
  ) {
    return { ok: false, message: "Une image ou un fichier n'a pas été reçu. Choisissez-le de nouveau." };
  }

  const b: BrouillonArticle = {
    id: recu.id,
    slug: slugifier(ligne(recu.slug, 120)),
    categorie: ligne(recu.categorie, 60),
    titre,
    chapo: ligne(recu.chapo, MAX.chapo),
    auteur: recu.auteur
      ? { nom: ligne(recu.auteur.nom, 80), fonction: ligne(recu.auteur.fonction, 80), bio: paragraphes(recu.auteur.bio, MAX.bio) }
      : null,
    image: recu.image
      ? {
          url: String(recu.image.url ?? ""),
          alt: ligne(recu.image.alt, 160),
          legende: ligne(recu.image.legende),
          width: entier(recu.image.width),
          height: entier(recu.image.height),
        }
      : null,
    blocs: nettoyerBlocs(recu.blocs),
    motsCles: [...new Set(liste(recu.motsCles).map((mot) => ligne(mot, 40)).filter(Boolean))].slice(0, MAX.motsCles),
    alaUne: recu.alaUne === true,
    pilier: recu.pilier === true,
    motCle: ligne(recu.motCle, 80),
    titreGoogle: ligne(recu.titreGoogle, 100),
    descriptionGoogle: ligne(recu.descriptionGoogle, DESCRIPTION_GOOGLE_MAX + 100),
    publieLe: recu.publieLe,
    anglais: { blocs: {} } as TraductionArticle,
  };
  b.anglais = nettoyerTraduction(recu.anglais, b.blocs);

  const manquants = manquantsArticle(b);
  if (statut === "publie" && manquants.length) {
    return { ok: false, message: `Pour publier, il manque ${manquants.join(", ")}.` };
  }

  let id = b.id;
  let fiche = null as FicheArticle | null;
  let refus = null as string | null;
  let dejaPublie = false as boolean;
  let programme = false as boolean;

  try {
    await commiter(`Back-office : article « ${titre} »`, async (lire) => {
      const [fiches, categories] = await Promise.all([lireDans(lire, "articles"), lireDans(lire, "categories")]);
      // `b.id`, et non `id` : une création rejouée (publication concurrente) reste une création.
      const existant = b.id ? fiches.find((f) => f.id === b.id) : undefined;
      refus =
        b.id && !existant
          ? "Cet article n'existe plus. Rechargez la page."
          : categories.some((c) => c.id === b.categorie)
            ? null
            : "Cette catégorie n'existe plus. Choisissez-en une autre.";
      if (refus) return null;

      id ??= crypto.randomUUID();
      const maintenant = new Date();
      const horodatage = maintenant.getTime();
      // L'adresse ne bouge plus une fois l'article paru : les liens partagés restent bons.
      const paru = Boolean(existant?.publieLe && new Date(existant.publieLe).getTime() <= horodatage);
      const slug = existant && paru ? existant.slug : slugDisponible(fiches, b.slug || slugifier(titre) || "article", id);

      const changements: Changement[] = [];
      const enPlace = new Set(fichiersDe(existant));
      const connu = (url: string) => enPlace.has(cheminDansDepot(url) ?? "");
      let rang = 0;
      const rangerImage = (depot: NonNullable<DepotsArticle["une"]>) => {
        const url = `/fichiers/articles/${slug}-${horodatage}-${(rang += 1)}-1600.jpg`;
        changements.push(
          { chemin: cheminDansDepot(url)!, depose: depot.grande },
          { chemin: cheminDansDepot(variantePetite(url))!, depose: depot.petite },
        );
        return { url, width: entier(depot.largeur), height: entier(depot.hauteur) };
      };

      const { publieLe, anglais, image: une, ...champs } = b;
      const image = une && (depots?.une ? { ...une, ...rangerImage(depots.une) } : connu(une.url) ? une : null);
      const blocs = b.blocs
        .map((bloc): BlocArticle => {
          if (bloc.type === "image" && bloc.image) {
            const depot = depots?.images?.[bloc.id];
            return { ...bloc, image: depot ? { ...bloc.image, ...rangerImage(depot) } : connu(bloc.image.url) ? bloc.image : null };
          }
          if (bloc.type === "fichier" && bloc.fichier) {
            const depot = depots?.fichiers?.[bloc.id];
            const nom = bloc.fichier.nom || titre;
            if (!depot) return { ...bloc, fichier: connu(bloc.fichier.url) ? { ...bloc.fichier, nom } : null };
            const url = `/fichiers/articles/${slugifier(nom) || slug}-${horodatage}-${(rang += 1)}.${extensionAcceptee(`x.${depot.extension}`)}`;
            changements.push({ chemin: cheminDansDepot(url)!, depose: depot.depose });
            return { ...bloc, fichier: { url, nom, taille: entier(depot.taille) } };
          }
          return bloc;
        })
        .filter((bloc) => !blocVide(bloc));

      const autresLangues = Object.fromEntries(Object.entries(existant?.traductions ?? {}).filter(([code]) => code !== "en"));
      fiche = {
        ...champs,
        id,
        slug,
        image,
        blocs,
        statut,
        publieLe: publieLe ? isoDepuisParis(publieLe) : statut === "publie" ? maintenant.toISOString() : null,
        modifieLe: maintenant.toISOString(),
        traductions: anglaisCommence(anglais) ? { ...autresLangues, en: anglais } : autresLangues,
      };
      programme = statut === "publie" && new Date(fiche.publieLe!).getTime() > horodatage;
      dejaPublie = existant?.statut === "publie" && paru;

      // Fichiers remplacés ou retirés : ils quittent le dépôt (restent dans l'historique).
      const gardes = fichiersDe(fiche);
      for (const chemin of enPlace) if (!gardes.includes(chemin)) changements.push({ chemin, contenu: null });

      const nouvelle = fiche;
      const suivantes = existant ? fiches.map((f) => (f.id === id ? nouvelle : f)) : [nouvelle, ...fiches];
      changements.push({ chemin: cheminsContenu.articles, contenu: versJson(ranger(seulEnTete(suivantes, nouvelle))) });
      return changements;
    });
  } catch (erreur) {
    console.error("Enregistrement de l'article impossible", erreur);
    return { ok: false, message: "L'enregistrement a échoué. Votre saisie est gardée, réessayez dans un instant." };
  }
  if (refus || !fiche) return { ok: false, message: refus ?? "L'enregistrement a échoué. Réessayez dans un instant." };

  updateTag(tags.articles);
  return {
    ok: true,
    fiche,
    message:
      statut === "brouillon"
        ? "Brouillon enregistré."
        : programme
          ? "Article programmé."
          : dejaPublie
            ? "Article mis à jour sur le site."
            : "Article publié sur le site.",
  };
}

/** Publie un article depuis la liste, ou le repasse en brouillon (retiré du site). */
export async function changerStatutArticle(id: string, statut: "publie" | "brouillon"): Promise<Resultat> {
  await exigerUtilisateur();
  let refus = null as string | null;
  let programme = false as boolean;

  try {
    await commiter("Back-office : statut d'un article", async (lire) => {
      const fiches = await lireDans(lire, "articles");
      const fiche = fiches.find((f) => f.id === id);
      if (!fiche) {
        refus = "Cet article n'existe plus.";
        return null;
      }
      if (fiche.statut === statut) return null;
      const manquants = statut === "publie" ? manquantsArticle(versBrouillonArticle(fiche)) : [];
      if (manquants.length) {
        refus = `Pour publier, il manque ${manquants.join(", ")}.`;
        return null;
      }
      const publieLe = statut === "publie" ? (fiche.publieLe ?? new Date().toISOString()) : fiche.publieLe;
      programme = statut === "publie" && new Date(publieLe!).getTime() > Date.now();
      const nouvelle = { ...fiche, statut, publieLe };
      const suivantes = fiches.map((f) => (f.id === id ? nouvelle : f));
      return [{ chemin: cheminsContenu.articles, contenu: versJson(ranger(seulEnTete(suivantes, nouvelle))) }];
    });
  } catch (erreur) {
    console.error("Changement de statut impossible", erreur);
    return { ok: false, message: "L'opération a échoué. Réessayez dans un instant." };
  }
  if (refus) return { ok: false, message: refus };

  updateTag(tags.articles);
  return {
    ok: true,
    message: statut === "brouillon" ? "Article repassé en brouillon." : programme ? "Article programmé." : "Article publié sur le site.",
  };
}

/** Supprime un article, ses images et ses fichiers. */
export async function supprimerArticle(id: string): Promise<Resultat> {
  await exigerUtilisateur();

  try {
    await commiter("Back-office : suppression d'un article", async (lire) => {
      const fiches = await lireDans(lire, "articles");
      const fiche = fiches.find((f) => f.id === id);
      if (!fiche) return null;
      return [
        { chemin: cheminsContenu.articles, contenu: versJson(fiches.filter((f) => f.id !== id)) },
        ...fichiersDe(fiche).map((chemin) => ({ chemin, contenu: null })),
      ];
    });
  } catch (erreur) {
    console.error("Suppression de l'article impossible", erreur);
    return { ok: false, message: "La suppression a échoué. Réessayez dans un instant." };
  }

  updateTag(tags.articles);
  return { ok: true, message: "Article supprimé." };
}
