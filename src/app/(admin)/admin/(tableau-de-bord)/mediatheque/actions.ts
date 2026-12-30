"use server";

import { slugifier } from "@/lib/admin/formulaire-competition";
import { exigerUtilisateur } from "@/lib/admin/session";
import { CHEMIN_CONSTANTES } from "@/lib/cms/constantes";
import { commiter } from "@/lib/contenu/depot";
import { EMPREINTE, entier } from "@/lib/contenu/fiches";
import { listerMedias } from "@/lib/contenu/mediatheque";
import { cheminDansDepot, cheminsContenu, lireDans, versJson } from "@/lib/contenu/stockage";
import { extensionAcceptee, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";
import {
  LONGUEUR_MAX_ALT,
  LONGUEUR_MAX_NOM,
  MEDIAS_MAX,
  TAILLE_LOT,
  type AjoutMedia,
  type FicheMedia,
  type Media,
} from "@/lib/medias";

type Resultat = { ok: boolean; message: string };

const nettoyer = (texte: unknown, max: number) => String(texte ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Médias proposés par la fenêtre de choix. */
export async function chargerMedias(): Promise<Media[]> {
  await exigerUtilisateur();
  return listerMedias();
}

/** Enregistre un lot de fichiers déjà déposés : un seul commit. */
export async function ajouterMedias(ajouts: AjoutMedia[]): Promise<Resultat> {
  await exigerUtilisateur();
  if (!Array.isArray(ajouts) || ajouts.length === 0 || ajouts.length > TAILLE_LOT) {
    return { ok: false, message: "Envoi illisible. Rechargez la page." };
  }

  const fiches: { fiche: FicheMedia; depose: string; vignette: string | null }[] = [];
  for (const ajout of ajouts) {
    const extension = extensionAcceptee(`x.${ajout?.extension}`);
    const image = extension !== null && TYPES_FICHIERS[extension].mime.startsWith("image/");
    const vignette = image ? ajout.image?.vignette : undefined;
    const extensionVignette = extensionAcceptee(`x.${vignette?.extension}`);
    if (
      !extension ||
      !EMPREINTE.test(ajout.depose) ||
      (image && !(EMPREINTE.test(vignette?.depose ?? "") && extensionVignette))
    ) {
      return { ok: false, message: "Un fichier n'a pas été reçu. Ajoutez-le de nouveau." };
    }
    const nom = nettoyer(ajout.nom, LONGUEUR_MAX_NOM) || "Sans nom";
    const id = crypto.randomUUID().slice(0, 8);
    const base = `/fichiers/mediatheque/${slugifier(nom).slice(0, 60) || "fichier"}-${id}`;
    fiches.push({
      depose: ajout.depose,
      vignette: vignette?.depose ?? null,
      fiche: {
        id,
        type: image ? "image" : "document",
        src: `${base}.${extension}`,
        vignette: image ? `${base}-vignette.${extensionVignette}` : null,
        nom,
        alt: "",
        w: entier(ajout.image?.largeur),
        h: entier(ajout.image?.hauteur),
        poids: entier(ajout.taille),
        ajoute: new Date().toISOString(),
      },
    });
  }

  let pleine = false as boolean;
  try {
    await commiter(`Back-office : ${fiches.length} fichier(s) ajouté(s) à la médiathèque`, async (lire) => {
      const medias = await lireDans(lire, "mediatheque");
      pleine = medias.length + fiches.length > MEDIAS_MAX;
      if (pleine) return null;
      return [
        ...fiches.flatMap(({ fiche, depose, vignette }) => [
          { chemin: cheminDansDepot(fiche.src)!, depose },
          ...(vignette ? [{ chemin: cheminDansDepot(fiche.vignette)!, depose: vignette }] : []),
        ]),
        { chemin: cheminsContenu.mediatheque, contenu: versJson([...fiches.map((f) => f.fiche), ...medias]) },
      ];
    });
  } catch (erreur) {
    console.error("Ajout à la médiathèque impossible", erreur);
    return { ok: false, message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }
  if (pleine) return { ok: false, message: `La médiathèque est limitée à ${MEDIAS_MAX} fichiers : supprimez-en avant d'en ajouter.` };
  return { ok: true, message: fiches.length > 1 ? `${fiches.length} fichiers ajoutés.` : "Fichier ajouté." };
}

/** Change le nom et la description d'un fichier ajouté. */
export async function modifierMedia(id: string, valeurs: { nom: string; alt: string }): Promise<Resultat> {
  await exigerUtilisateur();
  const nom = nettoyer(valeurs?.nom, LONGUEUR_MAX_NOM);
  const alt = nettoyer(valeurs?.alt, LONGUEUR_MAX_ALT);
  if (!nom) return { ok: false, message: "Donnez un nom au fichier." };

  let introuvable = false as boolean;
  try {
    await commiter(`Back-office : médiathèque, « ${nom} » modifié`, async (lire) => {
      const medias = await lireDans(lire, "mediatheque");
      introuvable = !medias.some((m) => m.id === id);
      if (introuvable) return null;
      return [
        {
          chemin: cheminsContenu.mediatheque,
          contenu: versJson(medias.map((m) => (m.id === id ? { ...m, nom, alt: m.type === "image" ? alt : "" } : m))),
        },
      ];
    });
  } catch (erreur) {
    console.error("Modification du média impossible", erreur);
    return { ok: false, message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }
  return introuvable
    ? { ok: false, message: "Ce fichier n'existe plus. Rechargez la page." }
    : { ok: true, message: "Modifications enregistrées." };
}

/** Contenus où l'adresse d'un fichier a pu être collée (textes, boutons, liens, traductions). */
const CONTENUS_CITANTS = [
  ...Object.values(cheminsContenu).filter((chemin) => chemin !== cheminsContenu.mediatheque),
  CHEMIN_CONSTANTES,
  "src/traductions/traductions.json",
];

/** Supprime un fichier ajouté, sauf si le site s'en sert encore. */
export async function supprimerMedia(id: string): Promise<Resultat> {
  await exigerUtilisateur();

  let refus = null as string | null;
  try {
    await commiter("Back-office : suppression d'un fichier de la médiathèque", async (lire) => {
      refus = null;
      const medias = await lireDans(lire, "mediatheque");
      const media = medias.find((m) => m.id === id);
      if (!media) {
        refus = "Ce fichier n'existe plus. Rechargez la page.";
        return null;
      }
      const textes = await Promise.all(CONTENUS_CITANTS.map(lire));
      if (textes.some((texte) => texte?.includes(media.src))) {
        refus = "Ce fichier est utilisé sur le site : retirez d'abord le lien qui y mène.";
        return null;
      }
      return [
        { chemin: cheminDansDepot(media.src)!, contenu: null },
        ...(media.vignette ? [{ chemin: cheminDansDepot(media.vignette)!, contenu: null }] : []),
        { chemin: cheminsContenu.mediatheque, contenu: versJson(medias.filter((m) => m.id !== id)) },
      ];
    });
  } catch (erreur) {
    console.error("Suppression du média impossible", erreur);
    return { ok: false, message: "La suppression a échoué. Réessayez dans un instant." };
  }
  return refus ? { ok: false, message: refus } : { ok: true, message: "Fichier supprimé." };
}
