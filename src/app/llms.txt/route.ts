import { cacheLife, cacheTag } from "next/cache";

import { site, urlReservation } from "@/config/site";
import { estPagePubliqueVisible } from "@/config/visibilite";
import { getActualites, getArticles, getCompetitions, getGrilleTarifs, tags } from "@/lib/api/content";
import { disponibleEn, extraitActualite, versionActualite } from "@/lib/actualites";
import type { Actualite, Article } from "@/lib/api/types";
import { cheminLocal } from "@/lib/i18n/chemins";
import { articleDisponibleEn, cheminArticle, versionArticle } from "@/lib/journal";
import { infoLangue } from "@/lib/i18n/langues";
import { formulesJuniors, formulesPrestige, noteJuniors, notePrestige } from "@/lib/academie";
import { themesFaq } from "@/lib/faq";
import { constantes } from "@/lib/i18n/dictionnaires";
import { valeursDe } from "@/lib/i18n/serveur";
import { euros, saisonsDe } from "@/lib/tarifs";
import { avecValeurs } from "@/lib/valeurs";

/**
 * llms.txt (https://llmstxt.org) : présentation du club et de ses pages pour
 * les assistants IA (ChatGPT, Perplexity, Gemini…), en Markdown. Tarifs et
 * compétitions viennent des mêmes contenus que le site, donc restent à jour
 * après chaque publication depuis le back-office.
 */
const absolu = (chemin: string) => new URL(chemin, site.url).toString();

const formatDate = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Paris",
});

const pages: { chemin: string; titre: string; description: string }[] = [
  { chemin: "/le-parcours", titre: "Le parcours", description: "18 trous par 70, trou par trou, repères de départ, practice et zone d'entraînement." },
  { chemin: "/tarifs", titre: "Tarifs", description: "Green fees, carnets, locations et abonnements annuels." },
  { chemin: "/academie", titre: "Académie", description: "École de golf juniors dès 4 ans, formules Prestige adultes, stages et initiations." },
  { chemin: "/competitions", titre: "Compétitions", description: "Calendrier de la saison et inscriptions en ligne." },
  { chemin: "/competitions/resultats", titre: "Résultats", description: "Résultats des compétitions passées." },
  { chemin: "/histoire", titre: "Histoire du domaine", description: "Le château depuis 1620 et la création du golf en 1985." },
  { chemin: "/faq", titre: "Questions fréquentes", description: "Réservation, niveau requis, tenue, tarifs, accès." },
  { chemin: "/contact", titre: "Contact et accès", description: "Coordonnées et itinéraire." },
];

/** Version anglaise du site (Orion Translate), annoncée quand elle est en ligne. */
const pagesAnglaises: { chemin: string; titre: string; description: string }[] = [
  { chemin: "/le-parcours", titre: "The course", description: "18 holes, par 70, hole by hole, tees, driving range and practice area." },
  { chemin: "/tarifs", titre: "Rates", description: "Green fees, green fee books, hire and annual memberships." },
  { chemin: "/academie", titre: "Academy", description: "Junior golf school from age 4, adult programmes, courses and taster sessions." },
  { chemin: "/competitions", titre: "Competitions", description: "Season calendar and online entry." },
  { chemin: "/histoire", titre: "History", description: "The château since 1620 and the golf course since 1985." },
  { chemin: "/faq", titre: "FAQ", description: "Bookings, required level, dress code, rates, access." },
  { chemin: "/contact", titre: "Contact", description: "Membership, lessons, events and directions." },
];

/** Articles et actualités lisibles dans une langue, résumés en une ligne chacun. */
const lignesArticles = (articles: Article[], langue: string) =>
  articles
    .filter((article) => articleDisponibleEn(article, langue))
    .slice(0, 50)
    .map((article) => {
      const { titre, chapo } = versionArticle(article, langue);
      return `- [${titre}](${absolu(cheminLocal(cheminArticle(article), langue))}) : ${chapo.replace(/\s+/g, " ")}`;
    });

