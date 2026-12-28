import type { Metadata, Route } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";

import { CartesArticles } from "@/components/journal/cartes";
import { CorpsArticle } from "@/components/journal/corps-article";
import { EncartJournal } from "@/components/journal/encart";
import { Partage, Sommaire } from "@/components/journal/lecture";
import { Container } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import { site } from "@/config/site";
import { getArticle, getArticles } from "@/lib/api/content";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { i18n } from "@/lib/i18n/serveur";
import {
  articleDisponibleEn,
  articlesLies,
  carteArticle,
  cheminArticle,
  cheminCategorie,
  languesArticle,
  minutesLecture,
  sommaireArticle,
  versionArticle,
  versionCategorie,
} from "@/lib/journal";
import { JsonLd, jsonLdArticle, jsonLdFilAriane, metadonnees } from "@/lib/seo";

/** Rendu à la demande, comme les actualités ; les données viennent du cache. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/journal/[categorie]/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [article, { tr, langue }] = await Promise.all([getArticle(slug), i18n()]);
  if (!article) return { title: tr("Article introuvable"), robots: { index: false } };

  const version = versionArticle(article, langue);
  return metadonnees({
    titre: version.titreGoogle || version.titre,
    description: version.descriptionGoogle || version.chapo,
    chemin: cheminArticle(article),
    image: article.image?.url,
    // Lu en français faute de traduction : Google garde la seule version française.
    indexable: articleDisponibleEn(article, langue),
    languesDisponibles: languesArticle(article),
    article: { publieLe: article.publieLe, modifieLe: article.modifieLe },
  });
}

export default async function Page({ params }: PageProps<"/[lang]/journal/[categorie]/[slug]">) {
  const { categorie: slugCategorie, slug } = await params;
  const [article, articles, { tr, lien, langue, locale }] = await Promise.all([getArticle(slug), getArticles(), i18n()]);
  if (!article) notFound();
  // Article passé dans une autre catégorie : l'ancienne adresse mène à la nouvelle.
  if (article.categorie.slug !== slugCategorie) permanentRedirect(lien(cheminArticle(article)) as Route);

  const version = versionArticle(article, langue);
  const { auteur, blocs, chapo, image, titre } = version;
  const traduit = version.langue === langue;
  const lisibles = articles.filter((autre) => articleDisponibleEn(autre, langue));
  const cites = Object.fromEntries(
    lisibles.map((autre) => [autre.id, { titre: versionArticle(autre, langue).titre, chemin: cheminArticle(autre) }]),
  );
  const lies = articlesLies(article, lisibles).map((autre) => carteArticle(autre, langue, locale));
  const sections = sommaireArticle(blocs, tr);
  const avecSommaire = sections.length > 1;
  const chemin = lien(cheminArticle(article));
  const publie = formatDate(article.publieLe, locale);
  const modifie = formatDate(article.modifieLe, locale);
  const nomCategorie = versionCategorie(article.categorie, langue).nom;
  const etapes = [
    { label: tr("Accueil"), href: "/" },
    { label: tr("Journal"), href: "/journal" },
    { label: nomCategorie, href: cheminCategorie(article.categorie) },
  ];

  return (
    <>
      <article className="pt-8 lg:pt-10">
        <JsonLd
          donnees={[
            ...(await jsonLdArticle(article, version)),
            jsonLdFilAriane([...etapes.map((etape) => ({ ...etape, href: lien(etape.href) })), { label: titre }], chemin),
          ]}
        />
        <Container>
          <nav aria-label={tr("Fil d'Ariane")} className="text-[14px] text-encre/65">
            <ol className="flex flex-wrap gap-2">
              {etapes.map((etape, i) => (
                <li key={etape.href} className="flex gap-2">
                  {i > 0 ? <span aria-hidden="true">›</span> : null}
                  <Link href={etape.href} className="underline-offset-4 hover:text-club-950 hover:underline">
                    {etape.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>

          {traduit ? null : (
            <p className="mt-6 max-w-3xl border-l-2 border-or-500 pl-4 text-[15px] text-encre/80">
              {tr("Cet article n'est disponible qu'en français.")}
            </p>
          )}

          <header className="mt-8 max-w-4xl" lang={version.langue}>
            <h1 className="text-balance font-butler text-[36px] font-medium leading-[1.12] text-club-950 sm:text-[52px]">{titre}</h1>
            <p className="mt-6 max-w-3xl text-[19px] leading-relaxed text-encre/80 sm:text-[21px]">{chapo}</p>
          </header>

          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div className="text-[15px] leading-relaxed text-gris-500">
              <p>
                <span className="font-semibold text-club-950">{auteur?.nom || site.nomMarque}</span>
                {auteur?.fonction ? `, ${auteur.fonction.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}` : ""}
              </p>
              <p>
                {tr("Publié le")} <time dateTime={article.publieLe}>{publie}</time>
                {modifie !== publie ? (
                  <>
                    , {tr("mis à jour le")} <time dateTime={article.modifieLe}>{modifie}</time>
                  </>
                ) : null}
                <span className="ml-4">
                  {minutesLecture(chapo, blocs)} {tr("min de lecture")}
                </span>
              </p>
            </div>
            <Partage url={new URL(chemin, site.url).toString()} titre={titre} />
          </div>

          {image ? (
            <figure className="mt-9 lg:mt-10">
              <Image
                src={image.url}
                alt={image.alt}
                width={image.width}
                height={image.height}
                fetchPriority="high"
                loading="eager"
                sizes="(min-width: 1600px) 1400px, 92vw"
                className={cn(image.height > image.width ? "mx-auto h-auto w-full max-w-xl" : "aspect-[16/9] w-full object-cover lg:aspect-[2/1]")}
              />
              {image.legende ? <figcaption className="mt-3 text-[14px] text-gris-500">{image.legende}</figcaption> : null}
            </figure>
          ) : null}
        </Container>

        <Container
          className={cn(
            "grid gap-x-12 gap-y-12 py-12 lg:py-16 xl:gap-x-14",
            avecSommaire
              ? "lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_240px]"
              : "xl:grid-cols-[minmax(0,1fr)_260px]",
          )}
        >
          {avecSommaire ? (
            <div>
              <details className="border border-club-950/15 px-5 py-4 lg:hidden">
                <summary className="cursor-pointer text-[16px] font-semibold text-club-950">{tr("Sommaire")}</summary>
                <div className="mt-4">
                  <Sommaire sections={sections} />
                </div>
              </details>
              <div className="sticky top-28 hidden max-h-[calc(100vh-9rem)] overflow-y-auto lg:block">
                <p className="mb-4 font-butler text-[20px] font-medium text-club-950">{tr("Sommaire")}</p>
                <Sommaire sections={sections} />
              </div>
            </div>
          ) : null}

          <div className="min-w-0 max-w-[720px]" lang={version.langue}>
            <CorpsArticle blocs={blocs} tr={tr} lien={lien} locale={locale} cites={cites} />
            {auteur?.bio ? (
              <section aria-labelledby="auteur" className="mt-14 border-t border-club-950/15 pt-8">
                <h2 id="auteur" className="font-butler text-[22px] font-medium text-club-950">
                  {auteur.nom}
                </h2>
                <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-encre/80">{auteur.bio}</p>
              </section>
            ) : null}
          </div>

          <div className={avecSommaire ? "lg:col-start-2 xl:col-start-3" : undefined}>
            <div className="max-w-[720px] xl:sticky xl:top-28">
              <EncartJournal />
            </div>
          </div>
        </Container>
      </article>

      {lies.length ? (
        <section aria-labelledby="articles-lies" className="bg-white py-16 lg:py-20">
          <Container>
            <h2 id="articles-lies" className="mb-10 font-butler text-[28px] font-medium text-club-950 lg:text-[34px]">
              {tr("Pour aller plus loin")}
            </h2>
            <CartesArticles cartes={lies} />
          </Container>
        </section>
      ) : null}
    </>
  );
}
