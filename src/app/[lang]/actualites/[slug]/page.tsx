import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { GrilleActualites } from "@/components/sections/actualites-liste";
import { FichierJoint } from "@/components/sections/fichier-joint";
import { ButtonLink } from "@/components/ui/button";
import { Container, ContainerEtroit } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import { TexteRiche } from "@/components/ui/texte-riche";
import { carteActualite, disponibleEn, extraitActualite, languesActualite, versionActualite } from "@/lib/actualites";
import { getActualite, getActualites } from "@/lib/api/content";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { i18n } from "@/lib/i18n/serveur";
import { JsonLd, jsonLdActualite, jsonLdFilAriane, metadonnees } from "@/lib/seo";

/**
 * Comme pour les compétitions : pas de `generateStaticParams`, qui ferait
 * échouer le build sur une liste vide. Rendu à la demande, données en cache.
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/actualites/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [actu, { tr, langue }] = await Promise.all([getActualite(slug), i18n()]);
  if (!actu) return { title: tr("Actualité introuvable"), robots: { index: false } };

  const { titre, texte } = versionActualite(actu, langue);
  return metadonnees({
    titre,
    description: extraitActualite(texte) || titre,
    chemin: `/actualites/${actu.slug}`,
    image: actu.image?.url,
    // Lue en français faute de traduction : Google garde la seule version française.
    indexable: disponibleEn(actu, langue),
    languesDisponibles: languesActualite(actu),
    article: { publieLe: actu.publieLe, modifieLe: actu.modifieLe },
  });
}

export default async function Page({ params }: PageProps<"/[lang]/actualites/[slug]">) {
  const { slug } = await params;
  const [actu, actualites, { tr, lien, langue, locale }] = await Promise.all([getActualite(slug), getActualites(), i18n()]);
  if (!actu) notFound();

  const version = versionActualite(actu, langue);
  const traduite = version.langue === langue;
  const autres = actualites
    .filter((autre) => autre.id !== actu.id && disponibleEn(autre, langue))
    .slice(0, 3)
    .map((autre) => carteActualite(autre, langue, locale));
  const etapes = [
    { label: tr("Accueil"), href: "/" },
    { label: tr("Actualités"), href: "/actualites" },
  ];

  return (
    <>
      <article className="pb-16 pt-8 lg:pb-24 lg:pt-10">
        <JsonLd
          donnees={[
            await jsonLdActualite(actu, version),
            jsonLdFilAriane(
              [...etapes.map((etape) => ({ ...etape, href: lien(etape.href) })), { label: version.titre }],
              lien(`/actualites/${actu.slug}`),
            ),
          ]}
        />
        <ContainerEtroit>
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

          {traduite ? null : (
            <p className="mt-6 border-l-2 border-or-500 pl-4 text-[15px] text-encre/80">
              {tr("Cette actualité n'est disponible qu'en français.")}
            </p>
          )}

          <h1
            lang={version.langue}
            className="mt-8 text-balance font-butler text-[34px] font-medium leading-[1.15] text-club-950 sm:text-[46px]"
          >
            {version.titre}
          </h1>
          <p className="mt-4 text-[15px] text-gris-500">
            <time dateTime={actu.publieLe}>{formatDate(actu.publieLe, locale)}</time>
          </p>
        </ContainerEtroit>

        {actu.image ? (
          <div className={cn("mx-auto mt-8 w-full px-5 sm:px-8 lg:mt-10", actu.image.width > actu.image.height ? "max-w-5xl" : "max-w-xl")}>
            <Image
              src={actu.image.url}
              alt={actu.image.alt}
              width={actu.image.width}
              height={actu.image.height}
              fetchPriority="high"
              loading="eager"
              sizes="(min-width: 1024px) 960px, 92vw"
              className="h-auto w-full"
            />
          </div>
        ) : null}

        <ContainerEtroit>
          {version.texte ? (
            <div lang={version.langue}>
              <TexteRiche
                source={version.texte}
                titres="h2"
                lien={lien}
                className="mt-8 space-y-5 text-[18px] leading-[1.7] text-encre/85 lg:mt-10 [&_h2]:pt-3 [&_h2]:text-[23px] [&_h2]:leading-snug [&_h2]:text-club-950"
              />
            </div>
          ) : null}
          {actu.fichier ? (
            <div className="mt-10">
              <FichierJoint fichier={actu.fichier} />
            </div>
          ) : null}
          <div className="mt-12">
            <ButtonLink href="/actualites" variant="secondary">
              {tr("Toutes les actualités")}
            </ButtonLink>
          </div>
        </ContainerEtroit>
      </article>

      {autres.length ? (
        <section aria-labelledby="autres-actualites" className="border-t border-club-950/10 py-16 lg:py-20">
          <Container>
            <h2 id="autres-actualites" className="mb-10 font-butler text-[28px] font-medium text-club-950 lg:text-[34px]">
              {tr("Autres actualités")}
            </h2>
            <GrilleActualites cartes={autres} niveau="h3" />
          </Container>
        </section>
      ) : null}
    </>
  );
}
