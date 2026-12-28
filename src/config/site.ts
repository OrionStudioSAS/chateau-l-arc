import type { Route } from "next";

/** Domaine de production (avec www) : canonicals, sitemap, données structurées. */
export const DOMAINE_CANONIQUE = "https://www.chateaularcgolfclub.com";

/**
 * URL publique du site : toujours le domaine officiel une fois en ligne.
 *
 * Les variables de Vercel ne sont volontairement pas lues : elles donnent
 * l'adresse « *.vercel.app » (interdite d'indexation, cf. next.config.ts) ou le
 * domaine sans www, et Google suivrait ces canonicals vers la mauvaise adresse.
 * NEXT_PUBLIC_SITE_URL ne sert qu'à travailler en local.
 */
function resoudreUrlSite(): string {
  const locale = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return locale && /^http:\/\/localhost(:\d+)?\/?$/.test(locale) ? new URL(locale).origin : DOMAINE_CANONIQUE;
}

/**
 * Informations institutionnelles du club.
 * TODO : faire valider chaque valeur par le client (adresse, téléphone, horaires, réseaux).
 */
export const site = {
  name: "Golf Château l'Arc",
  /** Nom de marque utilisé par Google (titres, données structurées) : celui du domaine. */
  nomMarque: "Château l'Arc Golf Club",
  shortName: "Château l'Arc",
  baseline: "Golf 18 trous au cœur de la Provence",
  /** Ligne affichée au-dessus du titre, en bas de la bannière d'accueil. */
  heroAccroche:
    "Parcours 18 trous dessiné par Robert Trent Jones II · Aux portes d'Aix-en-Provence",
  description:
    "Parcours 18 trous, académie, restaurant et événements privés au Golf Château l'Arc, à Fuveau, entre Aix-en-Provence et la Sainte-Victoire.",
  url: resoudreUrlSite(),
  contact: {
    adresse: "Domaine Château l'Arc",
    codePostalVille: "13710 Fuveau",
    telephone: "04 42 29 83 41",
    /** Format international pour les liens `tel:` (sans le 0 après +33). */
    telephoneLien: "tel:+33442298341",
    /** Club-house de Château l'Arc Golf Club (OpenStreetMap). */
    coordonnees: { latitude: 43.4627, longitude: 5.5971 },
    // TODO : orthographe du domaine à confirmer.
    email: "golf@chateaularcgolfclub.com",
  },
} as const;

/** Itinéraire vers le golf dans Google Maps (pied de page, page Histoire). */
export const urlItineraire = `https://www.google.com/maps/dir/?${new URLSearchParams({
  api: "1",
  destination: "Château l'Arc Golf Club, 13710 Fuveau",
})}`;

/** Réservation des départs en ligne (Prima Golf), ouverte dans un nouvel onglet. */
export const urlReservation = "https://prima.golf/sainte-victoire/home";

/** Sainte-Victoire International School, installée sur le domaine. */
export const urlSvis = "https://www.svis.fr/";

/** Restaurant « La Table du Golf » sur Tripadvisor (avis et réservation). */
export const urlRestaurant =
  "https://www.tripadvisor.fr/Restaurant_Review-g675388-d21110116-Reviews-La_Table_Du_Golf-Fuveau_Bouches_du_Rhone_Provence_Alpes_Cote_d_Azur.html";

export type NavItem = {
  label: string;
  href: string;
  /** En-tête : lien masqué sous 1440 px, pour libérer la place (il reste dans le menu mobile). */
  grandEcran?: boolean;
};

/** Liens de gauche dans l'en-tête, dans l'ordre de la maquette. */
export const headerNav: NavItem[] = [
  { label: "Parcours", href: "/le-parcours" },
  { label: "Tarifs", href: "/tarifs" },
  { label: "Compétitions", href: "/competitions" },
  { label: "Histoire", href: "/histoire", grandEcran: true },
  { label: "Vie académie", href: "/academie" },
  { label: "Contact", href: "/contact" },
];

