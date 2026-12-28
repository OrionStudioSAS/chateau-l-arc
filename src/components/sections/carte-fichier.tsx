import type { FichierJoint } from "@/lib/api/types";
import { extensionAcceptee, poidsFichier, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";

/**
 * Fichier à télécharger : nom, format et poids annoncés avant le clic. PDF et
 * images s'ouvrent dans un onglet ; Word et Excel se téléchargent sous le nom
 * affiché.
 */
export function CarteFichier({
  fichier,
  extension = extensionAcceptee(fichier.url),
  tr,
  locale,
}: {
  fichier: FichierJoint;
  /** Format, quand l'adresse ne le dit pas encore (aperçu du back-office). */
  extension?: string | null;
  tr: (francais: string) => string;
  locale: string;
}) {
  if (!extension) return null;
  const type = TYPES_FICHIERS[extension];

  return (
    <a
      href={fichier.url}
      {...(type.telecharge ? { download: `${fichier.nom}.${extension}` } : { target: "_blank", rel: "noopener" })}
      className="group flex items-center gap-4 border border-club-950/15 bg-sable-50 p-4 transition-colors hover:border-club-950/40 sm:gap-5 sm:p-5"
    >
      <svg aria-hidden="true" viewBox="0 0 32 40" className="h-11 w-auto shrink-0 text-club-800" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M3 1.5h17l9 9v28H3zM20 1.5v9h9" />
        <text x="16" y="29" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" stroke="none">
          {extension.toUpperCase()}
        </text>
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[17px] font-semibold leading-snug text-club-950 underline-offset-4 group-hover:underline">
          {fichier.nom}
        </span>
        <span className="mt-1 block text-[14px] text-encre/70">
          {tr(type.libelle)}, {poidsFichier(fichier.taille, locale)}
        </span>
      </span>
      <span className="hidden shrink-0 text-[15px] font-medium text-club-950 sm:block">
        {type.telecharge ? tr("Télécharger") : tr("Ouvrir")}
      </span>
    </a>
  );
}
