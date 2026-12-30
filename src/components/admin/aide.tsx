"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import { useRef, useState } from "react";

import { IconeAdmin } from "@/components/admin/icone-admin";
import { equipeOrion } from "@/config/admin";
import { ecransAide, guidesAide, questionsAide, sujetsAide, type CleEcran, type EntreeAide, type SujetAide } from "@/config/aide";
import { cn } from "@/lib/cn";

const normaliser = (texte: string) =>
  texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const ecrans: EntreeAide[] = (Object.keys(ecransAide) as CleEcran[]).map((cle) => ({
  titre: ecransAide[cle].titre,
  reponse: ecransAide[cle].texte,
  sujet: ecransAide[cle].sujet,
  ecran: cle,
}));

const sections = [
  { id: "guides", titre: "Guides pas à pas", entrees: guidesAide },
  { id: "questions", titre: "Questions fréquentes", entrees: questionsAide },
  { id: "ecrans", titre: "Les écrans du back-office", entrees: ecrans },
];

function Entree({ entree }: { entree: EntreeAide }) {
  const ecran = entree.ecran ? ecransAide[entree.ecran] : null;
  return (
    <details className="group border-t border-neutral-200 first:border-t-0">
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 rounded-lg py-3 text-[14px] font-medium text-neutral-900 outline-none hover:text-club-600 focus-visible:ring-2 focus-visible:ring-club-600/40 group-open:text-club-800 [&::-webkit-details-marker]:hidden">
        <IconeAdmin nom={ecran?.icone ?? (entree.sujet === "compte" ? "cadenas" : "aide")} className="size-[18px] shrink-0 text-club-600" />
        <span className="flex-1">{entree.titre}</span>
        {/* « chevronHaut » retourné : fermé, il pointe vers le bas. */}
        <IconeAdmin nom="chevronHaut" className="size-4 shrink-0 rotate-180 text-neutral-400 transition-transform group-open:rotate-0" />
      </summary>
      <div className="max-w-[68ch] pb-5 text-[14px] leading-relaxed text-neutral-600 sm:pl-[30px]">
        {Array.isArray(entree.reponse) ? (
          <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-club-600">
            {entree.reponse.map((etape) => (
              <li key={etape}>{etape}</li>
            ))}
          </ol>
        ) : (
          <p>{entree.reponse}</p>
        )}
        {ecran ? (
          <Link href={ecran.href as Route} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-club-800 underline-offset-4 hover:underline">
            Ouvrir {ecran.titre}
            <IconeAdmin nom="chevronDroite" className="size-3.5" />
          </Link>
        ) : null}
      </div>
    </details>
  );
}

