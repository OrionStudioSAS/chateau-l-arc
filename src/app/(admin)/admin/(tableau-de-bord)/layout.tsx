import Link from "next/link";
import { cookies } from "next/headers";

import { BarreHaute } from "@/components/admin/barre-haute";
import { BarreLaterale } from "@/components/admin/barre-laterale";
import { CadreAdmin } from "@/components/admin/cadre";
import { DeconnexionBouton } from "@/components/admin/deconnexion-bouton";
import { MenuCompte } from "@/components/admin/menu-compte";
import { Blason } from "@/components/ui/blason";
import { site } from "@/config/site";
import { exigerUtilisateur } from "@/lib/admin/session";
import { derniereModification } from "@/lib/contenu/depot";
import { lireContenu } from "@/lib/contenu/stockage";
import { demandesDisponibles, listerDemandes } from "@/lib/demandes-stockage";

/**
 * La lecture de session se fait ici : `instant` ne se propage pas depuis le
 * layout parent, le segment qui bloque doit le déclarer lui-même.
 */
export const instant = false;

const heure = new Intl.DateTimeFormat("fr-FR", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});
const jour = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "Europe/Paris",
});
const cleJour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" });

/** « 6h42 » si c'était aujourd'hui, sinon « 9 oct. ». */
function libellePublication(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return cleJour.format(date) === cleJour.format(new Date())
    ? heure.format(date).replace(":", "h")
    : jour.format(date);
}

/**
 * Chrome du back-office (maquette « Accueil ») : barre latérale sur fond
 * grège, contenu dans un panneau blanc arrondi.
 * L'accès est déjà filtré par src/proxy.ts ; la vérification est refaite ici
 * car un contrôle dans le proxy seul ne suffit pas à protéger les données.
 */
export default async function TableauDeBordLayout({ children }: LayoutProps<"/admin">) {
  const utilisateur = await exigerUtilisateur();
  const menuReplie = (await cookies()).get("menu_admin")?.value === "replie";
  const [competitions, publication, demandes] = await Promise.all([
    lireContenu("competitions"),
    derniereModification("contenu"),
    // Compteur seulement : une base injoignable ne bloque pas le back-office.
    demandesDisponibles ? listerDemandes().catch(() => []) : Promise.resolve([]),
  ]);

  const aujourdhui = cleJour.format(new Date());
  const compteurs = {
    competitions: competitions.filter((c) => (c.dateFin ?? c.dateDebut) >= aujourdhui).length,
    demandes: demandes.filter((d) => d.statut === "a-traiter").length,
  };

  const marque = (
    <Link
      href="/admin"
      data-bulle={site.shortName}
      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1.5 py-1 hover:bg-neutral-200/40 group-data-replie/menu:flex-none group-data-replie/menu:px-1"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-club-950"
      >
        <Blason className="h-5" />
      </span>
      <span className="min-w-0 flex-1 group-data-replie/menu:sr-only">
        <span className="block truncate text-[14px] font-semibold leading-tight text-neutral-900">
          {site.shortName}
        </span>
        <span className="block truncate text-[12px] text-neutral-500">Golf Club · Fuveau</span>
      </span>
    </Link>
  );

  const barre = (
    <BarreLaterale
      marque={marque}
      compteurs={compteurs}
      compte={<MenuCompte email={utilisateur.email} deconnexion={<DeconnexionBouton />} />}
    />
  );

  return (
    <CadreAdmin initial={menuReplie} barre={barre}>
      <div className="min-w-0 flex-1 bg-white lg:rounded-xl lg:border lg:border-neutral-200">
        <BarreHaute publication={libellePublication(publication)} tiroir={barre} />
        <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-9">
          <div className="mx-auto max-w-[1110px]">{children}</div>
        </main>
      </div>
    </CadreAdmin>
  );
}
