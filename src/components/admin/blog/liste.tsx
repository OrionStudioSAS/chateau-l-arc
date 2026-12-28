"use client";

import { useRouter } from "next/navigation";
import { disponibleEn } from "@/lib/actualites";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { changerStatutActualite, supprimerActualite } from "@/app/(admin)/admin/(tableau-de-bord)/blog/actions";
import { EditeurActualite, etatsActualite, questionSuppression } from "@/components/admin/blog/editeur-actualite";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { EnTeteBlog } from "@/components/admin/blog/en-tete";
import { MenuActions, type ActionMenu } from "@/components/admin/menu-actions";
import { useMessage } from "@/components/admin/message";
import { Pastille } from "@/components/admin/pastille";
import {
  brouillonActualiteVide,
  etatActualite,
  versBrouillonActualite,
  type BrouillonActualite,
  type EtatActualite,
} from "@/lib/admin/brouillon-actualite";
import { cn } from "@/lib/cn";
import type { FicheActualite } from "@/lib/contenu/stockage";
import { extensionAcceptee } from "@/lib/contenu/types-fichiers";
import { variantePetite } from "@/lib/images-optimisees";

const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
const jourHeure = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

type Onglet = "toutes" | EtatActualite;
type Edition = { initial: BrouillonActualite; etat: EtatActualite | null; modifieLe: number; memoriser: boolean };

/** « Paraît le 3 janv. à 08:00 », « Parue le 28 déc. 2026 », « Modifiée le … ». */
function libelleDate(fiche: FicheActualite, etat: EtatActualite): string {
  if (etat === "brouillon" || !fiche.publieLe) return `Modifiée le ${jour.format(new Date(fiche.modifieLe))}`;
  return etat === "programmee"
    ? `Paraît le ${jourHeure.format(new Date(fiche.publieLe))}`
    : `Parue le ${jour.format(new Date(fiche.publieLe))}`;
}

