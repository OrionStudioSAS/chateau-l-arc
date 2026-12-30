import "server-only";

import mediasSite from "@/config/medias-site.json";
import { estChampVideo } from "@/config/formats-medias";
import { lireConstantes, lireContenu } from "@/lib/contenu/stockage";
import { extensionAcceptee, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";
import { LARGEURS_IMAGES, variantePetite } from "@/lib/images-optimisees";
import { CATEGORIE_AJOUTS, nomLisible, type Media } from "@/lib/medias";
import { identifiantYoutube } from "@/lib/youtube";

/** Contenu du site où un média peut être cité : son nom, et son texte où chercher l'adresse. */
type Source = { libelle: string; texte: string };

const PETITE = LARGEURS_IMAGES[0];
const GRANDE = LARGEURS_IMAGES[LARGEURS_IMAGES.length - 1];

type Piece = { url: string | null | undefined; alt?: string; nom?: string; w?: number; h?: number; poids?: number };

/** Fichier envoyé avec une fiche (affiche, image d'article, PDF…) : il suit la vie de sa fiche. */
function depuisFiche(categorie: string, piece: Piece): Omit<Media, "usages"> | null {
  if (!piece.url?.startsWith("/fichiers/")) return null;
  const extension = extensionAcceptee(piece.url);
  if (!extension) return null;
  const image = TYPES_FICHIERS[extension].mime.startsWith("image/");
  return {
    id: `site:${piece.url}`,
    type: image ? "image" : "document",
    src: piece.url,
    vignette: image ? variantePetite(piece.url) : null,
    copie: piece.url,
    nom: piece.nom || nomLisible(piece.url),
    alt: piece.alt ?? "",
    w: piece.w ?? 0,
    h: piece.h ?? 0,
    poids: piece.poids ?? 0,
    categorie,
    protege: true,
    ajoute: null,
  };
}

/**
 * Tous les médias du site : fichiers ajoutés depuis la Médiathèque, fichiers
 * des articles, actualités et compétitions, images des pages, vidéos YouTube.
 * Les usages viennent de la dernière version publiée des contenus, et du code
 * pour les images fixes (scripts/index-medias.mjs).
 */
export async function listerMedias(): Promise<Media[]> {
  const [ajouts, articles, actualites, competitions, popup, statut, sections] = await Promise.all([
    lireContenu("mediatheque"),
    lireContenu("articles"),
    lireContenu("actualites"),
    lireContenu("competitions"),
    lireContenu("popup"),
    lireContenu("statut"),
    lireConstantes(),
  ]);

  const sources: Source[] = [
    ...sections.map((s) => ({ libelle: s.nom, texte: JSON.stringify(s.champs) })),
    ...articles.map((a) => ({ libelle: `Article « ${a.titre} »`, texte: JSON.stringify(a) })),
    ...actualites.map((a) => ({ libelle: `Actualité « ${a.titre} »`, texte: JSON.stringify(a) })),
    ...competitions.map((c) => ({ libelle: `Compétition « ${c.nom} »`, texte: JSON.stringify(c) })),
    { libelle: "Pop-up marketing", texte: JSON.stringify(popup) },
    { libelle: "Bandeau d'information", texte: JSON.stringify(statut.bandeau) },
  ];
  const usagesDe = (src: string) => sources.filter((s) => s.texte.includes(src)).map((s) => s.libelle);

  const pieces = [
    ...articles.flatMap((a) => [
      a.image && depuisFiche("Articles", { url: a.image.url, nom: a.titre, alt: a.image.alt, w: a.image.width, h: a.image.height }),
      ...a.blocs.map((bloc) =>
        bloc.type === "image" && bloc.image
          ? depuisFiche("Articles", { url: bloc.image.url, nom: a.titre, alt: bloc.image.alt, w: bloc.image.width, h: bloc.image.height })
          : bloc.type === "fichier" && bloc.fichier
            ? depuisFiche("Articles", { url: bloc.fichier.url, nom: bloc.fichier.nom, poids: bloc.fichier.taille })
            : null,
      ),
    ]),
    ...actualites.flatMap((a) => [
      a.image && depuisFiche("Actualités", { url: a.image.url, nom: a.titre, alt: a.image.alt, w: a.image.width, h: a.image.height }),
      a.fichier && depuisFiche("Actualités", { url: a.fichier.url, nom: a.fichier.nom, poids: a.fichier.taille }),
    ]),
    ...competitions.flatMap((c) => [
      depuisFiche("Compétitions", { url: c.afficheUrl, nom: `Affiche ${c.nom}` }),
      depuisFiche("Compétitions", { url: c.reglementUrl, nom: `Règlement ${c.nom}` }),
      depuisFiche("Compétitions", { url: c.resultatsUrl, nom: `Résultats ${c.nom}` }),
    ]),
    depuisFiche("Pop-up", { url: popup.afficheUrl, nom: "Image de la pop-up" }),
  ].filter((piece) => piece !== null);

  const images = mediasSite.map((m) => {
    const src = `/images/${m.nom}`;
    const svg = m.nom.endsWith(".svg");
    const optimisee = (largeur: number) => (svg ? src : `/optimise/${m.nom.replace(/\.[a-z0-9]+$/i, "")}-${largeur}.webp`);
    return {
      id: `site:${src}`,
      type: "image" as const,
      src,
      vignette: optimisee(PETITE),
      copie: optimisee(GRANDE),
      nom: nomLisible(m.nom),
      alt: "",
      w: m.w,
      h: m.h,
      poids: m.poids,
      categorie: "Images du site",
      usages: [...new Set([...usagesDe(src), ...m.pages])],
      protege: true,
      ajoute: null,
    };
  });

  /** Vidéos YouTube des pages, une par vidéo même si plusieurs champs la montrent. */
  const videos = new Map<string, Media>();
  const ajouterVideo = (valeur: string, nom: string, usage: string) => {
    const identifiant = identifiantYoutube(valeur);
    if (!identifiant) return;
    const connue = videos.get(identifiant);
    if (connue) return void connue.usages.push(usage);
    const src = `https://www.youtube.com/watch?v=${identifiant}`;
    videos.set(identifiant, {
      id: `site:${src}`,
      type: "video",
      src,
      vignette: `https://i.ytimg.com/vi/${identifiant}/mqdefault.jpg`,
      copie: src,
      nom,
      alt: "",
      w: 0,
      h: 0,
      poids: 0,
      categorie: "Vidéos YouTube",
      usages: [usage],
      protege: true,
      ajoute: null,
    });
  };
  for (const { nom: section, champs } of sections) {
    for (const champ of champs) {
      if (champ.type === "texte" && estChampVideo(champ.nom)) ajouterVideo(champ.valeur, section, section);
      if (champ.type !== "objets") continue;
      champ.valeur.forEach((element, i) => {
        if (!element.video) return;
        const nom = champ.nom === "EXPLORER_TROUS" ? `Trou n°${i + 1}` : `${champ.libelle} ${i + 1}`;
        ajouterVideo(element.video, nom, `${section} (${nom.toLowerCase()})`);
      });
    }
  }

  return [
    ...ajouts.map((m) => ({
      ...m,
      copie: m.src,
      categorie: CATEGORIE_AJOUTS,
      usages: usagesDe(m.src),
      protege: false,
    })),
    // Une même adresse peut servir deux fois (article dupliqué) : une seule carte.
    ...[...new Map(pieces.map((p) => [p.src, p])).values()].map((p) => ({ ...p, usages: usagesDe(p.src) })),
    ...images,
    ...videos.values(),
  ];
}
