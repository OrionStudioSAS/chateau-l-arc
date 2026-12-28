import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { EcranArticle } from "@/components/admin/blog/ecran-article";
import { versBrouillonArticle } from "@/lib/admin/brouillon-article";
import { lireContenu } from "@/lib/contenu/stockage";

export const metadata: Metadata = {
  title: { absolute: "Article · Back-office" },
};

export const instant = false;

export default async function Page({ params }: PageProps<"/admin/blog/articles/[id]">) {
  await connection();
  const [{ id }, articles, categories] = await Promise.all([params, lireContenu("articles"), lireContenu("categories")]);
  const fiche = articles.find((a) => a.id === id);
  if (!fiche) notFound();

  return <EcranArticle fiche={fiche} initial={versBrouillonArticle(fiche)} articles={articles} categories={categories} />;
}
