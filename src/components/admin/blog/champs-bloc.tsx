"use client";

import { useEffect, useRef } from "react";

import { ChampLien } from "@/components/admin/champ-lien";
import { Champ, classeChamp, EditeurTexte } from "@/components/admin/competitions/champs";
import { IconeAdmin, type NomIconeAdmin } from "@/components/admin/icone-admin";
import { ZoneDepot } from "@/components/admin/zone-depot";
import { FORMATS_FICHIER_IMAGE } from "@/config/formats-medias";
import type { BlocArticle } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { ACCEPT_FICHIERS, extensionAcceptee, poidsFichier, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";
import { aTraduire, LIMITES_ARTICLE as MAX, textesBloc } from "@/lib/journal";

export type TypeInsertion = { type: BlocArticle["type"]; niveau?: 2 | 3; libelle: string; aide: string; icone: NomIconeAdmin };

export const typesBlocs: TypeInsertion[] = [
  { type: "texte", libelle: "Texte", aide: "Paragraphes, listes et liens", icone: "formulaire" },
  { type: "titre", niveau: 2, libelle: "Titre", aide: "Ouvre une section du sommaire", icone: "page" },
  { type: "titre", niveau: 3, libelle: "Sous-titre", aide: "Partie d'une section", icone: "page" },
  { type: "image", libelle: "Image", aide: "Avec sa description et sa légende", icone: "image" },
  { type: "essentiel", libelle: "L'essentiel", aide: "Encadré de résumé, un point par ligne", icone: "liste" },
  { type: "conseil", libelle: "Conseil du pro", aide: "Citation signée d'un enseignant", icone: "etoile" },
  { type: "tableau", libelle: "Tableau", aide: "Tarifs, comparatifs", icone: "grille" },
  { type: "faq", libelle: "Questions fréquentes", aide: "Questions et réponses à déplier", icone: "aide" },
  { type: "lien", libelle: "À lire aussi", aide: "Lien vers un autre article", icone: "livre" },
  { type: "bouton", libelle: "Bouton", aide: "Réserver, s'inscrire, voir les tarifs", icone: "cible" },
  { type: "fichier", libelle: "Fichier", aide: "PDF, Word, Excel à télécharger", icone: "envoi" },
];

export const libelleBloc = (bloc: BlocArticle) =>
  typesBlocs.find((t) => t.type === bloc.type && (bloc.type !== "titre" || t.niveau === bloc.niveau))?.libelle ?? "";

export type ArticleCitable = { id: string; titre: string };

/** Zone de texte qui grandit avec son contenu, sans cadre : titres, introduction, citations. */
export function ZoneAuto({
  valeur,
  onChange,
  className,
  ...props
}: { valeur: string; onChange: (valeur: string) => void } & Omit<React.ComponentProps<"textarea">, "value" | "onChange">) {
  const zone = useRef<HTMLTextAreaElement>(null);
  // Navigateurs sans `field-sizing` : hauteur recalculée à la main.
  useEffect(() => {
    const el = zone.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [valeur]);

  return (
    <textarea
      ref={zone}
      rows={1}
      value={valeur}
      onChange={(e) => onChange(e.target.value)}
      className={cn("field-sizing-content block w-full resize-none bg-transparent outline-none placeholder:text-neutral-400", className)}
      {...props}
    />
  );
}

/** Texte français rappelé au-dessus du champ anglais. */
export function Original({ texte }: { texte: string | undefined }) {
  return texte ? (
    <p lang="fr" className="mb-1.5 whitespace-pre-line border-l-2 border-neutral-200 pl-2.5 text-[13px] leading-relaxed text-neutral-500">
      {texte}
    </p>
  ) : null;
}

const boutonLeger = "rounded-md px-2 py-1 text-[13px] text-neutral-600 hover:bg-neutral-100 disabled:opacity-40";

/** Colonnes et lignes d'un tableau ; la première ligne porte les en-têtes. */
function ChampTableau({
  bloc,
  original,
  onChange,
}: {
  bloc: Extract<BlocArticle, { type: "tableau" }>;
  original?: Extract<BlocArticle, { type: "tableau" }>;
  onChange: (bloc: BlocArticle) => void;
}) {
  const { lignes } = bloc;
  const colonnes = lignes[0]?.length ?? 0;
  const ecrire = (i: number, j: number, texte: string) =>
    onChange({ ...bloc, lignes: lignes.map((l, k) => (k === i ? l.map((c, m) => (m === j ? texte : c)) : l)) });

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1">
          <tbody>
            {lignes.map((ligne, i) => (
              <tr key={i}>
                {ligne.map((cellule, j) => {
                  const francais = original?.lignes[i]?.[j];
                  return (
                    <td key={j} className="min-w-28 align-top">
                      <input
                        aria-label={i === 0 ? `En-tête de la colonne ${j + 1}` : `Ligne ${i}, colonne ${j + 1}`}
                        value={cellule}
                        onChange={(e) => ecrire(i, j, e.target.value)}
                        maxLength={MAX.ligne}
                        readOnly={francais !== undefined && !aTraduire(francais)}
                        placeholder={francais ?? (i === 0 ? "En-tête" : "")}
                        className={cn(classeChamp, "px-2 py-1.5 read-only:bg-neutral-50", i === 0 && "bg-neutral-50 font-medium")}
                      />
                    </td>
                  );
                })}
                {original ? null : (
                  <td className="w-7">
                    {i > 0 && lignes.length > 2 ? (
                      <button
                        type="button"
                        aria-label={`Retirer la ligne ${i}`}
                        onClick={() => onChange({ ...bloc, lignes: lignes.filter((_, k) => k !== i) })}
                        className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                      >
                        <IconeAdmin nom="fermer" className="size-3.5" />
                      </button>
                    ) : null}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {original ? null : (
        <div className="mt-1 flex flex-wrap gap-1">
          <button
            type="button"
            className={boutonLeger}
            disabled={lignes.length >= MAX.lignesTableau}
            onClick={() => onChange({ ...bloc, lignes: [...lignes, Array.from({ length: colonnes }, () => "")] })}
          >
            Ajouter une ligne
          </button>
          <button
            type="button"
            className={boutonLeger}
            disabled={colonnes >= MAX.colonnes}
            onClick={() => onChange({ ...bloc, lignes: lignes.map((l) => [...l, ""]) })}
          >
            Ajouter une colonne
          </button>
          <button
            type="button"
            className={boutonLeger}
            disabled={colonnes <= 1}
            onClick={() => onChange({ ...bloc, lignes: lignes.map((l) => l.slice(0, -1)) })}
          >
            Retirer la dernière colonne
          </button>
        </div>
      )}
    </>
  );
}

/**
 * Champs d'un bloc. Avec `original` (le bloc français), seuls les textes se
 * modifient : c'est l'écran de traduction.
 */
export function ChampsBloc({
  bloc,
  original,
  onChange,
  onSuivant,
  onMenu,
  image,
  fichier,
  onImage,
  onFichier,
  articles,
  enseignants,
}: {
  bloc: BlocArticle;
  original?: BlocArticle;
  onChange: (bloc: BlocArticle) => void;
  /** Entrée dans un titre : bloc de texte à la suite. */
  onSuivant?: () => void;
  /** « / » dans un texte vide : choix d'un bloc. */
  onMenu?: () => void;
  /** Image choisie, pas encore en ligne. */
  image?: string;
  fichier?: File;
  onImage?: (fichier: File, alt?: string) => void;
  onFichier?: (fichier: File) => void;
  articles: ArticleCitable[];
  enseignants: { nom: string; titre: string }[];
}) {
  const francais = original ? textesBloc(original) : [];
  const langue = original ? "en" : undefined;

  switch (bloc.type) {
    case "titre":
      return (
        <>
          <Original texte={francais[0]} />
          <ZoneAuto
            lang={langue}
            aria-label={libelleBloc(bloc)}
            valeur={bloc.texte}
            onChange={(texte) => onChange({ ...bloc, texte: texte.replace(/\n/g, " ") })}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              onSuivant?.();
            }}
            maxLength={MAX.titreBloc}
            placeholder={bloc.niveau === 2 ? "Titre de la section" : "Sous-titre"}
            className={cn("font-butler font-medium leading-snug text-club-950", bloc.niveau === 2 ? "text-[26px]" : "text-[20px]")}
          />
        </>
      );

    case "texte":
      return (
        <>
          <Original texte={francais[0]} />
          <EditeurTexte
            id={`${langue ?? "fr"}-${bloc.id}`}
            valeur={bloc.texte}
            onChange={(texte) => (texte === "/" && onMenu ? onMenu() : onChange({ ...bloc, texte }))}
            exemple={original ? "" : "Écrivez ici, ou tapez « / » pour choisir un autre bloc"}
            longueurMax={MAX.texte}
            lignes={3}
            autoHauteur
            titres={false}
          />
        </>
      );

    case "essentiel":
      return (
        <>
          <Original texte={francais[0]} />
          <ZoneAuto
            lang={langue}
            aria-label="Points à retenir, un par ligne"
            valeur={bloc.texte}
            onChange={(texte) => onChange({ ...bloc, texte })}
            maxLength={2000}
            placeholder={original ? "" : "Un point à retenir par ligne"}
            className="border-l-2 border-or-500 bg-sable-50 px-4 py-3 text-[15px] leading-[1.8] text-neutral-900"
          />
        </>
      );

    case "conseil":
      return (
        <div className="space-y-3">
          <div>
            <Original texte={francais[0]} />
            <ZoneAuto
              lang={langue}
              aria-label="Citation"
              valeur={bloc.texte}
              onChange={(texte) => onChange({ ...bloc, texte })}
              maxLength={1000}
              placeholder={original ? "" : "« Les premières séances, oubliez le score. »"}
              className="border border-neutral-200 px-4 py-3 font-butler text-[19px] leading-normal text-club-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {original ? null : (
              <Champ libelle="Nom">
                {(id) => (
                  <>
                    <input
                      id={id}
                      list={`${id}-liste`}
                      value={bloc.nom}
                      onChange={(e) => {
                        const connu = enseignants.find((p) => p.nom === e.target.value);
                        onChange({ ...bloc, nom: e.target.value, fonction: connu?.titre ?? bloc.fonction });
                      }}
                      maxLength={80}
                      className={classeChamp}
                    />
                    <datalist id={`${id}-liste`}>
                      {enseignants.map((p) => (
                        <option key={p.nom} value={p.nom} />
                      ))}
                    </datalist>
                  </>
                )}
              </Champ>
            )}
            {original && !francais[1] ? null : (
              <Champ libelle="Fonction">
                {(id) => (
                  <>
                    <Original texte={francais[1]} />
                    <input id={id} lang={langue} value={bloc.fonction} onChange={(e) => onChange({ ...bloc, fonction: e.target.value })} maxLength={80} className={classeChamp} />
                  </>
                )}
              </Champ>
            )}
          </div>
        </div>
      );

    case "image":
      return (
        <div className="space-y-3">
          {original ? null : (
            <ZoneDepot
              id={`image-${bloc.id}`}
              accept="image/jpeg,image/png,image/webp"
              icone="image"
              invite="Ajouter une image"
              formats={`1600 px de large conseillés, portrait ou paysage. ${FORMATS_FICHIER_IMAGE}.`}
              mediatheque="image"
              fichier={
                bloc.image && (image || bloc.image.url)
                  ? {
                      // eslint-disable-next-line @next/next/no-img-element
                      vignette: <img src={image ?? bloc.image.url} alt="" className="h-20 w-32 shrink-0 rounded-md object-cover" />,
                      nom: image ? "Nouvelle image" : "Image en ligne",
                      detail: `${bloc.image.width} × ${bloc.image.height} px`,
                    }
                  : null
              }
              onChoisir={(f, alt) => onImage?.(f, alt)}
              onRetirer={() => onChange({ ...bloc, image: null })}
            />
          )}
          {bloc.image ? (
            <>
              <Champ
                libelle="Description de l'image"
                requis={!original}
                aide={original ? undefined : "Ce que l'on voit, en une phrase. Lue aux personnes malvoyantes et par Google."}
              >
                {(id) => (
                  <>
                    <Original texte={francais[0]} />
                    <input
                      id={id}
                      lang={langue}
                      value={bloc.image?.alt ?? ""}
                      onChange={(e) => onChange({ ...bloc, image: bloc.image && { ...bloc.image, alt: e.target.value } })}
                      maxLength={160}
                      className={classeChamp}
                    />
                  </>
                )}
              </Champ>
              {original && !francais[1] ? null : (
                <Champ libelle="Légende" facultatif={!original}>
                  {(id) => (
                    <>
                      <Original texte={francais[1]} />
                      <input id={id} lang={langue} value={bloc.legende} onChange={(e) => onChange({ ...bloc, legende: e.target.value })} maxLength={MAX.ligne} className={classeChamp} />
                    </>
                  )}
                </Champ>
              )}
            </>
          ) : null}
        </div>
      );

    case "tableau":
      return (
        <div className="space-y-3">
          <ChampTableau bloc={bloc} original={original?.type === "tableau" ? original : undefined} onChange={onChange} />
          {original && !francais.at(-1) ? null : (
            <Champ libelle="Légende" facultatif={!original}>
              {(id) => (
                <>
                  <Original texte={francais.at(-1)} />
                  <input
                    id={id}
                    lang={langue}
                    value={bloc.legende}
                    onChange={(e) => onChange({ ...bloc, legende: e.target.value })}
                    maxLength={MAX.ligne}
                    placeholder={original ? "" : "Tarifs de l'Académie, saison 2027"}
                    className={classeChamp}
                  />
                </>
              )}
            </Champ>
          )}
        </div>
      );

    case "faq": {
      const majQuestion = (i: number, champs: Partial<(typeof bloc.questions)[number]>) =>
        onChange({ ...bloc, questions: bloc.questions.map((q, k) => (k === i ? { ...q, ...champs } : q)) });
      return (
        <div className="space-y-3">
          {bloc.questions.map((q, i) => (
            <div key={i} className="rounded-lg border border-neutral-200 p-3">
              <Original texte={francais[2 * i]} />
              <div className="flex items-start gap-2">
                <input
                  aria-label={`Question ${i + 1}`}
                  lang={langue}
                  value={q.question}
                  onChange={(e) => majQuestion(i, { question: e.target.value })}
                  maxLength={MAX.ligne}
                  placeholder={original ? "" : "À quel âge peut-on commencer le golf ?"}
                  className={cn(classeChamp, "font-medium")}
                />
                {original || bloc.questions.length === 1 ? null : (
                  <button
                    type="button"
                    aria-label={`Retirer la question ${i + 1}`}
                    onClick={() => onChange({ ...bloc, questions: bloc.questions.filter((_, k) => k !== i) })}
                    className="mt-1 rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                  >
                    <IconeAdmin nom="fermer" className="size-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-2">
                <Original texte={francais[2 * i + 1]} />
                <ZoneAuto
                  aria-label={`Réponse ${i + 1}`}
                  lang={langue}
                  valeur={q.reponse}
                  onChange={(reponse) => majQuestion(i, { reponse })}
                  maxLength={2000}
                  placeholder={original ? "" : "Réponse"}
                  className={cn(classeChamp, "min-h-16 leading-relaxed")}
                />
              </div>
            </div>
          ))}
          {original ? null : (
            <button
              type="button"
              disabled={bloc.questions.length >= MAX.questions}
              onClick={() => onChange({ ...bloc, questions: [...bloc.questions, { question: "", reponse: "" }] })}
              className={boutonLeger}
            >
              Ajouter une question
            </button>
          )}
        </div>
      );
    }

    case "bouton":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {original && !francais[0] ? null : (
            <Champ libelle="Phrase" facultatif={!original} className="sm:col-span-2">
              {(id) => (
                <>
                  <Original texte={francais[0]} />
                  <input
                    id={id}
                    lang={langue}
                    value={bloc.titre}
                    onChange={(e) => onChange({ ...bloc, titre: e.target.value })}
                    maxLength={120}
                    placeholder={original ? "" : "Réservez une initiation à l'Académie"}
                    className={classeChamp}
                  />
                </>
              )}
            </Champ>
          )}
          <Champ libelle="Texte du bouton" requis={!original}>
            {(id) => (
              <>
                <Original texte={francais[1]} />
                <input
                  id={id}
                  lang={langue}
                  value={bloc.libelle}
                  onChange={(e) => onChange({ ...bloc, libelle: e.target.value })}
                  maxLength={40}
                  placeholder={original ? "" : "Réserver"}
                  className={classeChamp}
                />
              </>
            )}
          </Champ>
          {original ? null : (
            <Champ libelle="Lien" requis>
              {(id) => <ChampLien id={id} valeur={bloc.lien} onChange={(lien) => onChange({ ...bloc, lien })} />}
            </Champ>
          )}
        </div>
      );

    case "lien":
      return original ? null : articles.length ? (
        <select
          aria-label="Article à lire aussi"
          value={bloc.article}
          onChange={(e) => onChange({ ...bloc, article: e.target.value })}
          className={classeChamp}
        >
          <option value="">Choisir un article…</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titre}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-[14px] text-neutral-500">Il n&apos;y a pas encore d&apos;autre article à proposer.</p>
      );

    case "fichier": {
      const extension = extensionAcceptee(fichier?.name ?? bloc.fichier?.url ?? "");
      return (
        <div className="space-y-3">
          {original ? null : (
            <ZoneDepot
              id={`fichier-${bloc.id}`}
              accept={ACCEPT_FICHIERS}
              icone="envoi"
              invite="Ajouter un PDF ou un autre fichier"
              formats="PDF, Word, Excel ou image, 4 Mo maximum"
              mediatheque="document"
              fichier={
                bloc.fichier && extension
                  ? {
                      vignette: (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-[10px] font-bold uppercase text-neutral-700">
                          {extension}
                        </span>
                      ),
                      nom: fichier?.name ?? bloc.fichier.nom,
                      detail: `${TYPES_FICHIERS[extension].libelle}, ${poidsFichier(bloc.fichier.taille)}`,
                    }
                  : null
              }
              onChoisir={(f) => onFichier?.(f)}
              onRetirer={() => onChange({ ...bloc, fichier: null })}
            />
          )}
          {bloc.fichier ? (
            <Champ libelle="Nom affiché du fichier">
              {(id) => (
                <>
                  <Original texte={francais[0]} />
                  <input
                    id={id}
                    lang={langue}
                    value={bloc.fichier?.nom ?? ""}
                    onChange={(e) => onChange({ ...bloc, fichier: bloc.fichier && { ...bloc.fichier, nom: e.target.value } })}
                    maxLength={100}
                    className={classeChamp}
                  />
                </>
              )}
            </Champ>
          ) : null}
        </div>
      );
    }
  }
}
