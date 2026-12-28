"use server";

import { updateTag } from "next/cache";

import { tags } from "@/lib/api/content";
import { LONGUEUR_MAX_TEXTE_ACTU, LONGUEUR_MAX_TITRE_ACTU } from "@/lib/actualites";
import { manquantsActualite, type BrouillonActualite, type DepotsActualite } from "@/lib/admin/brouillon-actualite";
import { slugifier } from "@/lib/admin/formulaire-competition";
import { exigerUtilisateur } from "@/lib/admin/session";
import { commiter, deposer, type Changement } from "@/lib/contenu/depot";
import { cheminsFichiers, EMPREINTE, entier, ranger, slugDisponible } from "@/lib/contenu/fiches";
import {
  cheminDansDepot,
  cheminsContenu,
  lireDans,
  versJson,
  type FicheActualite,
} from "@/lib/contenu/stockage";
import { contenuConforme, extensionAcceptee, TAILLE_MAX_FICHIER } from "@/lib/contenu/types-fichiers";
import { isoDepuisParis } from "@/lib/format";
import { variantePetite } from "@/lib/images-optimisees";

type Resultat = { ok: boolean; message: string };

export type ResultatDepot =
  | { ok: true; depose: string; extension: string; taille: number }
  | { ok: false; message: string };

/**
 * Reçoit un fichier et le confie à GitHub sans rien publier : il rejoint le
 * site avec l'enregistrement de l'actualité, qui cite son empreinte.
 */
export async function deposerFichier(formData: FormData): Promise<ResultatDepot> {
  await exigerUtilisateur();

  const fichier = formData.get("fichier");
  if (!(fichier instanceof File) || fichier.size === 0) return { ok: false, message: "Ce fichier est vide." };
  if (fichier.size > TAILLE_MAX_FICHIER) return { ok: false, message: `« ${fichier.name} » dépasse 4 Mo.` };

  const extension = extensionAcceptee(fichier.name);
  if (!extension) return { ok: false, message: "Format non accepté : choisissez un PDF, un Word, un Excel ou une image." };

  const octets = new Uint8Array(await fichier.arrayBuffer());
  if (!contenuConforme(extension, octets)) {
    return { ok: false, message: `« ${fichier.name} » n'est pas un vrai fichier ${extension.toUpperCase()}, ou il est abîmé.` };
  }

  try {
    return { ok: true, depose: await deposer(octets), extension, taille: octets.length };
  } catch (erreur) {
    console.error("Dépôt du fichier impossible", erreur);
    return { ok: false, message: "L'envoi du fichier a échoué. Réessayez dans un instant." };
  }
}

/** Fichiers d'une actualité dans le dépôt. */
const fichiersDe = (fiche: Pick<FicheActualite, "image" | "fichier"> | undefined) =>
  cheminsFichiers([fiche?.image?.url], [fiche?.fichier?.url]);

export type ResultatActualite = { ok: true; message: string; id: string } | { ok: false; message: string };

/**
 * Enregistre une actualité, en brouillon ou publiée, avec son image et son
 * fichier joint : tout part dans un seul commit, les fichiers remplacés
 * quittent le dépôt.
 */
