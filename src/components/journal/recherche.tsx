"use client";

import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { CartesArticles } from "@/components/journal/cartes";
import { Container } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import { useI18n } from "@/lib/i18n/client";
import { normaliser, type CarteArticle } from "@/lib/journal";

/** Champ de recherche de la bannière ; les résultats s'affichent sur la page Journal. */
export function RechercheJournal() {
  const { tr, lien } = useI18n();
  const router = useRouter();

  return (
    <form
      role="search"
      action={lien("/journal")}
      onSubmit={(e) => {
        e.preventDefault();
        const terme = String(new FormData(e.currentTarget).get("recherche") ?? "").trim();
        router.push(`${lien("/journal")}${terme ? `?recherche=${encodeURIComponent(terme)}` : ""}` as Route);
      }}
      className="flex w-full bg-white sm:w-[340px]"
    >
      <input
        type="search"
        name="recherche"
        required
        maxLength={80}
        aria-label={tr("Rechercher un article")}
        placeholder={tr("Rechercher un article")}
        className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-[16px] text-encre outline-none placeholder:text-gris-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-or-500"
      />
      <button type="submit" className="bg-club-800 px-4 text-white transition-colors hover:bg-club-950">
        <span className="sr-only">{tr("Rechercher")}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      </button>
    </form>
  );
}

/** Contenu du Journal, remplacé par les articles trouvés quand une recherche est en cours. */
export function ResultatsJournal({ cartes, children }: { cartes: CarteArticle[]; children: React.ReactNode }) {
  const { tr } = useI18n();
  const terme = useSearchParams().get("recherche")?.trim() ?? "";
  const zone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (terme) zone.current?.scrollIntoView({ block: "start" });
  }, [terme]);

  if (!terme) return children;

  const mots = normaliser(terme).split(/\s+/);
  const trouves = cartes.filter((carte) => mots.every((mot) => carte.recherche.includes(mot)));
  return (
    <div ref={zone} className="scroll-mt-20">
      <Container className="py-16 lg:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 role="status" className="font-butler text-[28px] font-medium text-club-950 lg:text-[34px]">
            {trouves.length === 0 ? tr("Aucun article pour") : trouves.length === 1 ? tr("1 article pour") : `${trouves.length} ${tr("articles pour")}`}{" "}
            « {terme} »
          </h2>
          <Link href="/journal" className="text-[16px] font-semibold text-club-950 underline underline-offset-4">
            {tr("Tous les articles")}
          </Link>
        </div>
        {trouves.length ? (
          <CartesArticles key={terme} cartes={trouves} />
        ) : (
          <p className="max-w-xl text-[17px] leading-relaxed text-encre/75">
            {tr("Essayez un autre mot, ou parcourez les articles par thème.")}
          </p>
        )}
      </Container>
    </div>
  );
}
