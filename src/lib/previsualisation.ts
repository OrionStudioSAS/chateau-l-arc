import "server-only";

/**
 * Vrai sur une version de test Vercel (toute branche autre que celle du site).
 * Elle ne partage rien avec le site en ligne : ni les contenus, lus et écrits
 * sur sa propre branche, ni la base des demandes et des visites.
 */
export const enPrevisualisation = process.env.VERCEL_ENV === "preview";
