import { SiteHeader } from "@/components/layout/site-header";
import { headerNav, lienActualites, lienJournal, routesHeroSombre } from "@/config/site";
import { getCategories, getRubriquesEditoriales, getStatutInstallations } from "@/lib/api/content";
import { i18n } from "@/lib/i18n/serveur";
import { cheminCategorie } from "@/lib/journal";
import { getMeteo } from "@/lib/meteo";

/**
 * Enveloppe serveur de l'en-tête : charge l'état des installations (mis en
 * cache, étiquette « statut »), la météo du moment et le menu, puis les
 * transmet au composant client.
 */
export async function EnTeteSite() {
  const [statut, meteo, rubriques, categories, { langue }] = await Promise.all([
    getStatutInstallations(),
    getMeteo(),
    getRubriquesEditoriales(),
    getCategories(),
    i18n(),
  ]);
  // Une seule entrée, avant Contact : le Journal, qui mène aussi aux
  // actualités, ou les actualités tant qu'aucun article n'est paru.
  const editorial = rubriques.journal.includes(langue)
    ? [lienJournal]
    : rubriques.actualites.includes(langue)
      ? [lienActualites]
      : [];
  return (
    <SiteHeader
      statut={statut}
      meteo={meteo}
      menu={[...headerNav.slice(0, -1), ...editorial, ...headerNav.slice(-1)]}
      routesSombres={[...routesHeroSombre, ...categories.map(cheminCategorie)]}
    />
  );
}
