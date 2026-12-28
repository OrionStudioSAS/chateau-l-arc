import type { Metadata } from "next";

import { Banniere } from "@/components/layout/banniere";
import { GrilleActualites } from "@/components/sections/actualites-liste";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { carteActualite, disponibleEn, languesActualite } from "@/lib/actualites";
import { getActualites } from "@/lib/api/content";
import { i18n } from "@/lib/i18n/serveur";
import { metadonnees } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [actualites, { langue }] = await Promise.all([getActualites(), i18n()]);
  return metadonnees({
    titre: "Actualités du golf",
    description: "Les nouvelles du golf de Château l'Arc à Fuveau : état du parcours, vie du club, rendez-vous et documents à télécharger.",
    chemin: "/actualites",
    // Sans actualité dans cette langue, la page n'a rien à proposer à Google.
    indexable: actualites.some((actu) => disponibleEn(actu, langue)),
    languesDisponibles: actualites.flatMap(languesActualite),
  });
}

export default async function Page() {
  const [actualites, { T, tr, langue, locale }] = await Promise.all([getActualites(), i18n()]);
  const { ACTUALITES_BANNIERE_IMAGE, ACTUALITES_BANNIERE_TEXTE, ACTUALITES_BANNIERE_TITRE } = T;
  const cartes = actualites.filter((actu) => disponibleEn(actu, langue)).map((actu) => carteActualite(actu, langue, locale));

  return (
    <>
      <Banniere
        image={ACTUALITES_BANNIERE_IMAGE}
        imageAlt="Fairway bordé de pins au golf de Château l'Arc"
        filAriane={[{ label: "Accueil", href: "/" }, { label: "Actualités" }]}
        titre={ACTUALITES_BANNIERE_TITRE}
        texte={ACTUALITES_BANNIERE_TEXTE}
        cmsPaths={{
          titre: "Actualités · Bannière.ACTUALITES_BANNIERE_TITRE",
          texte: "Actualités · Bannière.ACTUALITES_BANNIERE_TEXTE",
          image: "Actualités · Bannière.ACTUALITES_BANNIERE_IMAGE",
        }}
        hauteur="min-h-[60svh]"
      />
      <Container className="py-16 lg:py-24">
        {cartes.length ? (
          <GrilleActualites cartes={cartes} />
        ) : (
          <div className="max-w-xl">
            <h2 className="font-butler text-[28px] font-medium leading-tight text-club-950">
              {tr("Aucune actualité pour le moment")}
            </h2>
            <p className="mb-8 mt-3 text-[17px] leading-relaxed text-encre/75">
              {tr("Les nouvelles du club paraîtront ici. En attendant, retrouvez les prochains rendez-vous dans le calendrier des compétitions.")}
            </p>
            <ButtonLink href="/competitions">{tr("Voir les compétitions")}</ButtonLink>
          </div>
        )}
      </Container>
    </>
  );
}