export async function sauvegarderActualite(
  b: BrouillonActualite,
  statut: "publie" | "brouillon",
  depots: DepotsActualite,
): Promise<ResultatActualite> {
  await exigerUtilisateur();

  const titre = String(b?.titre ?? "").trim();
  const texte = String(b?.texte ?? "").trim();
  const titreAnglais = String(b?.titreAnglais ?? "").trim();
  const texteAnglais = String(b?.texteAnglais ?? "").trim();

  if (!titre) return { ok: false, message: "Donnez un titre à l'actualité." };
  if (Math.max(titre.length, titreAnglais.length) > LONGUEUR_MAX_TITRE_ACTU) {
    return { ok: false, message: `Le titre dépasse ${LONGUEUR_MAX_TITRE_ACTU} caractères.` };
  }
  if (Math.max(texte.length, texteAnglais.length) > LONGUEUR_MAX_TEXTE_ACTU) {
    return { ok: false, message: `Le texte dépasse ${LONGUEUR_MAX_TEXTE_ACTU} caractères.` };
  }
  const manquants = manquantsActualite(b, Boolean(depots?.fichier));
  if (statut === "publie" && manquants.length) {
    return { ok: false, message: `Pour publier, renseignez ${manquants.join(", ")}.` };
  }
  if (b.publieLe && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(b.publieLe)) {
    return { ok: false, message: "La date de publication est incomplète." };
  }

  const { image: nouvelleImage, fichier: nouveauFichier } = depots ?? {};
  if (nouvelleImage && !(EMPREINTE.test(nouvelleImage.grande) && EMPREINTE.test(nouvelleImage.petite))) {
    return { ok: false, message: "L'image n'a pas été reçue. Choisissez-la de nouveau." };
  }
  const extension = nouveauFichier ? extensionAcceptee(`x.${nouveauFichier.extension}`) : null;
  if (nouveauFichier && !(EMPREINTE.test(nouveauFichier.depose) && extension)) {
    return { ok: false, message: "Le fichier n'a pas été reçu. Choisissez-le de nouveau." };
  }

  let id = b.id;
  let programmee = false as boolean;
  let dejaPubliee = false as boolean;
  let introuvable = false as boolean;

  try {
    await commiter(`Back-office : actualité « ${titre} »`, async (lire) => {
      const fiches = await lireDans(lire, "actualites");
      // `b.id`, et non `id` : une création rejouée (publication concurrente) reste une création.
      const existante = b.id ? fiches.find((f) => f.id === b.id) : undefined;
      if (b.id && !existante) {
        introuvable = true;
        return null;
      }
      id ??= crypto.randomUUID();
      const maintenant = new Date();
      const horodatage = maintenant.getTime();
      // L'adresse ne bouge plus une fois l'actu parue : les liens partagés restent bons.
      const parue = existante?.publieLe && new Date(existante.publieLe).getTime() <= horodatage;
      const slug = existante && parue ? existante.slug : slugDisponible(fiches, slugifier(titre) || "actualite", id);
      const changements: Changement[] = [];

      const alt = String(b.image?.alt ?? "").trim().slice(0, 160);
      let image: FicheActualite["image"] = b.image && existante?.image ? { ...existante.image, alt } : null;
      if (nouvelleImage) {
        const url = `/fichiers/actualites/${slug}-${horodatage}-1600.jpg`;
        changements.push(
          { chemin: cheminDansDepot(url)!, depose: nouvelleImage.grande },
          { chemin: cheminDansDepot(variantePetite(url))!, depose: nouvelleImage.petite },
        );
        image = { url, alt, width: entier(nouvelleImage.largeur), height: entier(nouvelleImage.hauteur) };
      }

      const nom = String(b.fichier?.nom ?? "").trim().slice(0, 100);
      let fichier: FicheActualite["fichier"] =
        b.fichier && existante?.fichier ? { ...existante.fichier, nom: nom || existante.fichier.nom } : null;
      if (nouveauFichier && extension) {
        const url = `/fichiers/actualites/${slugifier(nom) || slug}-${horodatage}.${extension}`;
        changements.push({ chemin: cheminDansDepot(url)!, depose: nouveauFichier.depose });
        fichier = { url, nom: nom || titre, taille: entier(nouveauFichier.taille) };
      }

      const fiche: FicheActualite = {
        id,
        slug,
        titre,
        texte,
        statut,
        publieLe: b.publieLe ? isoDepuisParis(b.publieLe) : statut === "publie" ? maintenant.toISOString() : null,
        modifieLe: maintenant.toISOString(),
        image,
        fichier,
        traductions: {
          ...existante?.traductions,
          ...(titreAnglais || texteAnglais ? { en: { titre: titreAnglais, texte: texteAnglais } } : {}),
        },
      };
      if (!titreAnglais && !texteAnglais) delete fiche.traductions.en;
      programmee = statut === "publie" && new Date(fiche.publieLe!).getTime() > horodatage;
      dejaPubliee = existante?.statut === "publie" && Boolean(parue);

      // Fichiers remplacés ou retirés : ils quittent le dépôt (restent dans l'historique).
      const gardes = fichiersDe(fiche);
      for (const chemin of fichiersDe(existante)) {
        if (!gardes.includes(chemin)) changements.push({ chemin, contenu: null });
      }

      const suivantes = existante ? fiches.map((f) => (f.id === id ? fiche : f)) : [fiche, ...fiches];
      changements.push({ chemin: cheminsContenu.actualites, contenu: versJson(ranger(suivantes)) });
      return changements;
    });
  } catch (erreur) {
    console.error("Enregistrement de l'actualité impossible", erreur);
    return { ok: false, message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }

  if (introuvable || !id) {
    return { ok: false, message: "Cette actualité n'existe plus. Rechargez la page." };
  }

  updateTag(tags.actualites);
  return {
    ok: true,
    id,
    message:
      statut === "brouillon"
        ? "Brouillon enregistré."
        : programmee
          ? "Actualité programmée."
          : dejaPubliee
            ? "Actualité mise à jour sur le site."
            : "Actualité publiée sur le site.",
  };
}

/** Publie une actualité ou la repasse en brouillon (retirée du site). */
export async function changerStatutActualite(id: string, statut: "publie" | "brouillon"): Promise<Resultat> {
  await exigerUtilisateur();
  let erreur = null as string | null;
  let programmee = false as boolean;

  try {
    await commiter("Back-office : statut d'une actualité", async (lire) => {
      const fiches = await lireDans(lire, "actualites");
      const fiche = fiches.find((f) => f.id === id);
      if (!fiche) {
        erreur = "Cette actualité n'existe plus.";
        return null;
      }
      if (fiche.statut === statut) return null;
      if (statut === "publie" && !fiche.texte && !fiche.fichier) {
        erreur = "Ajoutez un texte ou un fichier avant de publier.";
        return null;
      }
      const publieLe = statut === "publie" ? (fiche.publieLe ?? new Date().toISOString()) : fiche.publieLe;
      programmee = statut === "publie" && new Date(publieLe!).getTime() > Date.now();
      const suivantes = fiches.map((f) => (f.id === id ? { ...f, statut, publieLe } : f));
      return [{ chemin: cheminsContenu.actualites, contenu: versJson(ranger(suivantes)) }];
    });
  } catch (e) {
    console.error("Changement de statut impossible", e);
    return { ok: false, message: "L'opération a échoué. Réessayez dans un instant." };
  }
  if (erreur) return { ok: false, message: erreur };

  updateTag(tags.actualites);
  return {
    ok: true,
    message:
      statut === "brouillon"
        ? "Actualité repassée en brouillon."
        : programmee
          ? "Actualité programmée."
          : "Actualité publiée sur le site.",
  };
}

/** Supprime une actualité et ses fichiers. */
export async function supprimerActualite(id: string): Promise<Resultat> {
  await exigerUtilisateur();

  try {
    await commiter("Back-office : suppression d'une actualité", async (lire) => {
      const fiches = await lireDans(lire, "actualites");
      const fiche = fiches.find((f) => f.id === id);
      if (!fiche) return null;
      return [
        { chemin: cheminsContenu.actualites, contenu: versJson(fiches.filter((f) => f.id !== id)) },
        ...fichiersDe(fiche).map((chemin) => ({ chemin, contenu: null })),
      ];
    });
  } catch (e) {
    console.error("Suppression de l'actualité impossible", e);
    return { ok: false, message: "La suppression a échoué. Réessayez dans un instant." };
  }

  updateTag(tags.actualites);
  return { ok: true, message: "Actualité supprimée." };
}
