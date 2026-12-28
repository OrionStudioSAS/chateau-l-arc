import type { Metadata } from "next";
import { connection } from "next/server";

import { ActualitesAdmin } from "@/components/admin/blog/liste";
import { lireContenu } from "@/lib/contenu/stockage";

export const metadata: Metadata = {
  title: { absolute: "Blog & Actus · Back-office" },
};

export const instant = false;

export default async function Page() {
  // Rendu à la requête : « programmée » ou « publiée » dépend de l'heure.
  await connection();
  const actualites = await lireContenu("actualites");

  return <ActualitesAdmin actualites={actualites} maintenant={new Date().getTime()} />;
}
