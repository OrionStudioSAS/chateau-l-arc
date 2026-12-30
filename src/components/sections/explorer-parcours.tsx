"use client";

import Image from "next/image";
import { Lien as Link } from "@/components/ui/lien";
import { useEffect, useRef, useState } from "react";

import { ChampVideo } from "@/components/cms/champ-video";
import { Editable, useModeEdition } from "@/components/cms/editable";
import { urlCarteDeScore } from "@/config/site";
import { Container } from "@/components/ui/container";
import { Surtitre } from "@/components/ui/surtitre";
import { TROUS } from "@/lib/parcours";
import { REPERES } from "@/lib/reperes";
import { useI18n } from "@/lib/i18n/client";
import { typographie } from "@/lib/i18n/typographie";

const CHEMIN_TROUS = "Le parcours · Trou par trou.EXPLORER_TROUS";

export function ExplorerParcours() {
  const { T, tr, langue } = useI18n();
  const { citer, deuxPoints } = typographie(langue);
  const { EXPLORER_SURTITRE, EXPLORER_TEXTE, EXPLORER_TITRE, EXPLORER_TROUS } = T;
  const edition = useModeEdition();
  const [numero, setNumero] = useState(1);
  const trou = TROUS.find((candidat) => candidat.numero === numero) ?? TROUS[0];
  // Carte de score, textes et vidéo : contenus du back-office, dans l'ordre des trous.
  const textes = EXPLORER_TROUS[trou.numero - 1];
  const cheminTrou = `${CHEMIN_TROUS}.${trou.numero - 1}`;
  const [guillemetOuvrant, guillemetFermant] = citer("|").split("|");
  const selecteur = useRef<HTMLDivElement>(null);

  // Éditeur visuel : le trou dont on modifie un champ s'affiche dans l'aperçu.
  useEffect(() => {
    if (!edition) return;
    const surMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "cms:focus") return;
      const chemin = String(e.data.path);
      if (!chemin.startsWith(`${CHEMIN_TROUS}.`)) return;
      const rang = Number(chemin.slice(CHEMIN_TROUS.length + 1).split(".")[0]);
      if (TROUS[rang]) setNumero(TROUS[rang].numero);
    };
    window.addEventListener("message", surMessage);
    return () => window.removeEventListener("message", surMessage);
  }, [edition]);

  // Sélecteur mobile : le trou choisi (y compris via « Trou suivant ») est
  // ramené au centre de la rangée, sans faire défiler la page.
  useEffect(() => {
    const rangee = selecteur.current;
    const puce = rangee?.querySelector<HTMLElement>(`[data-numero="${numero}"]`);
    if (!rangee || !puce) return;
    rangee.scrollTo({
      left: puce.offsetLeft - rangee.clientWidth / 2 + puce.clientWidth / 2,
      behavior: "smooth",
    });
  }, [numero]);

  const precedent = numero === 1 ? TROUS.length : numero - 1;
  const suivant = numero === TROUS.length ? 1 : numero + 1;

  return (
    <section className="bg-white py-14 lg:py-20">
      <Container>
        <div className="text-center">
          <Editable path="Le parcours · Trou par trou.EXPLORER_SURTITRE" as="div">
            <Surtitre className="text-or-600">
              {EXPLORER_SURTITRE}
            </Surtitre>
          </Editable>

          <Editable path="Le parcours · Trou par trou.EXPLORER_TITRE" as="h2" className="mt-6 font-butler text-[40px] font-medium leading-[1.1] text-club-950 sm:text-[64px]">
            {EXPLORER_TITRE}
          </Editable>

          <Editable path="Le parcours · Trou par trou.EXPLORER_TEXTE" as="p" className="mx-auto mt-5 max-w-2xl text-[18px] font-normal text-encre/70">
            {EXPLORER_TEXTE}
          </Editable>
        </div>

        {/* grid-cols-1 (minmax(0, 1fr)) : sans lui, la colonne prendrait la
            largeur de la rangée de numéros et ferait déborder la page. */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:mt-14 lg:grid-cols-2 lg:items-center lg:gap-10">
          <div className="min-w-0">
            {/* Carte : les pastilles numérotées font partie de l'image, les zones
                cliquables sont superposées d'après les coordonnées de lib/parcours. */}
            <div className="relative mx-auto w-full max-w-[640px]">
              <Image
                src="/images/map.png"
                alt={tr("Plan du parcours 18 trous")}
                width={1742}
                height={1074}
                className="h-auto w-full"
              />

              {TROUS.map((candidat) => (
                <button
                  key={candidat.numero}
                  type="button"
                  onClick={() => setNumero(candidat.numero)}
                  aria-pressed={candidat.numero === numero}
                  title={`${tr("Trou n°")}${candidat.numero}`}
                  className={`absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-club-600 ${
                    candidat.numero === numero
                      ? "ring-2 ring-club-950 ring-offset-2"
                      : "hover:ring-2 hover:ring-club-600/50"
                  }`}
                  style={{
                    left: `${candidat.position.x}%`,
                    top: `${candidat.position.y}%`,
                  }}
                >
                  <span className="sr-only">{tr("Trou n°")}{candidat.numero}</span>
                </button>
              ))}
            </div>

            {/* Mobile : sur la carte réduite, les pastilles sont trop petites pour
                le doigt. Une rangée de numéros prend le relais. */}
            <div
              ref={selecteur}
              role="group"
              aria-label={tr("Choisir un trou")}
              className="sans-barre relative -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 md:hidden"
            >
              {TROUS.map((candidat) => (
                <button
                  key={candidat.numero}
                  type="button"
                  data-numero={candidat.numero}
                  onClick={() => setNumero(candidat.numero)}
                  aria-pressed={candidat.numero === numero}
                  aria-label={`${tr("Trou n°")}${candidat.numero}`}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold transition-colors ${
                    candidat.numero === numero
                      ? "bg-club-950 text-sable-50"
                      : "bg-sable-100 text-club-950"
                  }`}
                >
                  {candidat.numero}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-lg">
            {/* key : le remontage relance l'animation à chaque changement de trou. */}
            <div key={trou.numero} className="animation-trou">
              {/* Un seul lecteur est monté : changer de trou arrête la vidéo précédente. */}
              <div className="relative aspect-video min-h-[200px] w-full bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${textes.video}?autoplay=1&mute=1&loop=1&playlist=${textes.video}&playsinline=1&rel=0`}
                  title={`${tr("Vidéo du trou n°")}${trou.numero}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>

              <div className="bg-sable-100 px-5 py-6 sm:px-8">
                <ChampVideo path={`${cheminTrou}.video`} identifiant={textes.video} />
                <div className="flex flex-wrap items-center gap-4">
                  <p className="font-butler text-[28px] font-medium text-club-950">
                    {tr("Trou n°")}{trou.numero}
                  </p>
                  <span className="rounded-full bg-club-950 px-4 py-1.5 text-[12px] font-semibold text-sable-50">
                    {tr("Par")} <Editable path={`${cheminTrou}.par`} invite="?">{textes.par}</Editable> · HCP{" "}
                    <Editable path={`${cheminTrou}.hcp`} invite="?">{textes.hcp}</Editable>
                  </span>
                </div>

                {textes.description || edition ? (
                  <Editable path={`${cheminTrou}.description`} invite="Ajouter une description" as="p" className="mt-4 text-[16px] leading-relaxed text-encre/80">
                    {textes.description}
                  </Editable>
                ) : null}

                <ul className="mt-6 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                  {/* Un repère sans départ sur ce trou (orange, trous 10 à 18) n'est pas affiché, sauf dans l'éditeur visuel. */}
                  {REPERES.filter((repere) => textes[repere.cle] || edition).map((repere) => (
                    <li
                      key={repere.cle}
                      className="flex flex-col items-center gap-2 rounded-lg bg-white px-3 py-3 sm:px-4"
                    >
                      <span
                        aria-hidden="true"
                        className={`block size-3.5 rounded-full ${
                          "bordure" in repere ? "ring-1 ring-inset ring-encre/15" : ""
                        }`}
                        style={{ backgroundColor: repere.couleur }}
                      />
                      <span className="text-[14px] font-semibold text-club-950">
                        <span className="sr-only">{tr("Départ")} {tr(repere.nom)}{deuxPoints}</span>
                        <Editable path={`${cheminTrou}.${repere.cle}`} invite="–">{textes[repere.cle]}</Editable>&nbsp;m
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Trou sans conseil : l'encadré n'existe que dans l'éditeur visuel, pour l'écrire. */}
                {textes.conseil || edition ? (
                  <figure className="mt-6 rounded-lg border border-dashed border-or-500/60 px-5 py-4">
                    <figcaption className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-or-600">
                      <span aria-hidden="true">🏌️</span> {tr("Le conseil du pro")}
                    </figcaption>
                    <blockquote className="mt-2 text-[15px] leading-relaxed text-encre/80">
                      {guillemetOuvrant}
                      <Editable path={`${cheminTrou}.conseil`} invite="Ajouter le conseil du pro">{textes.conseil}</Editable>
                      {guillemetFermant}
                    </blockquote>
                  </figure>
                ) : null}

                <div className="mt-6 flex items-center justify-between text-[15px] font-medium text-club-950">
                  <button
                    type="button"
                    onClick={() => setNumero(precedent)}
                    // Zone de toucher agrandie, sans décaler la mise en page.
                    className="-my-3 py-3 pr-4 underline-offset-4 hover:underline"
                  >
                    <span aria-hidden="true">←</span> {tr("Trou")} {precedent}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNumero(suivant)}
                    className="-my-3 py-3 pl-4 underline-offset-4 hover:underline"
                  >
                    {tr("Trou")} {suivant} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {urlCarteDeScore ? (
          <div className="mt-10 text-center lg:mt-12">
            <Link
              href={urlCarteDeScore}
              className="inline-block rounded-lg bg-club-950 px-6 py-4 text-[15px] sm:text-[16px] font-semibold text-sable-50 transition-colors hover:bg-club-800"
            >
              {tr("Télécharger la carte de score (PDF)")}
            </Link>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
