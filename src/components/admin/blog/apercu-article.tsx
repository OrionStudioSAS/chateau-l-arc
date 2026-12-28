"use client";

import { useEffect } from "react";

import { IconeAdmin } from "@/components/admin/icone-admin";
import { CorpsArticle } from "@/components/journal/corps-article";
import type { BlocArticle } from "@/lib/api/types";
import { minutesLecture } from "@/lib/journal";

/** Article tel qu'il se lira sur le site, avec les images pas encore envoyées. */
export function ApercuArticle({
  titre,
  chapo,
  categorie,
  image,
  blocs,
  cites,
  extensions,
  onFermer,
}: {
  titre: string;
  chapo: string;
  categorie: string;
  image: { url: string; alt: string; legende: string } | null;
  blocs: BlocArticle[];
  cites: Record<string, { titre: string; chemin: string }>;
  extensions: Record<string, string>;
  onFermer: () => void;
}) {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", surTouche);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.documentElement.style.overflow = "";
    };
  }, [onFermer]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Aperçu de l'article" className="fixed inset-0 z-[60] overflow-y-auto bg-white">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-2.5 sm:px-6">
        <p className="text-[14px] font-medium text-neutral-700">Aperçu. Rien n&apos;est publié.</p>
        <button
          type="button"
          autoFocus
          onClick={onFermer}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50"
        >
          <IconeAdmin nom="fermer" className="size-4" />
          Revenir à l&apos;éditeur
        </button>
      </div>
      <article className="mx-auto w-full max-w-[720px] px-5 py-10">
        <p className="text-[15px] text-gris-500">
          <span className="font-semibold text-or-600">{categorie}</span>, {minutesLecture(chapo, blocs)} min de lecture
        </p>
        <h2 className="mt-4 text-balance font-butler text-[34px] font-medium leading-[1.12] text-club-950 sm:text-[46px]">{titre || "Sans titre"}</h2>
        {chapo ? <p className="mt-5 text-[20px] leading-relaxed text-encre/80">{chapo}</p> : null}
        {image ? (
          <figure className="mt-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt={image.alt} className="w-full" />
            {image.legende ? <figcaption className="mt-3 text-[14px] text-gris-500">{image.legende}</figcaption> : null}
          </figure>
        ) : null}
        {/* Aperçu seulement : un clic sur un lien ferait perdre l'éditeur. */}
        <div className="mt-10" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && e.preventDefault()}>
          <CorpsArticle blocs={blocs} tr={(t) => t} lien={(l) => l} locale="fr-FR" cites={cites} extensions={extensions} />
        </div>
      </article>
    </div>
  );
}
