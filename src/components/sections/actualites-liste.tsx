"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Blason } from "@/components/ui/blason";
import { Lien as Link } from "@/components/ui/lien";
import { useI18n } from "@/lib/i18n/client";

/** Carte d'actualité, déjà dans la langue de la page (cf. `carteActualite`). */
export type CarteActualite = {
  slug: string;
  date: string;
  titre: string;
  extrait: string;
  image?: { url: string; alt: string };
  /** Format du fichier joint (« PDF »). */
  format?: string;
};

const PAR_PAGE = 9;

/**
 * Grille d'actualités. Toutes les cartes sont dans la page, donc lisibles par
 * les moteurs de recherche ; au-delà de neuf, un bouton découvre la suite.
 */
export function GrilleActualites({ cartes, niveau: Titre = "h2" }: { cartes: CarteActualite[]; niveau?: "h2" | "h3" }) {
  const { tr } = useI18n();
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const grille = useRef<HTMLUListElement>(null);

  /** Le bouton peut disparaître : au clavier, on reprend sur la première actu découverte. */
  function afficherPlus() {
    flushSync(() => setVisibles((n) => n + PAR_PAGE));
    grille.current?.children[visibles]?.querySelector("a")?.focus({ preventScroll: true });
  }

  return (
    <>
      <ul ref={grille} className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-16">
        {cartes.map((carte, i) => (
          <li key={carte.slug} hidden={i >= visibles}>
            <article className="group relative">
              <div className="relative aspect-[5/3] overflow-hidden bg-sable-100">
                {carte.image ? (
                  <Image
                    src={carte.image.url}
                    alt={carte.image.alt}
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center opacity-25">
                    <Blason sombre className="h-14 w-auto" />
                  </span>
                )}
              </div>
              <p className="mt-5 text-[14px] text-gris-500">
                {carte.date}
                {carte.format ? ` (${carte.format})` : ""}
              </p>
              <Titre className="mt-2 text-balance font-butler text-[24px] font-medium leading-[1.25] text-club-950">
                <Link
                  href={`/actualites/${carte.slug}`}
                  className="underline-offset-4 after:absolute after:inset-0 group-hover:underline"
                >
                  {carte.titre}
                </Link>
              </Titre>
              {carte.extrait ? <p className="mt-3 text-[16px] leading-relaxed text-encre/75">{carte.extrait}</p> : null}
            </article>
          </li>
        ))}
      </ul>
      {cartes.length > visibles ? (
        <div className="mt-14 text-center">
          <button
            type="button"
            onClick={afficherPlus}
            className="rounded-sm border border-club-950/25 px-6 py-3 text-[15px] font-medium text-club-950 transition-colors hover:border-club-950"
          >
            {tr("Afficher plus d'actualités")}
          </button>
        </div>
      ) : null}
    </>
  );
}
