import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditeurVisuel } from "@/components/admin/pages/editeur";
import { pagesCms } from "@/config/pages-cms";
import { lireConstantes } from "@/lib/contenu/stockage";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/admin/pages/[page]">): Promise<Metadata> {
  const { page } = await params;
  const fiche = pagesCms.find((p) => p.cle === page);
  return { title: { absolute: `${fiche?.titre ?? "Page"} · Pages · Back-office` } };
}

/** Éditeur visuel d'une page : la dernière version publiée de constants.ts fait foi. */
export default async function Page({ params }: PageProps<"/admin/pages/[page]">) {
  const { page } = await params;
  const fiche = pagesCms.find((p) => p.cle === page);
  if (!fiche) notFound();

  return <EditeurVisuel page={fiche} sections={await lireConstantes()} />;
}
