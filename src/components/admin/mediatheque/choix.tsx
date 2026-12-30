"use client";

import { useEffect, useId, useState } from "react";

import { chargerMedias } from "@/app/(admin)/admin/(tableau-de-bord)/mediatheque/actions";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { Fenetre } from "@/components/admin/mediatheque/fenetre";
import { ChampRecherche, GrilleMedias } from "@/components/admin/mediatheque/grille";
import { cn } from "@/lib/cn";
import { correspond, extensionMedia, type Media } from "@/lib/medias";

/** « pdf » : documents PDF seulement ; « document » : tout ce qui se télécharge. */
type Recherche = "image" | "document" | "pdf";

const convient = (media: Media, type: Recherche) =>
  type === "pdf" ? extensionMedia(media) === "PDF" : media.type === type;

/** Un SVG n'est pas accepté par les champs image : il est redessiné en PNG. */
async function svgEnPng(adresse: string): Promise<Blob> {
  const image = new Image();
  image.src = adresse;
  await image.decode();
  const echelle = 1600 / Math.max(image.naturalWidth, image.naturalHeight, 1);
  const toile = document.createElement("canvas");
  toile.width = Math.max(1, Math.round(image.naturalWidth * echelle));
  toile.height = Math.max(1, Math.round(image.naturalHeight * echelle));
  toile.getContext("2d")?.drawImage(image, 0, 0, toile.width, toile.height);
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/png"));
  if (!blob) throw new Error("Image illisible");
  return blob;
}

/** Le média comme s'il venait d'être choisi sur l'ordinateur : le champ le réduit et l'envoie comme d'habitude. */
async function enFichier(media: Media): Promise<File> {
  const svg = extensionMedia(media) === "SVG";
  let blob: Blob;
  if (svg) blob = await svgEnPng(media.copie);
  else {
    const reponse = await fetch(media.copie);
    if (!reponse.ok) throw new Error("Fichier introuvable");
    blob = await reponse.blob();
  }
  const extension = svg ? "png" : media.copie.split(".").pop();
  // Barre oblique : interdite dans un nom de fichier.
  return new File([blob], `${media.nom.replace(/[/\\]/g, "-")}.${extension}`, { type: blob.type });
}

function FenetreChoix({ type, onChoisir, onFermer }: { type: Recherche; onChoisir: (media: Media) => Promise<void>; onFermer: () => void }) {
  const titre = useId();
  const [medias, setMedias] = useState<Media[] | null>(null);
  const [recherche, setRecherche] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    let actif = true;
    chargerMedias()
      .then((liste) => actif && setMedias(liste.filter((m) => convient(m, type))))
      .catch(() => actif && setErreur("La médiathèque n'a pas pu être chargée. Fermez cette fenêtre et réessayez."));
    return () => {
      actif = false;
    };
  }, [type]);

  const visibles = medias?.filter((m) => correspond(m, recherche)) ?? [];

  return (
    <Fenetre titre={titre} onFermer={onFermer} className="h-[860px] max-w-[980px]">
      <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4">
        <div>
          <h2 id={titre} className="text-[18px] font-semibold">
            {type === "image" ? "Choisir une image" : "Choisir un document"}
          </h2>
          <p className="mt-0.5 text-[13px] text-neutral-500">
            Le champ reçoit une copie : l&apos;original reste dans la médiathèque.
          </p>
        </div>
        <button type="button" aria-label="Fermer" onClick={onFermer} className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100">
          <IconeAdmin nom="fermer" className="size-4" />
        </button>
      </header>
      <div className="border-b border-neutral-200 px-5 py-3">
        <ChampRecherche valeur={recherche} onChange={setRecherche} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {erreur ? <p role="alert" className="mb-3 text-[14px] text-red-700">{erreur}</p> : null}
        {medias === null ? (
          erreur ? null : <p role="status" className="py-12 text-center text-[14px] text-neutral-500">Chargement de la médiathèque…</p>
        ) : visibles.length === 0 ? (
          <p className="py-12 text-center text-[14px] text-neutral-500">
            {medias.length === 0
              ? "Aucun document pour l'instant. Ajoutez-en depuis CMS › Médiathèque."
              : "Aucun fichier ne correspond à cette recherche."}
          </p>
        ) : (
          <GrilleMedias
            medias={visibles}
            className={cn("lg:grid-cols-4 xl:grid-cols-4", occupe && "pointer-events-none opacity-60")}
            onOuvrir={async (media) => {
              if (occupe) return;
              setOccupe(true);
              setErreur(null);
              try {
                await onChoisir(media);
              } catch {
                setErreur("Ce fichier n'a pas pu être repris. Choisissez-en un autre ou réessayez.");
                setOccupe(false);
              }
            }}
          />
        )}
      </div>
    </Fenetre>
  );
}

/**
 * Bouton « Médiathèque » d'un champ de fichier : ouvre la fenêtre de choix,
 * puis remet au champ une copie du fichier et la description de l'image.
 */
export function BoutonMediatheque({
  type = "image",
  onChoisir,
  className,
}: {
  type?: Recherche;
  onChoisir: (fichier: File, alt: string) => void;
  className?: string;
}) {
  const [ouverte, setOuverte] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOuverte(true)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-200/60",
          className,
        )}
      >
        <IconeAdmin nom="grille" className="size-3.5 text-neutral-500" />
        Médiathèque
      </button>
      {ouverte ? (
        <FenetreChoix
          type={type}
          onFermer={() => setOuverte(false)}
          onChoisir={async (media) => {
            onChoisir(await enFichier(media), media.alt);
            setOuverte(false);
          }}
        />
      ) : null}
    </>
  );
}
