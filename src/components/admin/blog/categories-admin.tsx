"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  deplacerCategorie,
  sauvegarderCategorie,
  supprimerCategorie,
} from "@/app/(admin)/admin/(tableau-de-bord)/blog/categories/actions";
import { Original, ZoneAuto } from "@/components/admin/blog/champs-bloc";
import { EnTeteBlog } from "@/components/admin/blog/en-tete";
import { Champ, classeChamp, Segments } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { MenuActions } from "@/components/admin/menu-actions";
import { useMessage } from "@/components/admin/message";
import type { CategorieJournal } from "@/lib/api/types";
import { slugifier } from "@/lib/admin/formulaire-competition";
import { cn } from "@/lib/cn";

type Textes = Pick<CategorieJournal, "nom" | "description" | "titreGoogle" | "descriptionGoogle">;

const VIDE: Textes = { nom: "", description: "", titreGoogle: "", descriptionGoogle: "" };

/** Formulaire d'une catégorie, ouvert sous sa ligne. */
function FormulaireCategorie({
  categorie,
  adresseFigee,
  enCours,
  onEnregistrer,
  onAnnuler,
}: {
  categorie: CategorieJournal | null;
  adresseFigee: boolean;
  enCours: boolean;
  onEnregistrer: (c: Parameters<typeof sauvegarderCategorie>[0]) => void;
  onAnnuler: () => void;
}) {
  const [langue, setLangue] = useState<"fr" | "en">("fr");
  const [fr, setFr] = useState<Textes>(categorie ?? VIDE);
  const [en, setEn] = useState<Textes>({ ...VIDE, ...categorie?.traductions.en });
  const [slug, setSlug] = useState(categorie?.slug ?? "");
  const anglais = langue === "en";
  const textes = anglais ? en : fr;
  const maj = (champs: Partial<Textes>) => (anglais ? setEn((t) => ({ ...t, ...champs })) : setFr((t) => ({ ...t, ...champs })));
  const lang = anglais ? "en" : undefined;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onEnregistrer({
          id: categorie?.id ?? null,
          slug,
          nom: fr.nom,
          description: fr.description,
          titreGoogle: fr.titreGoogle,
          descriptionGoogle: fr.descriptionGoogle,
          traductions: { en },
        });
      }}
      className="space-y-4 border-t border-neutral-200 bg-neutral-50/60 px-4 py-5 first:border-t-0"
    >
      <Segments
        libelle="Langue"
        valeur={langue}
        onChange={setLangue}
        options={[
          { valeur: "fr", libelle: "Français" },
          { valeur: "en", libelle: "Anglais" },
        ]}
        className="w-56"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ libelle="Nom" requis={!anglais}>
          {(id) => (
            <>
              {anglais ? <Original texte={fr.nom} /> : null}
              <input id={id} lang={lang} autoFocus value={textes.nom} onChange={(e) => maj({ nom: e.target.value })} maxLength={60} className={classeChamp} />
            </>
          )}
        </Champ>
        {anglais ? null : (
          <Champ
            libelle="Adresse"
            aide={adresseFigee ? "Des articles sont parus ici : l'adresse ne change plus." : "Reprise du nom si vous la laissez vide."}
          >
            {(id) => (
              <input
                id={id}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                onBlur={(e) => setSlug(slugifier(e.target.value))}
                readOnly={adresseFigee}
                maxLength={80}
                placeholder={slugifier(fr.nom)}
                className={cn(classeChamp, "font-mono text-[13px] read-only:bg-neutral-50 read-only:text-neutral-500")}
              />
            )}
          </Champ>
        )}
      </div>
      <Champ libelle="Description" facultatif={!anglais} aide={anglais ? undefined : "Affichée en haut de la page de la catégorie."}>
        {(id) => (
          <>
            {anglais ? <Original texte={fr.description} /> : null}
            <ZoneAuto
              id={id}
              lang={lang}
              valeur={textes.description}
              onChange={(description) => maj({ description })}
              maxLength={300}
              className={cn(classeChamp, "min-h-16 leading-relaxed")}
            />
          </>
        )}
      </Champ>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ libelle="Titre dans Google" facultatif>
          {(id) => (
            <input
              id={id}
              lang={lang}
              value={textes.titreGoogle}
              onChange={(e) => maj({ titreGoogle: e.target.value })}
              maxLength={100}
              placeholder={textes.nom}
              className={classeChamp}
            />
          )}
        </Champ>
        <Champ libelle="Description dans Google" facultatif>
          {(id) => (
            <input
              id={id}
              lang={lang}
              value={textes.descriptionGoogle}
              onChange={(e) => maj({ descriptionGoogle: e.target.value })}
              maxLength={255}
              placeholder={textes.description}
              className={classeChamp}
            />
          )}
        </Champ>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enCours || !fr.nom.trim()}
          className="rounded-lg bg-club-950 px-3.5 py-2 text-[14px] font-medium text-white hover:bg-club-800 disabled:opacity-50"
        >
          Enregistrer
        </button>
        <button type="button" onClick={onAnnuler} className="rounded-lg px-3 py-2 text-[14px] text-neutral-600 hover:bg-neutral-100">
          Annuler
        </button>
      </div>
    </form>
  );
}

