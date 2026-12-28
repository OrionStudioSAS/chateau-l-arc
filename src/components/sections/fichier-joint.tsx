import { CarteFichier } from "@/components/sections/carte-fichier";
import type { FichierJoint as Fichier } from "@/lib/api/types";
import { i18n } from "@/lib/i18n/serveur";

/** Fichier joint à une actualité, dans la langue de la page. */
export async function FichierJoint({ fichier }: { fichier: Fichier }) {
  const { tr, locale } = await i18n();
  return <CarteFichier fichier={fichier} tr={tr} locale={locale} />;
}
