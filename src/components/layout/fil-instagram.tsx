import Script from "next/script";

import { i18n } from "@/lib/i18n/serveur";

/** Identifiant du widget « Instagram Feed » dans le compte Elfsight du club. */
const WIDGET_ELFSIGHT = "elfsight-app-fbbcce08-b006-4c3b-a943-18afa50b8200";

/**
 * Fil Instagram du club, juste au-dessus du pied de page de toutes les pages.
 * Contenu et apparence se règlent dans Elfsight, pas dans le back-office.
 *
 * Le script tiers attend que la page soit chargée (lazyOnload), et le fil
 * lui-même n'est demandé qu'à son approche (data-elfsight-app-lazy). Elfsight
 * remplit la <div> : React ne doit rien y rendre.
 */
export async function FilInstagram() {
  const { tr } = await i18n();
  return (
    <section aria-label={tr("Notre fil Instagram")} className="bg-white px-3 pt-8 pb-4 sm:px-4 lg:pt-12">
      <div className={WIDGET_ELFSIGHT} data-elfsight-app-lazy="" />
      <Script src="https://elfsightcdn.com/platform.js" strategy="lazyOnload" />
    </section>
  );
}
