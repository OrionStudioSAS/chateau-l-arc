import type { Metadata } from "next";

import { reseaux, site, urlItineraire } from "@/config/site";
import { formulesJuniors, formulesPrestige } from "@/lib/academie";
import type { Actualite, Article, CompetitionAvecEtat } from "@/lib/api/types";
import { anneeAbonnements, type GrilleTarifs, type LigneTarif } from "@/lib/tarifs";
import { infoLangue, LANGUE_PRINCIPALE, languesPubliees, type Langue } from "@/lib/i18n/langues";
import { cheminLocal } from "@/lib/i18n/chemins";
import { i18n } from "@/lib/i18n/serveur";
import { getRubriquesEditoriales } from "@/lib/api/content";
import { cheminFlux } from "@/lib/flux-rss-adresse";
import { articleDisponibleEn, cheminArticle, nombreMots, versionArticle, versionCategorie } from "@/lib/journal";
import { titreAvecMarque } from "@/lib/titre-google";
import { texteBrut } from "@/components/ui/texte-riche";

/**
 * SEO : métadonnées par page et données structurées (JSON-LD, schema.org).
 *
 * Chaque page déclare son titre, sa description et son chemin : la balise
 * canonique, Open Graph et Twitter en découlent, sans jamais hériter de ceux
 * d'une autre page.
 */

/** Image de partage par défaut (1200 × 630, cf. scripts/generer-og.mjs). */
export const IMAGE_PARTAGE = "/og/accueil.jpg";

export async function metadonnees({
  titre,
  titreAbsolu,
  description,
  chemin,
  image = IMAGE_PARTAGE,
  indexable = true,
  languesDisponibles,
  article,
}: {
  /** Titre court : « | Château l'Arc Golf Club » est ajouté s'il reste de la place (cf. titreAvecMarque). */
  titre?: string;
  /** Titre complet, sans gabarit (accueil). */
  titreAbsolu?: string;
  description: string;
  /** Chemin de la page, ex. « /tarifs ». */
  chemin: string;
  image?: string;
  /** Faux : page encore en construction ou sans contenu propre (noindex, follow). */
  indexable?: boolean;
  /** Langues où la page a un contenu ; par défaut, toutes celles du site. */
  languesDisponibles?: Langue[];
  /** Actualité : dates de parution et de modification (ISO). */
  article?: { publieLe: string; modifieLe: string };
}): Promise<Metadata> {
  // Titre, description et adresses dans la langue de la page ; les versions
  // des autres langues publiées sont déclarées en hreflang.
  const [{ langue, tr }, rubriques] = await Promise.all([i18n(), getRubriquesEditoriales()]);
  const titreLocal = titre ? tr(titre) : undefined;
  const titreAbsoluLocal = titreAbsolu ? tr(titreAbsolu) : undefined;
  const descriptionLocale = tr(description);
  const adresse = cheminLocal(chemin, langue);
  const versions = languesPubliees.filter((l) => !languesDisponibles || languesDisponibles.includes(l.code));
  const titrePartage = titreAbsoluLocal ?? titreAvecMarque(titreLocal ?? "");
  // Flux RSS de la langue, dès qu'il a un article ou une actualité : les lecteurs de flux le trouvent depuis toute page.
  const avecFlux = rubriques.journal.includes(langue) || rubriques.actualites.includes(langue);
  return {
    title: { absolute: titrePartage },
    description: descriptionLocale,
    alternates: {
      canonical: adresse,
      ...(indexable
        ? {
            languages: {
              ...Object.fromEntries(versions.map((l) => [l.code, cheminLocal(chemin, l.code)])),
              "x-default": cheminLocal(chemin, LANGUE_PRINCIPALE),
            },
          }
        : {}),
      ...(avecFlux
        ? { types: { "application/rss+xml": [{ url: cheminFlux(langue), title: `${site.nomMarque} · ${tr("Journal")}` }] } }
        : {}),
    },
    openGraph: {
      ...(article
        ? { type: "article" as const, publishedTime: article.publieLe, modifiedTime: article.modifieLe }
        : { type: "website" as const }),
      locale: infoLangue(langue).locale,
      alternateLocale: versions.filter((l) => l.code !== langue).map((l) => l.locale),
      siteName: site.nomMarque,
      url: adresse,
      title: titrePartage,
      description: descriptionLocale,
      // Dimensions connues seulement pour les images de partage générées (/og/).
      images: [image.startsWith("/og/") ? { url: image, width: 1200, height: 630, alt: titrePartage } : { url: image, alt: titrePartage }],
    },
    twitter: { card: "summary_large_image", title: titrePartage, description: descriptionLocale, images: [image] },
    // Page non indexable, ou langue pas encore publiée (traduction en cours).
    ...(indexable && infoLangue(langue).publiee ? {} : { robots: { index: false, follow: true } }),
  };
}