/**
 * Page Contact ouverte sur le bon formulaire (cf. FormulaireContact) : ces
 * liens remplacent les pages qui n'existent pas (groupes, recrutement, proshop).
 */
export const liensContact = {
  evenement: "/contact?demande=evenement#formulaire",
  question: "/contact?demande=autre#formulaire",
} as const;

/** Carte de score à télécharger. TODO : PDF à fournir ; sans adresse, les boutons sont masqués. */
export const urlCarteDeScore: string | null = null;

/**
 * Bloc de droite dans l'en-tête : état du parcours, téléphone, deux boutons.
 * `info` reste la page complète de l'état des installations (menu mobile).
 */
export const headerActions = {
  // Le formulaire de la page Contact s'ouvre sur la demande d'adhésion.
  membre: { label: "Devenir membre", href: "/contact" as Route },
  reservation: { label: "Réserver un départ", href: urlReservation as Route },
};

/** Réseaux sociaux du club. TODO : URL LinkedIn, TikTok et YouTube à fournir ; sans URL, le réseau n'est pas affiché. */
export const reseaux: { label: string; url: string }[] = [
  { label: "Linkedin", url: "" },
  { label: "Instagram", url: "https://www.instagram.com/chateaularcgolfclub/" },
  { label: "Facebook", url: "https://www.facebook.com/Chateaularcgolfclubprovence/" },
  { label: "TikTok", url: "" },
  { label: "Youtube", url: "" },
];

export const liensInstitutionnels: NavItem[] = [
  { label: "À propos", href: "/histoire" },
  { label: "Histoire", href: "/histoire" },
  { label: "Groupe & Privatisation", href: liensContact.evenement },
  { label: "Recrutement", href: liensContact.question },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

/** Journal et actualités : proposés dès qu'ils ont un premier contenu paru (cf. `getRubriquesEditoriales`). */
export const lienJournal: NavItem = { label: "Journal", href: "/journal" };
export const lienActualites: NavItem = { label: "Actualités", href: "/actualites" };

export const liensLegaux: NavItem[] = [
  { label: "Mentions légales", href: "/mentions-legales" },
  { label: "Politique de confidentialité", href: "/politique-de-confidentialite" },
];

/**
 * Accueils affichés en pied de page : un seul numéro, celui du golf.
 * Horaires repris de la fiche Google du club (décembre 2026). Sans `horaires`,
 * la ligne n'est pas affichée.
 */
const TELEPHONE_INTERNATIONAL = "+33 4 42 29 83 41";

export const servicesContact: { nom: string; horaires?: string; telephone: string }[] = [
  { nom: "Accueil golf", horaires: "Lundi - Dimanche | 8h-18h", telephone: TELEPHONE_INTERNATIONAL },
  { nom: "Bar / Restaurant", horaires: "Lundi - Dimanche | 8h-18h", telephone: TELEPHONE_INTERNATIONAL },
  { nom: "Pro-shop", horaires: "Lundi - Dimanche | 8h-18h", telephone: TELEPHONE_INTERNATIONAL },
];

/** Pages publiques existantes (statistiques et ciblage de la pop-up dans le back-office). */
export const routesPubliques: NavItem[] = [
  ...headerNav,
  { label: "Résultats des compétitions", href: "/competitions/resultats" },
  lienJournal,
  lienActualites,
  { label: "FAQ", href: "/faq" },
];

/**
 * Pages dont la première section est sombre : l'en-tête y est transparent
 * tant que la page n'a pas défilé. Partout ailleurs il reste blanc. Les
 * thèmes du Journal s'y ajoutent (cf. EnTeteSite).
 */
export const routesHeroSombre: string[] = [
  "/",
  "/le-parcours",
  "/histoire",
  "/competitions",
  "/journal",
  "/actualites",
  "/tarifs",
  "/academie",
  "/faq",
  "/contact",
];
