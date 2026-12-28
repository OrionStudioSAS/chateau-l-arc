/** Petits outils du back-office exécutés dans le navigateur. */

export type ImageReduite = { fichier: File; largeur: number; hauteur: number };

/**
 * Réduit une photo (JPEG) avant l'envoi : rapide, et sous la limite de Vercel.
 * Le fond blanc remplace la transparence, que le JPEG rendrait noire.
 */
export async function reduireImage(fichier: File, largeurMax: number, hauteurMax: number): Promise<ImageReduite> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, largeurMax / image.width, hauteurMax / image.height);
  const largeur = Math.round(image.width * echelle);
  const hauteur = Math.round(image.height * echelle);
  const toile = document.createElement("canvas");
  toile.width = largeur;
  toile.height = hauteur;
  const dessin = toile.getContext("2d");
  if (dessin) {
    dessin.fillStyle = "#fff";
    dessin.fillRect(0, 0, largeur, hauteur);
    dessin.imageSmoothingQuality = "high";
    dessin.drawImage(image, 0, 0, largeur, hauteur);
  }
  image.close();
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Image illisible");
  const nom = fichier.name.replace(/\.[^.]+$/, "") + ".jpg";
  return { fichier: new File([blob], nom, { type: "image/jpeg" }), largeur, hauteur };
}

/** « il y a 12 s », « il y a 3 min » : ancienneté de l'enregistrement automatique. */
export function depuis(date: number | null, maintenant: number): string {
  if (!date) return "";
  const s = Math.max(0, Math.round((maintenant - date) / 1000));
  if (s < 60) return `il y a ${s} s`;
  const min = Math.round(s / 60);
  return min < 60 ? `il y a ${min} min` : "il y a plus d'une heure";
}
