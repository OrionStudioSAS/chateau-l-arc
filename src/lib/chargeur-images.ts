"use client";

import { LARGEUR_PETITE, LARGEURS_IMAGES, variantePetite } from "@/lib/images-optimisees";

/**
 * Chargeur de next/image : sert les versions WebP générées à la compilation
 * (scripts/optimiser-images.mjs) au lieu du service d'optimisation de
 * Vercel, soumis à un quota mensuel. Pour une largeur demandée, on prend la
 * plus petite version qui la couvre.
 *
 * Photos déposées depuis le back-office (/fichiers/…-1600.jpg) : leur version
 * de 800 px sert aux petites largeurs. Les SVG et les autres images hors de
 * /images/ sont servis tels quels.
 */
export default function chargeurImages({ src, width }: { src: string; width: number }): string {
  if (src.startsWith("/fichiers/")) return width <= LARGEUR_PETITE ? variantePetite(src) : src;
  if (!src.startsWith("/images/") || src.endsWith(".svg")) return src;

  const largeur = LARGEURS_IMAGES.find((candidate) => candidate >= width) ?? LARGEURS_IMAGES.at(-1);
  const nom = src.slice("/images/".length).replace(/\.[a-z0-9]+$/i, "");
  return `/optimise/${nom}-${largeur}.webp`;
}
