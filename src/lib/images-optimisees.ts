/**
 * Largeurs générées pour chaque photo de public/images (cf.
 * scripts/optimiser-images.mjs). Partagé avec le chargeur d'images.
 */
export const LARGEURS_IMAGES = [384, 640, 1080, 1920, 2560] as const;

/**
 * Photos déposées depuis le back-office (/fichiers/…) : sans passage par la
 * compilation, le navigateur du club en prépare deux largeurs avant l'envoi,
 * « …-1600.jpg » et « …-800.jpg ». La fiche ne retient que la grande.
 */
export const LARGEUR_GRANDE = 1600;
export const LARGEUR_PETITE = 800;
export const variantePetite = (url: string) => url.replace(/-1600\.jpg$/, "-800.jpg");