/** Écran « Blog & Actus » du back-office : liste des actualités et éditeur. */
export function ActualitesAdmin({ actualites, maintenant }: { actualites: FicheActualite[]; maintenant: number }) {
  const router = useRouter();
  const [onglet, setOnglet] = useState<Onglet>("toutes");
  const [recherche, setRecherche] = useState("");
  const [edition, setEdition] = useState<Edition | null>(null);
  const { message, afficher } = useMessage();
  const [enCours, demarrer] = useTransition();

  const nouvelle = useCallback(
    () => setEdition({ initial: brouillonActualiteVide(), etat: null, modifieLe: 0, memoriser: true }),
    [],
  );

  // « N » : nouvelle actualité (hors saisie).
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      if (edition || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/INPUT|TEXTAREA|SELECT/.test(cible.tagName) || cible.isContentEditable) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        nouvelle();
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [edition, nouvelle]);

  const lignes = useMemo(
    () => actualites.map((fiche) => ({ fiche, etat: etatActualite(fiche, maintenant) })),
    [actualites, maintenant],
  );
  const nombre = (etat: EtatActualite) => lignes.filter((l) => l.etat === etat).length;
  const onglets: { cle: Onglet; libelle: string; nombre: number }[] = [
    { cle: "toutes", libelle: "Toutes", nombre: lignes.length },
    { cle: "publiee", libelle: "Publiées", nombre: nombre("publiee") },
    { cle: "programmee", libelle: "Programmées", nombre: nombre("programmee") },
    { cle: "brouillon", libelle: "Brouillons", nombre: nombre("brouillon") },
  ];

  const terme = recherche.trim().toLowerCase();
  const visibles = lignes.filter(
    ({ fiche, etat }) =>
      (onglet === "toutes" || etat === onglet) &&
      (!terme || [fiche.titre, fiche.texte, fiche.fichier?.nom].some((v) => v?.toLowerCase().includes(terme))),
  );

  const executer = (action: () => Promise<{ ok: boolean; message: string }>) =>
    demarrer(async () => {
      const resultat = await action().catch(() => ({ ok: false, message: "La connexion a été interrompue. Réessayez." }));
      afficher(resultat.ok, resultat.message);
      if (resultat.ok) router.refresh();
    });

  const modifier = (fiche: FicheActualite, etat: EtatActualite) =>
    setEdition({ initial: versBrouillonActualite(fiche), etat, modifieLe: new Date(fiche.modifieLe).getTime(), memoriser: true });

  const dupliquer = (fiche: FicheActualite) =>
    setEdition({
      initial: {
        ...versBrouillonActualite(fiche),
        id: null,
        titre: `${fiche.titre} (copie)`,
        publieLe: "",
        image: null,
        fichier: null,
      },
      etat: null,
      modifieLe: 0,
      memoriser: false,
    });

  const supprimer = (fiche: FicheActualite) => {
    if (window.confirm(questionSuppression(fiche.titre))) executer(() => supprimerActualite(fiche.id));
  };

  const actionsDe = (fiche: FicheActualite, etat: EtatActualite): ActionMenu[] => [
    { libelle: "Modifier", icone: "crayon", onClick: () => modifier(fiche, etat) },
    ...(etat === "publiee"
      ? [{ libelle: "Voir sur le site", icone: "externe" as const, onClick: () => window.open(`/actualites/${fiche.slug}`, "_blank", "noopener") }]
      : []),
    { libelle: "Dupliquer le texte", icone: "copie", onClick: () => dupliquer(fiche) },
    fiche.statut === "publie"
      ? { libelle: "Repasser en brouillon", icone: "page", onClick: () => executer(() => changerStatutActualite(fiche.id, "brouillon")) }
      : { libelle: "Publier", icone: "envoi", onClick: () => executer(() => changerStatutActualite(fiche.id, "publie")) },
    { libelle: "Supprimer", icone: "corbeille", danger: true, onClick: () => supprimer(fiche) },
  ];

  const fermer = useCallback(() => setEdition(null), []);
  const terminer = useCallback(
    (texte: string) => {
      setEdition(null);
      afficher(true, texte);
      router.refresh();
    },
    [afficher, router],
  );

  const boutonNouvelle = (
    <button
      type="button"
      onClick={nouvelle}
      className="inline-flex items-center gap-2 rounded-lg bg-club-950 px-3 py-2 text-[14px] font-medium text-white hover:bg-club-800"
    >
      <IconeAdmin nom="plus" className="size-4" />
      Nouvelle actualité
      <kbd aria-hidden="true" className="hidden rounded bg-white px-1.5 font-sans text-[11px] font-semibold text-club-950 sm:inline">
        N
      </kbd>
    </button>
  );

  return (
    <>
      <EnTeteBlog
        onglet="actualites"
        texte="Annoncez la vie du club : un titre, un texte, une image et un fichier à télécharger si besoin."
        page={lignes.length ? "/actualites" : null}
        action={lignes.length ? boutonNouvelle : null}
      />

      {lignes.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-neutral-300 px-5 py-14 text-center">
          <h2 className="text-[16px] font-semibold text-neutral-900">Aucune actualité pour l&apos;instant</h2>
          <p className="mb-5 mt-1 max-w-md text-[14px] text-neutral-500">
            État du parcours, vie de l&apos;association sportive, horaires des fêtes… Rien ne paraît sur le site avant que vous
            cliquiez sur « Publier ».
          </p>
          {boutonNouvelle}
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
                  <span className={cn("text-[13px] tabular-nums", onglet === o.cle ? "text-neutral-500" : "text-neutral-400")}>{o.nombre}</span>
                </button>
              ))}
            </nav>
            <div className="relative mb-2 w-full sm:w-64">
              <IconeAdmin nom="recherche" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher une actualité…"
                aria-label="Rechercher une actualité"
                className="w-full rounded-lg border border-neutral-200 py-1.5 pl-9 pr-3 text-[14px] outline-none placeholder:text-neutral-400 focus:border-neutral-300"
              />
            </div>
          </div>

          {visibles.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-neutral-300 px-5 py-12 text-center text-[14px] text-neutral-500">
              {terme ? "Aucune actualité ne correspond." : "Aucune actualité ici pour l'instant."}
            </p>
          ) : (
            <ul className={cn("mt-5 rounded-xl border border-neutral-200 transition-opacity", enCours && "opacity-60")}>
              {visibles.map(({ fiche, etat }) => {
                const format = fiche.fichier ? extensionAcceptee(fiche.fichier.url) : null;
                return (
                  <li
                    key={fiche.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-neutral-200 px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_112px_156px_auto]"
                  >
                    <button type="button" onClick={() => modifier(fiche, etat)} className="flex min-w-0 items-center gap-3 text-left">
                      {fiche.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={variantePetite(fiche.image.url)} alt="" loading="lazy" className="h-11 w-16 shrink-0 rounded-md bg-neutral-100 object-cover" />
                      ) : (
                        <span aria-hidden="true" className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-400">
                          <IconeAdmin nom="page" className="size-4" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-[14px] font-medium leading-snug text-neutral-900">{fiche.titre}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[12px] text-neutral-500">
                          <span className="truncate font-mono">/actualites/{fiche.slug}</span>
                          {format ? <span className="shrink-0 font-medium uppercase">{format}</span> : null}
                          {disponibleEn(fiche, "en") ? <span className="shrink-0 font-medium">EN</span> : null}
                        </span>
                      </span>
                    </button>
                    <span className="col-start-1 row-start-2 md:col-start-auto md:row-start-auto">
                      <Pastille {...etatsActualite[etat]} />
                    </span>
                    <span className="col-start-1 row-start-3 text-[13px] text-neutral-600 md:col-start-auto md:row-start-auto">
                      {libelleDate(fiche, etat)}
                    </span>
                    <span className="col-start-2 row-span-3 row-start-1 flex items-center gap-1 md:col-start-auto md:row-span-1 md:row-start-auto">
                      <button
                        type="button"
                        aria-label={`Modifier ${fiche.titre}`}
                        onClick={() => modifier(fiche, etat)}
                        className="hidden rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 md:block"
                      >
                        <IconeAdmin nom="crayon" className="size-4" />
                      </button>
                      <MenuActions actions={actionsDe(fiche, etat)} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {message}

      {edition ? (
        <EditeurActualite
          initial={edition.initial}
          etat={edition.etat}
          modifieLe={edition.modifieLe}
          memoriser={edition.memoriser}
          onFermer={fermer}
          onTermine={terminer}
        />
      ) : null}
    </>
  );
}
