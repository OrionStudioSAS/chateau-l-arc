/**
 * Attributs d'un lien selon sa destination : un site externe (réservation
 * Prima Golf…) s'ouvre dans un nouvel onglet, pour que le visiteur garde le
 * site du club ouvert derrière.
 */
export function proprietesLien(href: string) {
  return /^https?:\/\//.test(href) ? ({ target: "_blank", rel: "noopener" } as const) : {};
}

/**
 * Adresse de site saisie dans le back-office : « www.site.fr » est complétée
 * en « https://www.site.fr ». Tout ce qui n'est pas une adresse web donne null.
 */
export function adresseWeb(saisie: string): string | null {
  const adresse = saisie.trim();
  if (/^https?:\/\/\S+$/i.test(adresse)) return adresse;
  return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(adresse) ? `https://${adresse}` : null;
}
