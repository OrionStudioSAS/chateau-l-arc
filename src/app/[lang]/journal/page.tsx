import type { Metadata } from "next";
import { Suspense } from "react";

import { CartesArticles, GrandArticle } from "@/components/journal/cartes";
import { EncartJournal } from "@/components/journal/encart";
import { RechercheJournal, ResultatsJournal } from "@/components/journal/recherche";
import { OngletsThemes, themesAvecArticles } from "@/components/journal/themes";
import { Banniere } from "@/components/layout/banniere";
import { GrilleActualites } from "@/components/sections/actualites-liste";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import { LienFleche } from "@/components/ui/lien-fleche";
import { lesPlusLus } from "@/lib/analytics/plus-lus";
import { carteActualite, disponibleEn } from "@/lib/actualites";
import { getActualites, getArticles, getCategories } from "@/lib/api/content";
import { i18n } from "@/lib/i18n/serveur";
import { articleDisponibleEn, carteArticle, cheminArticle, languesArticle, versionArticle, versionCategorie } from "@/lib/journal";
import { cheminFlux } from "@/lib/flux-rss-adresse";
import { JsonLd, jsonLdJournal, metadonnees } from "@/lib/seo";

const titreSection = "font-butler text-[28px] font-medium leading-tight text-club-950 lg:text-[34px]";

export async function generateMetadata(): Promise<Metadata> {
  const [articles, { langue }] = await Promise.all([getArticles(), i18n()]);
  return metadonnees({
    titre: "Journal du golf : guides et conseils",
    description: "Débuter le golf, progresser, découvrir le parcours : les guides et conseils du golf de Château l'Arc, à Fuveau près d'Aix-en-Provence.",
    chemin: "/journal",
    // Sans article dans cette langue, la page n'a rien à proposer à Google.
    indexable: articles.some((article) => articleDisponibleEn(article, langue)),
    languesDisponibles: articles.flatMap(languesArticle),
  });
}