/** Adresse du domaine, partagée par toutes les données structurées. */
const adresse = {
  "@type": "PostalAddress",
  streetAddress: site.contact.adresse,
  postalCode: "13710",
  addressLocality: "Fuveau",
  addressRegion: "Provence-Alpes-Côte d'Azur",
  addressCountry: "FR",
};

const lieu = () => ({
  "@type": "Place",
  name: site.nomMarque,
  address: adresse,
  geo: { "@type": "GeoCoordinates", ...site.contact.coordonnees },
});

const absolu = (chemin: string) => new URL(chemin, site.url).toString();

/** Le golf : terrain, club et lieu d'activité (page d'accueil). */
export async function jsonLdGolf() {
  const { tr, langue } = await i18n();
  return {
    "@context": "https://schema.org",
    "@type": ["GolfCourse", "SportsActivityLocation"],
    "@id": `${site.url}/#golf`,
    name: site.nomMarque,
    alternateName: [site.name, "Golf de Château l'Arc", "Golf Château l'Arc Fuveau"],
    description: tr(
      "Golf 18 trous par 70 (5 817 m) dessiné par Robert Trent Jones II en 1985, entre pins et garrigue, face à la montagne Sainte-Victoire, à 15 minutes d'Aix-en-Provence.",
    ),
    url: absolu(cheminLocal("/", langue)),
    logo: absolu("/icons/icone-512.png"),
    image: [absolu("/og/accueil.jpg"), absolu("/og/parcours.jpg")],
    telephone: "+33442298341",
    email: site.contact.email,
    address: adresse,
    geo: { "@type": "GeoCoordinates", ...site.contact.coordonnees },
    hasMap: urlItineraire,
    areaServed: ["Aix-en-Provence", "Marseille", "Fuveau", "Bouches-du-Rhône"],
    priceRange: "€€",
    currenciesAccepted: "EUR",
    paymentAccepted: "Cash, Credit Card",
    foundingDate: "1985",
    knowsLanguage: ["fr", "en"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: "+33442298341",
      email: site.contact.email,
      availableLanguage: ["French", "English"],
      areaServed: "FR",
    },
    amenityFeature: ["Practice", "Putting-green", "Club-house", "Restaurant", "Proshop", "École de golf"].map(
      (nom) => ({ "@type": "LocationFeatureSpecification", name: tr(nom), value: true }),
    ),
    sameAs: reseaux.map((r) => r.url).filter(Boolean),
  };
}

export async function jsonLdSiteWeb() {
  const { langue } = await i18n();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#site`,
    name: site.nomMarque,
    alternateName: site.name,
    inLanguage: languesPubliees.map((l) => l.locale.replace("_", "-")),
    url: absolu(cheminLocal("/", langue)),
    publisher: { "@id": `${site.url}/#golf` },
  };
}

/** Fil d'Ariane (BreadcrumbList), d'après celui affiché dans la bannière. */
export function jsonLdFilAriane(etapes: { label: string; href?: string }[], cheminCourant?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: etapes.map((etape, index) => {
      // La dernière étape (page courante) n'a pas de lien : son URL vient du chemin.
      const cible = etape.href ?? (index === etapes.length - 1 ? cheminCourant : undefined);
      return {
        "@type": "ListItem",
        position: index + 1,
        name: etape.label,
        ...(cible ? { item: absolu(cible) } : {}),
      };
    }),
  };
}

/** Inscriptions pas encore ouvertes : « bientôt », et non « complet ». */
const disponibilites = { "a-venir": "PreOrder", ouverte: "InStock", terminee: "SoldOut" } as const;

