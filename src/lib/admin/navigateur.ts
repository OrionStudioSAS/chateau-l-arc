/** Petits outils du back-office exécutés dans le navigateur. */

export type ImageReduite = { fichier: File; largeur: number; hauteur: number };

/**
 * Réduit une photo (JPEG) avant l'envoi : rapide, et sous la limite de Vercel.
 * Un fond blanc remplace la transparence, que le JPEG rendrait noire ; avec
 * `transparence`, une image détourée (logo) reste au contraire en PNG.
 */
export async function reduireImage(
  fichier: File,
  largeurMax: number,
  hauteurMax: number,
  { transparence = false } = {},
): Promise<ImageReduite> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, largeurMax / image.width, hauteurMax / image.height);
  const largeur = Math.max(1, Math.round(image.width * echelle));
  const hauteur = Math.max(1, Math.round(image.height * echelle));
  const toile = document.createElement("canvas");
  toile.width = largeur;
  toile.height = hauteur;
  const dessin = toile.getContext("2d");
  let png = false;
  if (dessin) {
    dessin.imageSmoothingQuality = "high";
    dessin.drawImage(image, 0, 0, largeur, hauteur);
    png = transparence && fichier.type !== "image/jpeg" && estTransparente(dessin, largeur, hauteur);
    if (!png) {
      // Le blanc passe derrière l'image déjà dessinée.
      dessin.globalCompositeOperation = "destination-over";
      dessin.fillStyle = "#fff";
      dessin.fillRect(0, 0, largeur, hauteur);
    }
  }
  image.close();
  const type = png ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, type, 0.85));
  if (!blob) throw new Error("Image illisible");
  const nom = fichier.name.replace(/\.[^.]+$/, "") + (png ? ".png" : ".jpg");
  return { fichier: new File([blob], nom, { type }), largeur, hauteur };
}

function estTransparente(dessin: CanvasRenderingContext2D, largeur: number, hauteur: number): boolean {
  const { data } = dessin.getImageData(0, 0, largeur, hauteur);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/** « il y a 12 s », « il y a 3 min » : ancienneté de l'enregistrement automatique. */
export function depuis(date: number | null, maintenant: number): string {
  if (!date) return "";
  const s = Math.max(0, Math.round((maintenant - date) / 1000));
  if (s < 60) return `il y a ${s} s`;
  const min = Math.round(s / 60);
  return min < 60 ? `il y a ${min} min` : "il y a plus d'une heure";
}
