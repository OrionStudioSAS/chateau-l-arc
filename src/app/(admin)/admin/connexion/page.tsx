import type { Metadata, Route } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { FormulaireConnexion } from "@/components/admin/formulaire-connexion";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { Blason } from "@/components/ui/blason";
import { equipeOrion } from "@/config/admin";
import { site } from "@/config/site";
import { getUtilisateur } from "@/lib/admin/session";
import { getStatutInstallations } from "@/lib/api/content";
import type { Installation } from "@/lib/api/types";
import { libelleEtat, optionCourante, type TonStatut } from "@/lib/statut";

export const metadata: Metadata = {
  title: { absolute: "Connexion · Back-office" },
  robots: { index: false, follow: false },
};

/**
 * La page lit `searchParams` (le chemin d'où vient le visiteur) : elle ne peut
 * donc pas être prérendue. `instant` ne se propage pas depuis le layout parent,
 * chaque segment bloquant doit le déclarer.
 */
export const instant = false;

/** Fontes de la maquette, propres à cette page. */
const inter = Inter({ subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: "500", display: "swap" });

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Paris" });
const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
const cleJour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" });

const tons: Record<TonStatut, { picto: string; point: string }> = {
  vert: { picto: "text-emerald-600", point: "bg-[#7ed79d]" },
  ambre: { picto: "text-amber-600", point: "bg-amber-400" },
  rouge: { picto: "text-red-600", point: "bg-red-400" },
  gris: { picto: "text-neutral-500", point: "bg-neutral-400" },
};

/** « Parcours ouvert · Mis à jour à 6h42 » : l'état publié par l'accueil. */
function EtatParcours({ parcours }: { parcours: Installation }) {
  const date = new Date(parcours.majLe);
  const ton = tons[optionCourante(parcours).ton];
  return (
    <p className="inline-flex h-[38px] items-center gap-3.5 rounded-[10px] bg-white px-4 text-[12.5px] text-neutral-900">
      <span className="flex items-center gap-1.5 font-medium">
        <IconeAdmin nom="drapeau" className={`size-3.5 ${ton.picto}`} />
        Parcours {libelleEtat(parcours).toLowerCase()}
      </span>
      <span className="flex items-center gap-1.5 text-neutral-700">
        <span aria-hidden="true" className={`size-1.5 rounded-full ${ton.point}`} />
        {cleJour.format(date) === cleJour.format(new Date())
          ? `Mis à jour à ${heure.format(date).replace(":", "h")}`
          : `Mis à jour le ${jour.format(date)}`}
      </span>
    </p>
  );
}

export default async function Page({ searchParams }: PageProps<"/admin/connexion">) {
  const { suite } = await searchParams;
  const destination =
    typeof suite === "string" && suite.startsWith("/admin") ? suite : "/admin";

  if (await getUtilisateur()) redirect(destination as Route);

  // Rendu à la requête : « Mis à jour à 6h42 » dépend du jour.
  await connection();

  const parcours = (await getStatutInstallations()).find((installation) => installation.cle === "parcours");
  const lienOrion = equipeOrion[0]?.ecrire ?? "https://orion-studio.io";

  return (
    <div className={`${inter.className} min-h-dvh bg-white p-3 lg:grid lg:grid-cols-[minmax(0,1fr)_41.4%]`}>
      <div className="flex min-h-[calc(100dvh-1.5rem)] flex-col px-3 pb-6 pt-4 sm:px-10 lg:pb-7 lg:pl-[4.2vw] lg:pr-[5.9vw] lg:pt-7">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-club-950">
              <Blason className="h-7" priorite />
            </span>
            <p className="text-[14px] font-semibold leading-tight text-neutral-900">
              Château l’Arc
              <span className="block text-[12.5px] font-normal text-neutral-500">Espace club</span>
            </p>
          </div>
          <p className="whitespace-nowrap text-[13px] font-medium uppercase tracking-[0.06em] text-neutral-900 sm:text-[16px]">
            <span className="mr-1 text-[9.5px] normal-case tracking-normal">By</span>Orion Studio
          </p>
        </header>

        <main className="mx-auto my-auto w-full max-w-[400px] py-12">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-neutral-900">
            Bon retour parmi nous
          </h1>
          <p className="mt-2 text-[14px] text-neutral-500">Connectez-vous pour gérer le site du club.</p>

          <div className="mt-7">
            <FormulaireConnexion suite={destination} lienOrion={lienOrion} />
          </div>

          <p className="mt-5 flex items-center gap-2.5 rounded-[10px] border border-[#efefed] bg-[#f8f8f6] px-3.5 py-3 text-[12.5px] leading-snug text-neutral-600">
            <IconeAdmin nom="bouclier" className="size-3.5 text-neutral-500" />
            Connexion sécurisée, réservée à l’équipe du club.
          </p>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[12.5px] text-neutral-500">
          <p className="flex items-center gap-2">
            <IconeAdmin nom="bouee" className="size-3.5" />
            Besoin d’aide&nbsp;?
            <a
              href={lienOrion}
              target="_blank"
              rel="noopener"
              className="rounded-sm font-medium text-neutral-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-club-800"
            >
              Contacter Orion Studio
            </a>
          </p>
          <p>
            © {new Date().getFullYear()} {site.nomMarque.replace("'", "’")} · Réalisé par Orion Studio
          </p>
        </footer>
      </div>

      <aside className="sticky top-3 hidden h-[calc(100dvh-1.5rem)] min-h-[480px] lg:block">
        <div className="relative size-full overflow-hidden rounded-[20px] bg-club-950">
          {/* La photo est recadrée en hauteur : sa largeur affichée dépend de celle de la fenêtre en vh. */}
          <Image src="/images/banner.jpg" alt="" fill preload sizes="(min-width: 1024px) 165vh, 1px" className="object-cover" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-[#0c1811] from-2% via-[#0c1811]/70 via-28% to-transparent to-58%"
          />
          <div className="absolute inset-x-0 bottom-0 py-10 pl-10 pr-6 text-white">
            {parcours ? <EtatParcours parcours={parcours} /> : null}
            <p className={`${playfair.className} mt-6 text-balance text-[clamp(1.375rem,2.02vw,2.25rem)] leading-[1.27]`}>
              «&nbsp;Un parcours d’exception, entre pins et garrigue, face à la Sainte-Victoire.&nbsp;»
            </p>
            <p className="mt-6 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#d3b773]">
              <span aria-hidden="true" className="h-px w-6 bg-current" />
              Golf Club · Fuveau · Depuis 1985
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
