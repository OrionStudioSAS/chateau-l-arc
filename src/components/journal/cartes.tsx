"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Blason } from "@/components/ui/blason";
import { Lien as Link } from "@/components/ui/lien";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";
import type { CarteArticle } from "@/lib/journal";

const PAR_PAGE = 9;

/** Thème, puis temps de lecture. */
export function Reperes({ carte, className }: { carte: CarteArticle; className?: string }) {
  const { tr } = useI18n();
  return (
    <p className={cn("text-[14px] text-gris-500", className)}>
      <span className="font-semibold text-or-600">{carte.categorie}</span>
      {carte.minutes ? <span className="ml-3">{`${carte.minutes} ${tr("min de lecture")}`}</span> : null}
    </p>
  );
}

/** Photo de l'article, ou blason du club à défaut. */
export function VisuelArticle({ carte, sizes, className, prioritaire }: { carte: CarteArticle; sizes: string; className?: string; prioritaire?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-sable-100", className)}>
      {carte.image ? (
        <Image
          src={carte.image.url}
          alt={carte.image.alt}
          fill
          loading={prioritaire ? "eager" : "lazy"}
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <span className="flex h-full items-center justify-center opacity-25">
          <Blason sombre className="h-14 w-auto" />
        </span>
      )}
    </div>
  );
}

const lienCarte = "underline-offset-4 after:absolute after:inset-0 group-hover:underline";

/**
 * Articles en grille (photo au-dessus) ou en liste (photo à gauche). Toutes les
 * cartes sont dans la page, donc lisibles par les moteurs de recherche ; au-delà
 * de neuf, un bouton découvre la suite.
 */
export function CartesArticles({
  cartes,
  disposition = "grille",
  niveau: Titre = "h3",
}: {
  cartes: CarteArticle[];
  disposition?: "grille" | "liste";
  niveau?: "h2" | "h3";
}) {
  const { tr } = useI18n();
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const liste = useRef<HTMLUListElement>(null);
  const enListe = disposition === "liste";

  /** Le bouton peut disparaître : au clavier, on reprend sur le premier article découvert. */
  function afficherPlus() {
    flushSync(() => setVisibles((n) => n + PAR_PAGE));
    liste.current?.children[visibles]?.querySelector("a")?.focus({ preventScroll: true });
  }

  return (
    <>
      <ul
        ref={liste}
        className={enListe ? "divide-y divide-club-950/10" : "grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-16"}
      >
        {cartes.map((carte, i) => (
          <li key={carte.id} hidden={i >= visibles} className={enListe ? "py-8 first:pt-0" : undefined}>
            <article className={cn("group relative", enListe && "grid gap-5 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:gap-8")}>
              <VisuelArticle
                carte={carte}
                sizes={enListe ? "(min-width: 640px) 240px, 92vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"}
                className={cn("aspect-[5/3]", enListe && "self-start")}
              />
              <div className={enListe ? undefined : "mt-5"}>
                <Reperes carte={carte} />
                <Titre className="mt-2 text-balance font-butler text-[24px] font-medium leading-[1.25] text-club-950">
                  <Link href={carte.chemin} className={lienCarte}>
                    {carte.titre}
                  </Link>
                </Titre>
                {carte.chapo ? <p className="mt-3 line-clamp-3 text-[16px] leading-relaxed text-encre/75">{carte.chapo}</p> : null}
                <p className="mt-3 text-[14px] text-gris-500">
                  {carte.auteur ? <span className="mr-3 font-medium text-encre/80">{carte.auteur}</span> : null}
                  {carte.date}
                </p>
              </div>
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
            {tr("Afficher plus d'articles")}
          </button>
        </div>
      ) : null}
    </>
  );
}

/** Article mis en avant : grande photo, texte dessous ou à droite. */
export function GrandArticle({ carte, cote = false, etiquette }: { carte: CarteArticle; cote?: boolean; etiquette: string }) {
  return (
    <article className={cn("group relative", cote && "grid items-center gap-8 lg:grid-cols-2 lg:gap-14")}>
      <VisuelArticle carte={carte} prioritaire sizes={cote ? "(min-width: 1024px) 45vw, 92vw" : "(min-width: 1024px) 60vw, 92vw"} className={cote ? "aspect-[5/3]" : "aspect-[16/9]"} />
      <div className={cote ? undefined : "mt-6 max-w-2xl"}>
        <p className="text-[15px] font-semibold text-club-800">{etiquette}</p>
        <h2 className="mt-3 text-balance font-butler text-[30px] font-medium leading-[1.15] text-club-950 sm:text-[38px]">
          <Link href={carte.chemin} className={lienCarte}>
            {carte.titre}
          </Link>
        </h2>
        <p className="mt-4 text-[17px] leading-relaxed text-encre/75">{carte.chapo}</p>
        <Reperes carte={carte} className="mt-4" />
      </div>
    </article>
  );
}