const lignesActualites = (actualites: Actualite[], langue: string) =>
  actualites
    .filter((actu) => disponibleEn(actu, langue))
    .slice(0, 10)
    .map((actu) => {
      const { titre, texte } = versionActualite(actu, langue);
      return `- [${titre}](${absolu(cheminLocal(`/actualites/${actu.slug}`, langue))}) : ${extraitActualite(texte) || titre}`;
    });

const rubrique = (titre: string, lignes: string[]) => (lignes.length ? [titre, "", ...lignes, ""] : []);

const sectionAnglaise = (articles: Article[], actualites: Actualite[]) =>
  infoLangue("en").code === "en" && infoLangue("en").publiee
    ? [
        "## In English",
        "",
        "> 18-hole par 70 golf course (5,817 m) designed by Robert Trent Jones II in 1985, at Domaine Château l'Arc in Fuveau, between Aix-en-Provence and Marseille, facing the Sainte-Victoire mountain. Open to everyone, members and visitors, all year round.",
        "",
        `- [Home](${absolu(cheminLocal("/", "en"))}): about the club.`,
        ...pagesAnglaises
          .filter((page) => estPagePubliqueVisible(page.chemin))
          .map((page) => `- [${page.titre}](${absolu(cheminLocal(page.chemin, "en"))}): ${page.description}`),
        "",
        ...rubrique("### Journal", lignesArticles(articles, "en")),
        ...rubrique("### News", lignesActualites(actualites, "en")),
      ]
    : [];