/** Compétition (SportsEvent) : date, lieu, inscription, organisateur. */
export async function jsonLdCompetition(competition: CompetitionAvecEtat, description?: string) {
  const { tr, lien } = await i18n();
  const prix = competition.droitJeuMembres?.match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(",", ".");
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: tr(competition.nom),
    sport: "Golf",
    startDate: competition.dateDebut,
    endDate: competition.dateFin ?? competition.dateDebut,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: lieu(),
    organizer: { "@type": "SportsOrganization", name: site.nomMarque, url: site.url },
    // Ceux qui jouent (champ conseillé par Google) : les participants, faute de noms publiés.
    performer: {
      "@type": "PerformingGroup",
      name: competition.ouverteVisiteurs
        ? tr("Membres et visiteurs du Château l'Arc Golf Club")
        : tr("Membres du Château l'Arc Golf Club"),
    },
    url: absolu(lien(`/competitions/${competition.slug}`)),
    ...(description ? { description } : {}),
    ...(competition.afficheUrl ? { image: [absolu(competition.afficheUrl)] } : { image: [absolu("/og/competitions.jpg")] }),
    ...(prix
      ? {
          offers: {
            "@type": "Offer",
            price: prix,
            priceCurrency: "EUR",
            url: absolu(lien(`/competitions/${competition.slug}`)),
            availability: `https://schema.org/${disponibilites[competition.etat.cle]}`,
            ...(competition.inscriptionOuverture ? { validFrom: competition.inscriptionOuverture } : {}),
          },
        }
      : {}),
  };
}

/** Actualité (NewsArticle), signée et publiée par le club. */
export async function jsonLdActualite(actu: Actualite, version: { titre: string; langue: Langue }) {
  const { lien } = await i18n();
  const club = { "@type": "Organization", "@id": `${site.url}/#golf`, name: site.nomMarque, url: site.url };
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: version.titre,
    inLanguage: version.langue,
    datePublished: actu.publieLe,
    dateModified: actu.modifieLe,
    mainEntityOfPage: absolu(lien(`/actualites/${actu.slug}`)),
    image: [absolu(actu.image?.url ?? IMAGE_PARTAGE)],
    author: club,
    publisher: { ...club, logo: { "@type": "ImageObject", url: absolu("/icons/icone-512.png") } },
  };
}

/** Le Journal (Blog) et ses articles, auquel chaque article se rattache. */
export async function jsonLdJournal(articles: Article[]) {
  const { lien, langue, tr } = await i18n();
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${absolu(lien("/journal"))}#journal`,
    name: `${tr("Journal")} · ${site.nomMarque}`,
    url: absolu(lien("/journal")),
    inLanguage: langue,
    publisher: { "@id": `${site.url}/#golf` },
    blogPost: articles
      .filter((article) => articleDisponibleEn(article, langue))
      .slice(0, 20)
      .map((article) => ({
        "@type": "BlogPosting",
        headline: versionArticle(article, langue).titre,
        url: absolu(lien(cheminArticle(article))),
        datePublished: article.publieLe,
        dateModified: article.modifieLe,
      })),
  };
}

/** Article du Journal : l'article lui-même et, s'il en a, ses questions fréquentes. */
export async function jsonLdArticle(article: Article, version: ReturnType<typeof versionArticle>) {
  const { lien } = await i18n();
  const club = { "@type": "Organization", "@id": `${site.url}/#golf`, name: site.nomMarque, url: site.url };
  const url = absolu(lien(cheminArticle(article)));
  const questions = version.blocs.flatMap((bloc) =>
    bloc.type === "faq" ? bloc.questions.filter((q) => q.question && q.reponse) : [],
  );
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: version.titre,
      description: version.chapo,
      inLanguage: version.langue,
      datePublished: article.publieLe,
      dateModified: article.modifieLe,
      mainEntityOfPage: url,
      image: [absolu(article.image?.url ?? IMAGE_PARTAGE)],
      articleSection: versionCategorie(article.categorie, version.langue).nom,
      isPartOf: { "@type": "Blog", "@id": `${absolu(lien("/journal"))}#journal`, name: `Journal · ${site.nomMarque}` },
      wordCount: nombreMots(version.chapo, version.blocs),
      ...(article.motsCles.length ? { keywords: article.motsCles } : {}),
      author: version.auteur
        ? { "@type": "Person", name: version.auteur.nom, ...(version.auteur.fonction ? { jobTitle: version.auteur.fonction } : {}) }
        : club,
      publisher: { ...club, logo: { "@type": "ImageObject", url: absolu("/icons/icone-512.png") } },
    },
    ...(questions.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: questions.map((q) => ({
              "@type": "Question",
              name: q.question,
              acceptedAnswer: { "@type": "Answer", text: texteBrut(q.reponse) },
            })),
          },
        ]
      : []),
  ];
}

