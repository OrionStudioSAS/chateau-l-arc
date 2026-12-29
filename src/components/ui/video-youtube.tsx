"use client";

import { useState } from "react";

import { useI18n } from "@/lib/i18n/client";

/**
 * Vidéo YouTube chargée au clic : d'ici là, seule la vignette est affichée. Le
 * lecteur pèse plus d'1 Mo, même quand personne ne lance la vidéo.
 * À placer dans un cadre `relative` ; passer `key={identifiant}` pour repartir de la vignette.
 */
export function VideoYoutube({ identifiant, titre }: { identifiant: string; titre: string }) {
  const { tr } = useI18n();
  const [lecture, setLecture] = useState(false);
  const [vignette, setVignette] = useState<"maxresdefault" | "hqdefault">("maxresdefault");

  if (lecture) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${identifiant}?autoplay=1&playsinline=1`}
        title={titre}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        // Le bouton cliqué disparaît : le clavier reprend dans le lecteur.
        ref={(cadre) => cadre?.focus()}
        className="absolute inset-0 h-full w-full"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setLecture(true)}
      aria-label={`${tr("Lire la vidéo")} – ${titre}`}
      className="group absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sable-50"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- vignette servie par YouTube, déjà à la bonne taille */}
      <img
        src={`https://i.ytimg.com/vi_webp/${identifiant}/${vignette}.webp`}
        alt=""
        loading="lazy"
        decoding="async"
        // Les vidéos anciennes n'ont pas de vignette en haute définition.
        onError={() => setVignette("hqdefault")}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-club-950/85 text-sable-50 transition-transform group-hover:scale-105 motion-reduce:transition-none sm:size-20"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 size-7 sm:size-9">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      </span>
    </button>
  );
}