async function contenu() {
  "use cache";
  cacheTag(tags.tarifs, tags.competitions, tags.articles, tags.categories, tags.actualites);
  cacheLife("hours");

  const [grille, competitions, valeurs, articles, actualites] = await Promise.all([
    getGrilleTarifs(),
    getCompetitions(),
    valeursDe("fr"),
    estPagePubliqueVisible("/journal") ? getArticles() : [],
    estPagePubliqueVisible("/actualites") ? getActualites() : [],
  ]);
  // Questions fréquentes du site (back-office › Pages › FAQ), prix à jour.
  const themes = themesFaq(avecValeurs(constantes("fr"), valeurs));
  const saisons = saisonsDe(grille);
  const aVenir = competitions.filter((competition) => competition.etat.cle !== "terminee");

  // Espaces doublés des intitulés saisis au back-office (« Actif  −40 ans »).
  const net = (texte: string) => texte.replace(/\s+/g, " ").trim();
  const ligne = (libelle: string, detail: string | null, prix: string) =>
    `- ${net(libelle)}${detail ? ` (${net(detail).replace(/\.$/, "")})` : ""} : ${prix}`;

  return [
    `# ${site.nomMarque}`,
    "",
    `> Golf 18 trous par 70 (5 817 m) dessiné par Robert Trent Jones II en 1985, au Domaine Château l'Arc à Fuveau (13710), entre Aix-en-Provence et Marseille, face à la montagne Sainte-Victoire. Ouvert à tous, toute l'année : membres comme visiteurs.`,
    "",
    "## Informations pratiques",
    "",
    `- Adresse : ${site.contact.adresse}, ${site.contact.codePostalVille}, France`,
    `- Téléphone de l'accueil : ${site.contact.telephone}`,
    `- E-mail : ${site.contact.email}`,
    `- Réservation des départs en ligne : ${urlReservation}`,
    "- Accès : 15 minutes d'Aix-en-Provence, 25 minutes de l'aéroport Marseille Provence et de la gare TGV d'Aix-en-Provence, 5 minutes de l'autoroute A8.",
    "- Sur place : practice, putting-green, club-house, restaurant, proshop, école de golf, salons de réception.",
    "",
    "## Pages",
    "",
    `- [Accueil](${absolu("/")}) : présentation du club.`,
    ...pages
      .filter((page) => estPagePubliqueVisible(page.chemin))
      .map((page) => `- [${page.titre}](${absolu(page.chemin)}) : ${page.description}`),
    "",
    "## Tarifs",
    "",
    `${saisons.haute.libelle} : ${saisons.haute.detail.toLowerCase()} ${saisons.basse.libelle} : ${saisons.basse.detail.toLowerCase()}`,
    "",
    "### Green fees (par joueur)",
    "",
    ...grille.greenFees.map((fee) => ligne(fee.libelle, fee.detail, euros(fee.prix))),
    "",
    "### Carnets",
    "",
    ...grille.carnets.map((carnet) => ligne(carnet.libelle, carnet.detail, euros(carnet.prix))),
    "",
    "### Locations et practice (visiteurs / membres)",
    "",
    ...grille.locations.map((location) =>
      ligne(
        location.libelle,
        location.detail,
        location.membres === null ? euros(location.prix) : `${euros(location.prix)} / ${euros(location.membres)}`,
      ),
    ),
    "",
    "### Abonnements annuels",
    "",
    ...grille.abonnements.map((abonnement) => ligne(abonnement.libelle, abonnement.detail, `${euros(abonnement.prix)} par an`)),
    `- Remise de ${Math.round(grille.remiseComptant.taux * 100)} % en paiement comptant jusqu'au ${grille.remiseComptant.jusquau}.`,
    "",
    ...(estPagePubliqueVisible("/academie")
      ? [
          "## Académie (cours de golf)",
          "",
          "École de golf juniors (à l'année, mercredi et samedi, 8 élèves maximum, prêt de club inclus, 30 séances par an) :",
          ...formulesJuniors(grille).map((f) => `- ${f.titre} : ${euros(f.prix)} par an (${f.rythme}). ${f.description}`),
          `- ${noteJuniors(grille, euros)}`,
          "",
          `Cours adultes Prestige (cours collectifs de 6 personnes maximum, 1 heure par jour, lundi, mardi, jeudi et vendredi${grille.academie.remiseMembres > 0 ? `, −${Math.round(grille.academie.remiseMembres * 100)} % pour les membres` : ""}) :`,
          ...formulesPrestige(grille).map(
            (f) => `- ${f.titre} : ${euros(f.prix)} par mois. ${f.description}${f.points ? ` ${f.points.join(", ")}.` : ""}`,
          ),
          `- ${notePrestige}`,
          "",
        ]
      : []),
    ...(estPagePubliqueVisible("/faq")
      ? [
          "## Questions fréquentes",
          "",
          ...themes.flatMap((theme) => [
            `### ${net(theme.titre)}`,
            "",
            ...theme.questions.flatMap((item) => [`**${net(item.question)}**`, net(item.reponse), ""]),
          ]),
        ]
      : []),
    ...(aVenir.length > 0 && estPagePubliqueVisible("/competitions")
      ? [
          "## Prochaines compétitions",
          "",
          ...aVenir.map(
            (competition) =>
              `- [${competition.nom}](${absolu(`/competitions/${competition.slug}`)}) : ${formatDate.format(new Date(`${competition.dateDebut.slice(0, 10)}T12:00:00`))}, ${competition.formule}, ${competition.etat.libelle.toLowerCase()}${competition.ouverteVisiteurs ? ", ouverte aux visiteurs" : ""}.`,
          ),
          "",
        ]
      : []),
    ...rubrique("## Journal : guides et conseils", lignesArticles(articles, "fr")),
    ...rubrique("## Actualités du club", lignesActualites(actualites, "fr")),
    ...sectionAnglaise(articles, actualites),
    "## Optional",
    "",
    `- [Plan du site](${absolu("/sitemap.xml")})`,
    ...(articles.length || actualites.length ? [`- [Flux RSS](${absolu("/rss.xml")})`] : []),
    "",
  ].join("\n");
}

export async function GET() {
  return new Response(await contenu(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
