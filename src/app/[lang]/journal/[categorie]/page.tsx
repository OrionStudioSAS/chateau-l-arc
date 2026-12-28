import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CartesArticles, GrandArticle } from "@/components/journal/cartes";
import { EncartJournal } from "@/components/journal/encart";
import { RechercheJournal } from "@/components/journal/recherche";
import { OngletsThemes, themesAvecArticles } from "@/components/journal/themes";
import { Banniere } from "@/components/layout/banniere";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import { getArticles, getCategories } from "@/lib/api/content";
import { i18n } from "@/lib/i18n/serveur";
import { articleDisponibleEn, carteArticle, cheminCategorie, languesArticle, versionCategorie } from "@/lib/journal";
import { metadonnees } from "@/lib/seo";

/** Rendu à la demande, comme les actualités : un thème créé dans le back-office a aussitôt sa page. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/journal/[categorie]">): Promise<Metadata> {
  const [{ categorie: slug }, categories, articles, { tr, langue }] = await Promise.all([params, getCategories(), getArticles(), i18n()]);
  const categorie = categories.find((c) => c.slug === slug);
  if (!categorie) return { title: tr("Page introuvable"), robots: { index: false } };

  const { nom, description, titreGoogle, descriptionGoogle } = versionCategorie(categorie, langue);
  const siens = articles.filter((article) => article.categorie.id === categorie.id);
  return metadonnees({
    titre: titreGoogle || nom,
    description: descriptionGoogle || description || nom,
    chemin: cheminCategorie(categorie),
    indexable: siens.some((article) => articleDisponibleEn(article, langue)),
    languesDisponibles: siens.flatMap(languesArticle),
  });
}

export default async function Page({ params }: PageProps<"/[lang]/journal/[categorie]">) {
  const [{ categorie: slug }, categories, tous, { T, tr, langue, locale }] = await Promise.all([
    params,
    getCategories(),
    getArticles(),
    i18n(),
  ]);
  const categorie = categories.find((c) => c.slug === slug);
  if (!categorie) notFound();

  const { nom, description } = versionCategorie(categorie, langue);
  const articles = tous.filter((article) => articleDisponibleEn(article, langue));
  const siens = articles.filter((article) => article.categorie.id === categorie.id);
  const guide = siens.find((article) => article.pilier);
  const liste = siens.filter((article) => article !== guide);
  const themes = themesAvecArticles(categories, articles, langue);
  const autres = themes.filter((theme) => theme.id !== categorie.id);

  return (
    <>
      <Banniere
        image={T.JOURNAL_BANNIERE_IMAGE}
        filAriane={[{ label: "Accueil", href: "/" }, { label: "Journal", href: "/journal" }, { label: nom }]}
        titre={nom}
        texte={description}
        // Sous le texte et non en encart : un nom de thème long occupe toute la largeur.
        pied={articles.length ? <RechercheJournal /> : undefined}
        hauteur="min-h-[52svh]"
      />
      {themes.length ? <OngletsThemes themes={themes} actif={categorie.id} /> : null}

      {guide ? (
        <Container className="pt-14 lg:pt-20">
          <GrandArticle carte={carteArticle(guide, langue, locale)} cote etiquette={tr("Le guide à lire d'abord")} />
        </Container>
      ) : null}

      <Container className="grid gap-14 py-14 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16 lg:py-20">
        <div>
          {siens.length === 0 ? (
            <div className="max-w-xl">
              <h2 className="font-butler text-[28px] font-medium leading-tight text-club-950">{tr("Pas encore d'article sur ce thème")}</h2>
              <p className="mb-8 mt-3 text-[17px] leading-relaxed text-encre/75">{tr("Les autres articles du Journal vous attendent.")}</p>
              <ButtonLink href="/journal">{tr("Tous les articles")}</ButtonLink>
            </div>
          ) : liste.length ? (
            <>
              <h2 className="mb-9 font-butler text-[28px] font-medium text-club-950 lg:text-[34px]">
                {guide ? tr("Les autres articles du thème") : tr("Tous les articles du thème")}
              </h2>
              <CartesArticles cartes={liste.map((article) => carteArticle(article, langue, locale))} disposition="liste" />
            </>
          ) : (
            <p className="text-[17px] leading-relaxed text-encre/75">{tr("D'autres articles suivront sur ce thème.")}</p>
          )}
        </div>
        <div className="space-y-8">
          <EncartJournal />
          {autres.length ? (
            <nav aria-labelledby="autres-themes" className="border border-club-950/15 px-6 py-6">
              <h2 id="autres-themes" className="font-butler text-[20px] font-medium text-club-950">
                {tr("Autres thèmes")}
              </h2>
              <ul className="mt-3 divide-y divide-club-950/10">
                {autres.map((theme) => (
                  <li key={theme.id}>
                    <Link href={theme.chemin} className="flex justify-between gap-4 py-3 text-[15px] text-encre/85 hover:text-club-950">
                      {theme.nom}
                      <span className="text-gris-500">{theme.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </Container>
    </>
  );
}
