import Image from "next/image";

import { CarteFichier } from "@/components/sections/carte-fichier";
import { BoutonOr } from "@/components/ui/bouton-or";
import { Lien as Link } from "@/components/ui/lien";
import { TexteRiche } from "@/components/ui/texte-riche";
import type { BlocArticle } from "@/lib/api/types";
import { sommaireArticle, TITRE_ESSENTIEL, TITRE_FAQ } from "@/lib/journal";
import { cn } from "@/lib/cn";

type Outils = {
  tr: (francais: string) => string;
  lien: (chemin: string) => string;
  locale: string;
  /** Articles cités par « À lire aussi », par identifiant ; un article absent n'est pas affiché. */
  cites: Record<string, { titre: string; chemin: string }>;
  /** Format des fichiers pas encore en ligne, par bloc (aperçu du back-office). */
  extensions?: Record<string, string>;
};

const titreSection = "scroll-mt-28 text-balance font-butler text-[28px] font-medium leading-[1.2] text-club-950 sm:text-[34px]";

const lignesPleines = (texte: string) =>
  texte
    .split("\n")
    .map((ligne) => ligne.replace(/^\s*[-•*]\s+/, "").trim())
    .filter(Boolean);

function Bloc({ bloc, ancre, tr, lien, locale, cites, extensions }: Outils & { bloc: BlocArticle; ancre?: string }) {
  switch (bloc.type) {
    case "titre":
      return bloc.niveau === 2 ? (
        <h2 id={ancre} className={cn(titreSection, "mt-14 first:mt-0")}>
          {bloc.texte}
        </h2>
      ) : (
        <h3 className="mt-9 text-balance font-butler text-[22px] font-medium leading-snug text-club-950 sm:text-[24px]">{bloc.texte}</h3>
      );

    case "texte":
      return (
        <TexteRiche
          source={bloc.texte}
          lien={lien}
          className="mt-5 space-y-5 text-[17px] leading-[1.75] text-encre/85 first:mt-0 sm:text-[18px] [&_a]:text-club-800 [&_ul]:marker:text-or-500"
        />
      );

    case "image":
      return bloc.image ? (
        <figure className="mt-9 first:mt-0">
          <Image
            src={bloc.image.url}
            alt={bloc.image.alt}
            width={bloc.image.width}
            height={bloc.image.height}
            sizes="(min-width: 1024px) 680px, 92vw"
            className={cn("h-auto", bloc.image.height > bloc.image.width ? "mx-auto w-full max-w-md" : "w-full")}
          />
          {bloc.legende ? <figcaption className="mt-3 text-[14px] text-gris-500">{bloc.legende}</figcaption> : null}
        </figure>
      ) : null;

    case "essentiel":
      return (
        <section aria-labelledby={ancre} className="mt-9 border-l-2 border-or-500 bg-sable-50 px-6 py-6 first:mt-0 sm:px-8 sm:py-7">
          <h2 id={ancre} className="scroll-mt-28 text-[17px] font-semibold text-club-950">
            {tr(TITRE_ESSENTIEL)}
          </h2>
          <ul className="mt-4 space-y-3 text-[17px] leading-relaxed text-encre/85">
            {lignesPleines(bloc.texte).map((point, i) => (
              <li key={i} className="flex gap-3.5">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-[7px] size-3.5 shrink-0 text-or-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m2.5 8.5 3.5 3.5 7.5-8" />
                </svg>
                {point}
              </li>
            ))}
          </ul>
        </section>
      );

    case "conseil":
      return (
        <figure className="mt-9 border border-club-950/15 px-6 py-7 first:mt-0 sm:px-8">
          <p className="text-[15px] font-semibold text-or-600">{tr("Le conseil du pro")}</p>
          <blockquote className="mt-3 text-pretty font-butler text-[22px] leading-[1.45] text-club-950 sm:text-[25px]">
            {bloc.texte}
          </blockquote>
          {bloc.nom ? (
            <figcaption className="mt-4 text-[15px] text-encre/75">
              <span className="font-semibold text-club-950">{bloc.nom}</span>
              {bloc.fonction ? `, ${bloc.fonction.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}` : ""}
            </figcaption>
          ) : null}
        </figure>
      );

    case "tableau": {
      const [entetes = [], ...lignes] = bloc.lignes;
      return (
        <figure className="mt-9 first:mt-0">
          {/* Défilement propre au tableau : la page ne déborde pas sur téléphone. */}
          <div tabIndex={0} role="region" aria-label={bloc.legende || tr("Tableau")} className="overflow-x-auto border border-club-950/15">
            <table className={cn("w-full text-left text-[15px] sm:text-[16px]", entetes.length > 3 && "min-w-[560px]")}>
              <thead className="bg-club-800 text-sable-50">
                <tr>
                  {entetes.map((cellule, i) => (
                    <th key={i} scope="col" className="px-4 py-3 text-[14px] font-semibold sm:px-5">
                      {cellule}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lignes.map((ligne, i) => (
                  <tr key={i} className="border-t border-club-950/10 even:bg-sable-50">
                    {ligne.map((cellule, j) =>
                      j === 0 ? (
                        <th key={j} scope="row" className="px-4 py-3.5 font-medium text-club-950 sm:px-5">
                          {cellule}
                        </th>
                      ) : (
                        <td key={j} className="px-4 py-3.5 text-encre/80 sm:px-5">
                          {cellule}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {bloc.legende ? <figcaption className="mt-3 text-[14px] text-gris-500">{bloc.legende}</figcaption> : null}
        </figure>
      );
    }

    case "faq":
      return (
        <section aria-labelledby={ancre} className="mt-14 first:mt-0">
          <h2 id={ancre} className={titreSection}>
            {tr(TITRE_FAQ)}
          </h2>
          <div className="mt-6 border-t border-club-950/15">
            {bloc.questions
              .filter((q) => q.question && q.reponse)
              .map((q, i) => (
                <details key={i} open={i === 0} className="group border-b border-club-950/15">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold leading-snug text-club-950 [&::-webkit-details-marker]:hidden">
                    {q.question}
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-or-600" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M2 8h12" />
                      <path d="M8 2v12" className="group-open:hidden" />
                    </svg>
                  </summary>
                  <TexteRiche source={q.reponse} lien={lien} className="space-y-4 pb-6 pr-8 text-[17px] leading-relaxed text-encre/80 [&_a]:text-club-800" />
                </details>
              ))}
          </div>
        </section>
      );

    case "bouton":
      return bloc.lien && bloc.libelle ? (
        <aside className="mt-9 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 bg-club-800 px-6 py-6 first:mt-0 sm:px-8 sm:py-7">
          {bloc.titre ? (
            <p className="min-w-0 flex-[1_1_16rem] text-balance font-butler text-[22px] leading-snug text-sable-50 sm:text-[24px]">{bloc.titre}</p>
          ) : null}
          <BoutonOr href={bloc.lien} className="px-6 py-3.5 text-[13px] tracking-[0.06em]">
            {bloc.libelle}
          </BoutonOr>
        </aside>
      ) : null;

    case "lien": {
      const cite = cites[bloc.article];
      return cite ? (
        <p className="mt-9 border-l-2 border-or-500 bg-sable-50 px-6 py-5 text-[17px] leading-snug first:mt-0">
          <span className="font-semibold text-club-950">{tr("À lire aussi")}</span>{" "}
          <Link href={cite.chemin} className="text-club-800 underline underline-offset-4 hover:text-club-950">
            {cite.titre}
          </Link>
        </p>
      ) : null;
    }

    case "fichier":
      return bloc.fichier ? (
        <div className="mt-9 first:mt-0">
          <CarteFichier fichier={bloc.fichier} extension={extensions?.[bloc.id]} tr={tr} locale={locale} />
        </div>
      ) : null;
  }
}

/** Contenu d'un article. Sans accès serveur : l'aperçu du back-office utilise le même rendu que le site. */
export function CorpsArticle({ blocs, ...outils }: Outils & { blocs: BlocArticle[] }) {
  const ancres = new Map(sommaireArticle(blocs, outils.tr).map((section) => [section.id, section.ancre]));
  return (
    <>
      {blocs.map((bloc) => (
        <Bloc key={bloc.id} bloc={bloc} ancre={ancres.get(bloc.id)} {...outils} />
      ))}
    </>
  );
}
