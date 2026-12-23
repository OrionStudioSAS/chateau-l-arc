import type { Langue } from "@/lib/i18n/langues";

/** Ponctuation propre à la langue : « Basse saison : 45 € » / “Low season: €45”. */
export function typographie(langue: Langue) {
  return langue === "fr"
    ? { deuxPoints: " : ", pourCent: " %", citer: (texte: string) => `«\u00a0${texte}\u00a0»` }
    : { deuxPoints: ": ", pourCent: "%", citer: (texte: string) => `“${texte}”` };
}