export default async function Page() {
  const [tous, categories, actualites, { T, tr, langue, locale }] = await Promise.all([
    getArticles(),
    getCategories(),
    getActualites(),
    i18n(),
  ]);
  const { JOURNAL_BANNIERE_IMAGE, JOURNAL_BANNIERE_TEXTE, JOURNAL_BANNIERE_TITRE } = T;
  const articles = tous.filter((article) => articleDisponibleEn(article, langue));
  const carte = (article: (typeof articles)[number]) => carteArticle(article, langue, locale);

  const une = articles.find((article) => article.alaUne) ?? articles.at(0);
  const derniers = articles.filter((article) => article !== une);
  const plusLus = await lesPlusLus(articles);
  const themes = themesAvecArticles(categories, articles, langue);
  // Un guide par thème : le plus récent, quand un guide programmé vient de paraître.
  const guides = articles.filter(
    (article) => article !== une && article === articles.find((a) => a.pilier && a.categorie.id === article.categorie.id),
  );
  const actus = actualites
    .filter((actu) => disponibleEn(actu, langue))
    .slice(0, 3)
    .map((actu) => carteActualite(actu, langue, locale));

  const contenu = une ? (
    <>
      <Container className="py-14 lg:py-20">
        <div className={plusLus.length ? "grid gap-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-16" : undefined}>
          <GrandArticle carte={carte(une)} cote={!plusLus.length} etiquette={tr("À la une")} />
          {plusLus.length ? (
            <section aria-labelledby="plus-lus">
              <h2 id="plus-lus" className="font-butler text-[24px] font-medium text-club-950">
                {tr("Les plus lus")}
              </h2>
              <ol className="mt-4 divide-y divide-club-950/10 border-t border-club-950/10">
                {plusLus.map((article) => (
                  <li key={article.id} className="py-4">
                    <p className="text-[14px] font-semibold text-or-600">{versionCategorie(article.categorie, langue).nom}</p>
                    <Link
                      href={cheminArticle(article)}
                      className="mt-1 block text-balance font-butler text-[19px] leading-snug text-club-950 underline-offset-4 hover:underline"
                    >
                      {versionArticle(article, langue).titre}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </Container>

      {derniers.length ? (
        <section aria-labelledby="derniers-articles" className="pb-16 lg:pb-24">
          <Container>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 id="derniers-articles" className={titreSection}>
                {tr("Derniers articles")}
              </h2>
              <a href={cheminFlux(langue)} className="text-[15px] text-gris-500 underline-offset-4 hover:text-club-950 hover:underline">
                {tr("Flux RSS")}
              </a>
            </div>
            <CartesArticles cartes={derniers.map(carte)} />
          </Container>
        </section>
      ) : null}

      {themes.length > 1 ? (
        <section aria-labelledby="themes" className="bg-white py-16 lg:py-20">
          <Container>
            <h2 id="themes" className={titreSection}>
              {tr("Tous nos sujets, rangés par thème")}
            </h2>
            <ul className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:gap-x-16">
              {themes.map((theme) => (
                <li key={theme.id} className="group relative border-t border-club-950/15 py-6">
                  <div className="flex items-baseline justify-between gap-6">
                    <h3 className="font-butler text-[22px] font-medium text-club-950">
                      <Link href={theme.chemin} className="underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                        {theme.nom}
                      </Link>
                    </h3>
                    <span className="shrink-0 text-[14px] text-gris-500">
                      {theme.nombre} {theme.nombre > 1 ? tr("articles") : tr("article")}
                    </span>
                  </div>
                  {theme.description ? <p className="mt-2 max-w-lg text-[16px] leading-relaxed text-encre/75">{theme.description}</p> : null}
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {guides.length ? (
        <section aria-labelledby="guides" className="py-16 lg:py-20">
          <Container>
            <h2 id="guides" className={`mb-10 ${titreSection}`}>
              {tr("Les guides pour commencer")}
            </h2>
            <CartesArticles cartes={guides.map(carte)} />
          </Container>
        </section>
      ) : null}

      {actus.length ? (
        <section aria-labelledby="actualites-club" className="border-t border-club-950/10 py-16 lg:py-20">
          <Container>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 id="actualites-club" className={titreSection}>
                {tr("Les actualités du club")}
              </h2>
              <LienFleche href="/actualites">{tr("Toutes les actualités")}</LienFleche>
            </div>
            <GrilleActualites cartes={actus} niveau="h3" />
          </Container>
        </section>
      ) : null}
    </>
  ) : (
    <Container className="py-16 lg:py-24">
      <div className="max-w-xl">
        <h2 className="font-butler text-[28px] font-medium leading-tight text-club-950">{tr("Les premiers articles arrivent bientôt")}</h2>
        <p className="mb-8 mt-3 text-[17px] leading-relaxed text-encre/75">
          {tr("Guides et conseils paraîtront ici. En attendant, découvrez les cours et les stages de l'Académie.")}
        </p>
        <ButtonLink href="/academie">{tr("Voir l'Académie")}</ButtonLink>
      </div>
    </Container>
  );

  return (
    <>
      {articles.length ? <JsonLd donnees={await jsonLdJournal(articles)} /> : null}
      <Banniere
        image={JOURNAL_BANNIERE_IMAGE}
        imageAlt="Golfeur au départ face à la montagne Sainte-Victoire"
        filAriane={[{ label: "Accueil", href: "/" }, { label: "Journal" }]}
        titre={JOURNAL_BANNIERE_TITRE}
        texte={JOURNAL_BANNIERE_TEXTE}
        cmsPaths={{
          titre: "Journal · Bannière.JOURNAL_BANNIERE_TITRE",
          texte: "Journal · Bannière.JOURNAL_BANNIERE_TEXTE",
          image: "Journal · Bannière.JOURNAL_BANNIERE_IMAGE",
        }}
        encart={articles.length ? <RechercheJournal /> : undefined}
        hauteur="min-h-[60svh]"
      />
      {themes.length ? <OngletsThemes themes={themes} actif={null} /> : null}
      {/* La recherche vit dans l'adresse (?recherche=) : la page reste prérendue, les résultats s'affichent dans le navigateur. */}
      <Suspense fallback={contenu}>
        <ResultatsJournal cartes={articles.map(carte)}>{contenu}</ResultatsJournal>
      </Suspense>
      <EncartJournal bande />
    </>
  );
}
