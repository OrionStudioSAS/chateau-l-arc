import type { Metadata } from "next";

import { Banniere } from "@/components/layout/banniere";
import { AvantagesMembres } from "@/components/sections/avantages-membres";
import { QuestionsTarifs } from "@/components/sections/questions-tarifs";
import { TarifsAbonnements } from "@/components/sections/tarifs-abonnements";
import { TarifsGreenFees } from "@/components/sections/tarifs-green-fees";
import { TarifsNavigation } from "@/components/sections/tarifs-navigation";
import { getGrilleTarifs } from "@/lib/api/content";
import { anneeAbonnements, saisonsDe } from "@/lib/tarifs";
import { JsonLd, jsonLdTarifs, metadonnees } from "@/lib/seo";
import { i18n } from "@/lib/i18n/serveur";

export async function generateMetadata(): Promise<Metadata> {
  return metadonnees({
    titre: "Tarifs green fees et abonnements",
    description: "Green fee 18 trous, 9 trous haute et basse saison, carnets, voiturettes, practice et abonnements annuels du golf de Château l'Arc, près d'Aix-en-Provence.",
    chemin: "/tarifs",
    image: "/og/tarifs.jpg",
  });
}

export default async function Page() {
  const { T, tr, locale } = await i18n();
  const grille = await getGrilleTarifs();
  const { TARIFS_PAGE_BANNIERE_IMAGE, TARIFS_PAGE_BANNIERE_TEXTE, TARIFS_PAGE_BANNIERE_TITRE } = T;
  return (
    <>
      <JsonLd donnees={await jsonLdTarifs(grille)} />
      <Banniere
        image={TARIFS_PAGE_BANNIERE_IMAGE}
        imageAlt="Le grand salon du château, accueil du golf"
        filAriane={[{ label: "Accueil", href: "/" }, { label: "Tarifs & abonnements" }]}
        titre={TARIFS_PAGE_BANNIERE_TITRE}
        // TODO : vrai une fois la grille gérée depuis le back-office (cf. lib/tarifs).
        texte={TARIFS_PAGE_BANNIERE_TEXTE}
        cmsPaths={{
          titre: "Tarifs · Bannière.TARIFS_PAGE_BANNIERE_TITRE",
          texte: "Tarifs · Bannière.TARIFS_PAGE_BANNIERE_TEXTE",
          image: "Tarifs · Bannière.TARIFS_PAGE_BANNIERE_IMAGE",
        }}
        hauteur="min-h-[70svh]"
        pied={<TarifsNavigation saisons={saisonsDe(grille, tr, locale)} bornes={grille.saisons} />}
      />

      <TarifsGreenFees />

      <TarifsAbonnements annee={anneeAbonnements(grille)} />

      <AvantagesMembres />

      <QuestionsTarifs />
    </>
  );
}