/** Écran « Aide & contact » : recherche, guides, questions fréquentes, et l'équipe Orion Studio. */
export function AideAdmin({ lienContact }: { lienContact: string }) {
  const [recherche, setRecherche] = useState("");
  const [sujet, setSujet] = useState<SujetAide | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const contact = useRef<HTMLElement>(null);

  const mots = normaliser(recherche).split(" ").filter(Boolean);
  const dansTitre = (e: EntreeAide) => mots.every((mot) => normaliser(e.titre).includes(mot));
  const resultats = sections.map((section) => ({
    ...section,
    entrees: section.entrees
      .filter((e) => {
        const texte = normaliser([e.titre, e.reponse, e.ecran ? ecransAide[e.ecran].titre : ""].flat().join(" "));
        return (!sujet || e.sujet === sujet) && mots.every((mot) => texte.includes(mot));
      })
      .sort((a, b) => Number(dansTitre(b)) - Number(dansTitre(a))),
  }));
  const total = resultats.reduce((somme, s) => somme + s.entrees.length, 0);
  const filtre = mots.length > 0 || sujet !== null;
  const filtres: [SujetAide | null, string][] = [[null, "Tout"], ...(Object.entries(sujetsAide) as [SujetAide, string][])];

  return (
    <>
      <header className="relative overflow-hidden rounded-xl bg-club-950 px-5 py-6 text-white sm:px-8 sm:py-8">
        <Image src="/images/banner.jpg" alt="" fill preload sizes="(min-width: 1024px) 1110px, 100vw" className="object-cover object-[50%_60%]" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-club-950 via-club-950/90 to-club-950/35" />
        <div className="relative">
          <h1 className="text-[14px] font-medium text-white/80">Aide &amp; contact</h1>
          <p className="mt-1 text-[26px] font-semibold leading-tight tracking-tight sm:text-[32px]">Que souhaitez-vous faire ?</p>
          <div className="relative mt-5 max-w-[530px]">
            <IconeAdmin nom="recherche" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-club-600" />
            <input
              ref={champ}
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Chercher dans l'aide…"
              aria-label="Chercher dans l'aide"
              autoComplete="off"
              className="h-12 w-full rounded-lg bg-white pl-12 pr-4 text-[16px] text-neutral-900 outline-none placeholder:text-neutral-500 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-or-400"
            />
          </div>
          <button type="button" onClick={() => contact.current?.focus()} className="mt-4 text-[14px] underline underline-offset-4 xl:hidden">
            Contacter Orion Studio
          </button>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div role="group" aria-label="Filtrer par sujet" className="flex flex-wrap gap-1.5">
            {filtres.map(([cle, libelle]) => (
              <button
                key={libelle}
                type="button"
                aria-pressed={sujet === cle}
                onClick={() => setSujet(cle)}
                className={cn(
                  "rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                  sujet === cle ? "bg-club-950 text-white" : "text-neutral-600 hover:bg-neutral-100",
                )}
              >
                {libelle}
              </button>
            ))}
          </div>
          <div className={cn("flex items-center justify-between gap-4 text-[13px] text-neutral-500", filtre && "mt-4")}>
            <p role="status">{filtre ? (total ? `${total} résultat${total > 1 ? "s" : ""}` : "Aucun résultat") : ""}</p>
            {filtre ? (
              <button
                type="button"
                onClick={() => {
                  setRecherche("");
                  setSujet(null);
                  champ.current?.focus();
                }}
                className="font-medium text-club-800 underline underline-offset-4"
              >
                Tout afficher
              </button>
            ) : null}
          </div>

          {resultats.map((section) =>
            section.entrees.length ? (
              <section key={section.id} aria-labelledby={`aide-${section.id}`} className="mt-6">
                <h2 id={`aide-${section.id}`} className="text-[17px] font-semibold tracking-tight text-neutral-900">
                  {section.titre}
                </h2>
                <div className="mt-3 rounded-xl border border-neutral-200 px-4 sm:px-5">
                  {section.entrees.map((entree) => (
                    <Entree key={entree.titre} entree={entree} />
                  ))}
                </div>
              </section>
            ) : null,
          )}
          {total ? null : (
            <div className="mt-5 rounded-xl border border-dashed border-neutral-300 px-5 py-12 text-center">
              <h2 className="text-[16px] font-semibold text-neutral-900">Essayez un autre mot ou changez de sujet.</h2>
              <p className="mt-1 text-[14px] text-neutral-500">
                Par exemple « compétition », « photo » ou « mot de passe ». Vous pouvez aussi contacter Orion Studio.
              </p>
            </div>
          )}
        </div>

        <aside
          ref={contact}
          id="contact"
          tabIndex={-1}
          aria-labelledby="aide-contact"
          className="scroll-mt-20 rounded-xl border border-neutral-200 p-5 outline-none focus-visible:ring-2 focus-visible:ring-club-600/40 xl:sticky xl:top-20"
        >
          <p className="text-[13px] font-semibold text-club-600">Orion Studio</p>
          <h2 id="aide-contact" className="mt-3 text-[17px] font-semibold tracking-tight text-neutral-900">
            Besoin d&apos;un coup de main ?
          </h2>
          <div className="my-5 flex justify-around gap-2 text-center text-[13px] font-medium text-neutral-900">
            {equipeOrion.map((membre) => (
              <figure key={membre.nom}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={membre.photo} alt="" width={64} height={64} className="mx-auto mb-1.5 size-16 rounded-full object-cover object-[center_25%]" />
                <figcaption translate="no">{membre.nomComplet}</figcaption>
              </figure>
            ))}
          </div>
          <p className="text-pretty text-[14px] leading-relaxed text-neutral-600">
            Une question sur le site, un blocage ou une idée d&apos;évolution ? Écrivez-nous directement.
          </p>
          <a
            href={lienContact}
            target="_blank"
            rel="noopener"
            className="my-4 flex items-center justify-center gap-2 rounded-lg bg-club-950 px-3 py-2.5 text-[14px] font-medium text-white hover:bg-club-800"
          >
            Nous contacter
            <IconeAdmin nom="externe" className="size-4" />
          </a>
          <details className="border-t border-neutral-200 pt-3.5 text-[13px] text-neutral-600">
            <summary className="cursor-pointer font-medium text-neutral-800">Que joindre à mon message ?</summary>
            <p className="mt-2 leading-relaxed">
              La page concernée, ce que vous avez fait et le message affiché. Si vous ajoutez une capture d&apos;écran, masquez les
              coordonnées des joueurs et vos informations de connexion.
            </p>
          </details>
        </aside>
      </div>
    </>
  );
}
