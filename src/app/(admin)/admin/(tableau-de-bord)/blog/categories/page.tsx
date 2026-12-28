import type { Metadata } from "next";
import { connection } from "next/server";

import { CategoriesAdmin } from "@/components/admin/blog/categories-admin";
import { lireContenu } from "@/lib/contenu/stockage";

export const metadata: Metadata = {
  title: { absolute: "Catégories · Back-office" },
};

export const instant = false;

export default async function Page() {
  await connection();
  const [articles, categories] = await Promise.all([lireContenu("articles"), lireContenu("categories")]);

  return (
    <CategoriesAdmin
      categories={categories.map((c) => {
        const siens = articles.filter((a) => a.categorie === c.id);
        return { ...c, articles: siens.length, parus: siens.filter((a) => a.publieLe).length };
      })}
    />
  );
}
