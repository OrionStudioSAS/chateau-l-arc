"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

import { changerStatutArticle, supprimerArticle } from "@/app/(admin)/admin/(tableau-de-bord)/blog/articles/actions";
import { EnTeteBlog } from "@/components/admin/blog/en-tete";
import { classeChamp } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { MenuActions, type ActionMenu } from "@/components/admin/menu-actions";
import { useMessage } from "@/components/admin/message";
import { Pastille } from "@/components/admin/pastille";
import { controlesGoogle, etatArticle, etatsArticle, versBrouillonArticle, type EtatArticle } from "@/lib/admin/brouillon-article";
import type { CategorieJournal } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import type { FicheArticle } from "@/lib/contenu/stockage";
import { variantePetite } from "@/lib/images-optimisees";
import { articleDisponibleEn, normaliser } from "@/lib/journal";

const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
const jourHeure = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Europe/Paris" });

const PAR_PAGE = 20;

export const questionSuppressionArticle = (titre: string) =>
  `Supprimer « ${titre} » ? Ses images et ses fichiers seront retirés du site. C'est définitif.`;

const adresse = (id: string) => `/admin/blog/articles/${id}` as Route;

/** Onglet « Articles » de Blog & Actus : tous les articles du Journal, avec leur état et leur score Google. */
export function ArticlesAdmin({
  articles,
  categories,
  maintenant,
}: {
  articles: FicheArticle[];
  categories: CategorieJournal[];
  maintenant: number;
}) {
  const router = useRouter();
  const [onglet, setOnglet] = useState<"tous" | EtatArticle>("tous");
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("");
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const { message, afficher } = useMessage();
  const [enCours, demarrer] = useTransition();

  // « N » : nouvel article (hors saisie).
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(cible.tagName)) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        router.push("/admin/blog/articles/nouveau");
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [router]);

  const lignes = useMemo(
    () =>
      articles.map((fiche) => {
        const theme = categories.find((c) => c.id === fiche.categorie);
        return {
          fiche,
          theme,
          etat: etatArticle(fiche, maintenant),
          score: controlesGoogle(versBrouillonArticle(fiche)).score,
          chemin: `/journal/${theme?.slug ?? ""}/${fiche.slug}`,
        };
      }),
    [articles, categories, maintenant],
  );

  const onglets: { cle: "tous" | EtatArticle; libelle: string }[] = [
    { cle: "tous", libelle: "Tous" },
    { cle: "publiee", libelle: "Publiés" },
    { cle: "programmee", libelle: "Programmés" },
    { cle: "brouillon", libelle: "Brouillons" },
    { cle: "ancienne", libelle: "À actualiser" },
  ];
  // Un article ancien reste publié : il compte dans les deux onglets.
  const dans = (cle: "tous" | EtatArticle, etat: EtatArticle) => cle === "tous" || cle === etat || (cle === "publiee" && etat === "ancienne");

  const terme = normaliser(recherche.trim());
  const trouvees = lignes.filter(
    ({ fiche, etat }) =>
      dans(onglet, etat) &&
      (!categorie || fiche.categorie === categorie) &&
      (!terme || normaliser([fiche.titre, fiche.chapo, fiche.auteur?.nom, ...fiche.motsCles].join(" ")).includes(terme)),
  );

  const executer = (action: () => Promise<{ ok: boolean; message: string }>) =>
    demarrer(async () => {
      const resultat = await action().catch(() => ({ ok: false, message: "La connexion a été interrompue. Réessayez." }));
      afficher(resultat.ok, resultat.message);
      if (resultat.ok) router.refresh();
    });

  const actionsDe = ({ fiche, etat, chemin }: (typeof lignes)[number]): ActionMenu[] => [
    { libelle: "Modifier", icone: "crayon", onClick: () => router.push(adresse(fiche.id)) },
    ...(etat === "publiee" || etat === "ancienne"
      ? [{ libelle: "Voir sur le site", icone: "externe" as const, onClick: () => window.open(chemin, "_blank", "noopener") }]
      : []),
    {
      libelle: "Dupliquer le texte",
      icone: "copie",
      onClick: () => router.push(`/admin/blog/articles/nouveau?copie=${fiche.id}` as Route),
    },
    fiche.statut === "publie"
      ? { libelle: "Repasser en brouillon", icone: "page", onClick: () => executer(() => changerStatutArticle(fiche.id, "brouillon")) }
      : { libelle: "Publier", icone: "envoi", onClick: () => executer(() => changerStatutArticle(fiche.id, "publie")) },
    {
      libelle: "Supprimer",
      icone: "corbeille",
      danger: true,
      onClick: () => {
        if (window.confirm(questionSuppressionArticle(fiche.titre))) executer(() => supprimerArticle(fiche.id));
      },
    },
  ];

  const boutonNouveau = (
    <Link
      href="/admin/blog/articles/nouveau"
      className="inline-flex items-center gap-2 rounded-lg bg-club-950 px-3 py-2 text-[14px] font-medium text-white hover:bg-club-800"
    >
      <IconeAdmin nom="plus" className="size-4" />
      Nouvel article
      <kbd aria-hidden="true" className="hidden rounded bg-white px-1.5 font-sans text-[11px] font-semibold text-club-950 sm:inline">
        N
      </kbd>
    </Link>
  );

  return (
    <>
      <EnTeteBlog
        onglet="articles"
        texte="Guides et conseils du Journal : des articles de fond, rangés par thème et trouvés sur Google."
        page={lignes.some((l) => l.etat === "publiee" || l.etat === "ancienne") ? "/journal" : null}
        action={lignes.length ? boutonNouveau : null}
      />

      {lignes.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-neutral-300 px-5 py-14 text-center">
          <h2 className="text-[16px] font-semibold text-neutral-900">Aucun article pour l&apos;instant</h2>
          <p className="mb-5 mt-1 max-w-md text-[14px] text-neutral-500">
            Débuter le golf, préparer sa carte verte, jouer avec le mistral… Le Journal apparaît dans le menu du site avec le premier
            article publié.
          </p>
          {boutonNouveau}
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-neutral-200">
            <nav aria-label="Filtrer par état" className="-mb-px flex max-w-full gap-5 overflow-x-auto">
              {onglets.map((o) => (
                <button
                  key={o.cle}
                  type="button"
                  aria-current={onglet === o.cle ? "page" : undefined}
                  onClick={() => setOnglet(o.cle)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-[14px] transition-colors",
                    onglet === o.cle ? "border-neutral-900 font-medium text-neutral-900" : "border-transparent text-neutral-500 hover:text-neutral-800",
                  )}
                >
                  {o.libelle}
                  <span className={cn("text-[13px] tabular-nums", onglet === o.cle ? "text-neutral-500" : "text-neutral-400")}>
                    {lignes.filter((l) => dans(o.cle, l.etat)).length}
                  </span>
                </button>
              ))}
            </nav>
            <div className="mb-2 flex w-full flex-wrap gap-2 sm:w-auto">
              <select
                aria-label="Catégorie"
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className={cn(classeChamp, "w-full py-1.5 sm:w-auto")}
              >
                <option value="">Toutes les catégories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
              <div className="relative w-full sm:w-56">
                <IconeAdmin nom="recherche" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  placeholder="Rechercher un article…"
                  aria-label="Rechercher un article"
                  className="w-full rounded-lg border border-neutral-200 py-1.5 pl-9 pr-3 text-[14px] outline-none placeholder:text-neutral-400 focus:border-neutral-300"
                />
              </div>
            </div>
          </div>

          {trouvees.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-neutral-300 px-5 py-12 text-center text-[14px] text-neutral-500">
              {onglet === "ancienne" && !terme && !categorie
                ? "Tous vos articles ont été relus depuis moins d'un an."
                : "Aucun article ne correspond."}
            </p>
          ) : (
            <div className={cn("mt-5 rounded-xl border border-neutral-200 transition-opacity", enCours && "opacity-60")}>
              <div className="hidden grid-cols-[minmax(0,1fr)_150px_118px_60px_120px_32px] gap-x-4 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-[13px] text-neutral-500 lg:grid lg:rounded-t-xl">
                <span>Article</span>
                <span>Catégorie</span>
                <span>État</span>
                <span>Google</span>
                <span>Date</span>
              </div>
              <ul>
                {trouvees.slice(0, visibles).map((l) => {
                  const { fiche, theme, etat, score, chemin } = l;
                  return (
                    <li
                      key={fiche.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-neutral-200 px-4 py-3 last:border-b-0 lg:grid-cols-[minmax(0,1fr)_150px_118px_60px_120px_32px]"
                    >
                      <Link href={adresse(fiche.id)} className="flex min-w-0 items-center gap-3">
                        {fiche.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={variantePetite(fiche.image.url)} alt="" loading="lazy" className="h-11 w-16 shrink-0 rounded-md bg-neutral-100 object-cover" />
                        ) : (
                          <span aria-hidden="true" className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-400">
                            <IconeAdmin nom="livre" className="size-4" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-[14px] font-medium leading-snug text-neutral-900">{fiche.titre}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-[12px] text-neutral-500">
                            <span className="truncate font-mono">{chemin}</span>
                            {articleDisponibleEn(fiche, "en") ? <span className="shrink-0 font-medium">EN</span> : null}
                            {fiche.alaUne ? <span className="shrink-0 font-medium">À la une</span> : null}
                            {fiche.pilier ? <span className="shrink-0 font-medium">Guide</span> : null}
                          </span>
                        </span>
                      </Link>
                      <span className="col-start-1 row-start-2 truncate text-[13px] text-neutral-600 lg:col-start-auto lg:row-start-auto">
                        {theme?.nom ?? "Sans catégorie"}
                      </span>
                      <span className="col-start-1 row-start-3 lg:col-start-auto lg:row-start-auto">
                        <Pastille {...etatsArticle[etat]} />
                      </span>
                      <span
                        title="Part des vérifications Google réussies"
                        className={cn(
                          "hidden text-[13px] font-medium tabular-nums lg:block",
                          score >= 80 ? "text-emerald-700" : score >= 55 ? "text-amber-700" : "text-red-700",
                        )}
                      >
                        {score} %
                      </span>
                      <span className="col-start-1 row-start-4 text-[13px] text-neutral-600 lg:col-start-auto lg:row-start-auto">
                        {etat === "programmee" && fiche.publieLe ? jourHeure.format(new Date(fiche.publieLe)) : jour.format(new Date(fiche.modifieLe))}
                      </span>
                      <span className="col-start-2 row-span-4 row-start-1 lg:col-start-auto lg:row-span-1 lg:row-start-auto">
                        <MenuActions actions={actionsDe(l)} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {trouvees.length > visibles ? (
            <button
              type="button"
              onClick={() => setVisibles((n) => n + PAR_PAGE)}
              className="mx-auto mt-4 block rounded-lg border border-neutral-200 px-3 py-2 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Afficher la suite ({trouvees.length - visibles})
            </button>
          ) : null}
        </>
      )}
      {message}
    </>
  );
}
