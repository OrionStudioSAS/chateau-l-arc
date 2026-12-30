/**
 * Identifiant d'une vidéo YouTube (11 caractères) tiré de ce que le club colle
 * dans le back-office : l'identifiant seul ou n'importe quel lien YouTube.
 * Null si la saisie n'est pas une vidéo YouTube.
 */
export function identifiantYoutube(saisie: string): string | null {
  const texte = saisie.trim();
  if (/^[\w-]{11}$/.test(texte)) return texte;
  const lien = texte.match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/,
  );
  return lien?.[1] ?? null;
}