/** Onglet « Catégories » : les thèmes du Journal, dans l'ordre où le site les montre. */
export function CategoriesAdmin({
  categories,
}: {
  /** `articles` : tous ; `parus` : ceux qui figent l'adresse. */
  categories: (CategorieJournal & { articles: number; parus: number })[];
}) {
  const router = useRouter();
  const [ouverte, setOuverte] = useState<string | "nouvelle" | null>(null);
  const { message, afficher } = useMessage();
  const [enCours, demarrer] = useTransition();

  const executer = (action: () => Promise<{ ok: boolean; message: string }>) =>
    demarrer(async () => {
      const resultat = await action().catch(() => ({ ok: false, message: "La connexion a été interrompue. Réessayez." }));
      afficher(resultat.ok, resultat.message);
      if (!resultat.ok) return;
      setOuverte(null);
      router.refresh();
    });

  const formulaire = (categorie: (typeof categories)[number] | null) => (
    <FormulaireCategorie
      categorie={categorie}
      adresseFigee={Boolean(categorie?.parus)}
      enCours={enCours}
      onEnregistrer={(c) => executer(() => sauvegarderCategorie(c))}
      onAnnuler={() => setOuverte(null)}
    />
  );

  return (
    <>
      <EnTeteBlog
        onglet="categories"
        texte="Les thèmes du Journal. Un thème apparaît sur le site dès qu'il a un article publié."
        page={null}
        action={
          <button
            type="button"
            onClick={() => setOuverte("nouvelle")}
            className="inline-flex items-center gap-2 rounded-lg bg-club-950 px-3 py-2 text-[14px] font-medium text-white hover:bg-club-800"
          >
            <IconeAdmin nom="plus" className="size-4" />
            Nouvelle catégorie
          </button>
        }
      />

      <div className={cn("mt-6 rounded-xl border border-neutral-200 transition-opacity", enCours && "opacity-60")}>
        {ouverte === "nouvelle" ? formulaire(null) : null}
        <ul>
          {categories.map((c, rang) => (
            <li key={c.id} className="border-t border-neutral-200 first:border-t-0">
              <div className="flex items-center gap-3 px-4 py-3">
                <button type="button" onClick={() => setOuverte(ouverte === c.id ? null : c.id)} aria-expanded={ouverte === c.id} className="min-w-0 flex-1 text-left">
                  <span className="block text-[14px] font-medium text-neutral-900">{c.nom}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-neutral-500">{c.description || "Sans description"}</span>
                </button>
                <span className="shrink-0 text-[13px] tabular-nums text-neutral-500">
                  {c.articles} article{c.articles > 1 ? "s" : ""}
                </span>
                <span className="flex shrink-0">
                  <button
                    type="button"
                    aria-label={`Monter ${c.nom}`}
                    disabled={rang === 0 || enCours}
                    onClick={() => executer(() => deplacerCategorie(c.id, -1))}
                    className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-30"
                  >
                    <IconeAdmin nom="chevronHaut" className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Descendre ${c.nom}`}
                    disabled={rang === categories.length - 1 || enCours}
                    onClick={() => executer(() => deplacerCategorie(c.id, 1))}
                    className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-30"
                  >
                    <IconeAdmin nom="chevronHaut" className="size-4 rotate-180" />
                  </button>
                </span>
                <MenuActions
                  actions={[
                    { libelle: "Modifier", icone: "crayon", onClick: () => setOuverte(c.id) },
                    {
                      libelle: "Supprimer",
                      icone: "corbeille",
                      danger: true,
                      onClick: () => {
                        if (window.confirm(`Supprimer la catégorie « ${c.nom} » ?`)) executer(() => supprimerCategorie(c.id));
                      },
                    },
                  ]}
                />
              </div>
              {ouverte === c.id ? formulaire(c) : null}
            </li>
          ))}
        </ul>
        {categories.length === 0 && ouverte !== "nouvelle" ? (
          <p className="px-5 py-12 text-center text-[14px] text-neutral-500">Aucune catégorie. Créez-en une pour écrire un article.</p>
        ) : null}
      </div>
      {message}
    </>
  );
}
