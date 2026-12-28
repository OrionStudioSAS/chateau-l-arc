import Link from "next/link";
import type { Route } from "next";

import { IconeAdmin } from "@/components/admin/icone-admin";
import { cn } from "@/lib/cn";

const onglets = [
  { cle: "actualites", libelle: "Actualités", href: "/admin/blog" },
  { cle: "articles", libelle: "Articles", href: "/admin/blog/articles" },
  { cle: "categories", libelle: "Catégories", href: "/admin/blog/categories" },
] as const;

/** Haut des trois écrans de « Blog & Actus » : titre, onglets, lien vers la page du site et bouton de création. */
export function EnTeteBlog({
  onglet,
  texte,
  page,
  action,
}: {
  onglet: (typeof onglets)[number]["cle"];
  texte: string;
  /** Page du site correspondante, ou null tant qu'elle est vide. */
  page: string | null;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-neutral-900">Blog & Actus</h1>
        <nav aria-label="Contenus" className="mt-3 flex w-fit rounded-lg bg-neutral-100 p-0.5">
          {onglets.map((o) => (
            <Link
              key={o.cle}
              href={o.href as Route}
              aria-current={o.cle === onglet ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-[7px] text-[14px] transition-colors",
                o.cle === onglet
                  ? "bg-white font-medium text-neutral-900 shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                  : "text-neutral-500 hover:text-neutral-800",
              )}
            >
              {o.libelle}
            </Link>
          ))}
        </nav>
        <p className="mt-3 max-w-lg text-[14px] text-neutral-500">{texte}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {page ? (
          <a
            href={page}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <IconeAdmin nom="externe" className="size-4" />
            Voir la page
          </a>
        ) : null}
        {action}
      </div>
    </div>
  );
}