/** Le golf, réduit à son identifiant : les pages Tarifs et Académie y rattachent leurs offres. */
const golf = () => ({
  "@context": "https://schema.org",
  "@type": ["GolfCourse", "SportsActivityLocation"],
  "@id": `${site.url}/#golf`,
  name: site.nomMarque,
  url: site.url,
});

/** Espaces doublés des intitulés saisis au back-office (« Actif  −40 ans »). */
const net = (texte: string) => texte.replace(/\s+/g, " ").trim();

/**
 * Grille tarifaire (OfferCatalog) : green fees, carnets, locations et
 * abonnements, tirés de la même grille que la page, donc toujours à jour.
 */
export async function jsonLdTarifs(grille: GrilleTarifs) {
  const { tr, lien } = await i18n();
  const url = absolu(lien("/tarifs"));
  const offre = (ligne: LigneTarif, nom = tr(net(ligne.libelle)), extra: object = {}) => ({
    "@type": "Offer",
    name: nom,
    ...(ligne.detail ? { description: tr(net(ligne.detail)) } : {}),
    price: ligne.prix,
    priceCurrency: "EUR",
    url,
    ...extra,
  });
  const catalogue = (nom: string, offres: object[]) => ({ "@type": "OfferCatalog", name: tr(nom), itemListElement: offres });
  const parAn = (prix: number) => ({
    priceSpecification: { "@type": "UnitPriceSpecification", price: prix, priceCurrency: "EUR", unitCode: "ANN" },
  });

  return {
    ...golf(),
    hasOfferCatalog: catalogue("Tarifs", [
      catalogue("Green fees", grille.greenFees.map((fee) => offre(fee))),
      catalogue("Carnets", grille.carnets.map((carnet) => offre(carnet))),
      catalogue(
        "Locations et practice",
        grille.locations.flatMap((location) => [
          offre(location),
          ...(location.membres !== null
            ? [offre({ ...location, prix: location.membres }, `${tr(net(location.libelle))} (${tr("membres")})`)]
            : []),
        ]),
      ),
      catalogue(
        `${tr("Abonnements")} ${anneeAbonnements(grille)}`,
        grille.abonnements.map((abonnement) => offre(abonnement, undefined, parAn(abonnement.prix))),
      ),
    ]),
  };
}

/** Cours de l'académie (Course) : école de golf juniors à l'année, formules Prestige au mois. */
export async function jsonLdAcademie(grille: GrilleTarifs) {
  const { tr, lien } = await i18n();
  const url = absolu(lien("/academie"));
  const cours = (nom: string, description: string, prix: number, unite: "ANN" | "MON") => ({
    "@type": "Offer",
    price: prix,
    priceCurrency: "EUR",
    priceSpecification: { "@type": "UnitPriceSpecification", price: prix, priceCurrency: "EUR", unitCode: unite },
    url,
    itemOffered: {
      "@type": "Course",
      name: nom,
      description,
      inLanguage: "fr",
      provider: { "@id": `${site.url}/#golf` },
    },
  });

  return {
    ...golf(),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: tr("L'Académie"),
      itemListElement: [
        ...formulesJuniors(grille).map((f) =>
          cours(`${tr("École de golf juniors")} ${tr(f.titre)}`, `${tr(f.description)} ${tr(f.rythme)}.`, f.prix, "ANN"),
        ),
        ...formulesPrestige(grille).map((f) => cours(tr(f.titre), tr(f.description), f.prix, "MON")),
      ],
    },
  };
}

/** Balise <script type="application/ld+json">, échappée contre l'injection HTML. */
export function JsonLd({ donnees }: { donnees: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }}
    />
  );
}
