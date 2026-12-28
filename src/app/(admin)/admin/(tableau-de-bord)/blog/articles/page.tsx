import type { Metadata } from "next";
import { connection } from "next/server";

import { ArticlesAdmin } from "@/components/admin/blog/articles-liste";
import { lireContenu } from "@/lib/contenu/stockage";

export const metadata: Metadata = {
  title: { absolute: "Articles · Back-office" },
};

export const instant = false;

export default async function Page() {
  // Rendu à la requête : « programmé » ou « à actualiser » dépend de l'heure.
  await connection();
  const [articles, categories] = await Promise.all([lireContenu("articles"), lireContenu("categories")]);

  return <ArticlesAdmin articles={articles} categories={categories} maintenant={new Date().getTime()} />;
}
