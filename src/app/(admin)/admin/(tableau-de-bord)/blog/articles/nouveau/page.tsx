import type { Metadata } from "next";
import { connection } from "next/server";

import { EcranArticle } from "@/components/admin/blog/ecran-article";
import { brouillonArticleVide, versBrouillonArticle, type BrouillonArticle } from "@/lib/admin/brouillon-article";
import { lireContenu, type FicheArticle } from "@/lib/contenu/stockage";

export const metadata: Metadata = {
  title: { absolute: "Nouvel article · Back-office" },
};

export const instant = false;

/** Copie du texte d'un article. Les images et fichiers restent à l'original : ils disparaîtraient avec lui. */
const copie = (modele: FicheArticle): BrouillonArticle => ({
  ...versBrouillonArticle(modele),
  id: null,
  titre: `${modele.titre} (copie)`,
  slug: "",
  publieLe: "",
  image: null,
  alaUne: false,
  pilier: false,
  blocs: modele.blocs.map((bloc) =>
    bloc.type === "image" ? { ...bloc, image: null } : bloc.type === "fichier" ? { ...bloc, fichier: null } : bloc,
  ),
});

export default async function Page({ searchParams }: PageProps<"/admin/blog/articles/nouveau">) {
  await connection();
  const [{ copie: source }, articles, categories] = await Promise.all([searchParams, lireContenu("articles"), lireContenu("categories")]);
  const modele = articles.find((a) => a.id === source);

  return (
    <EcranArticle
      fiche={null}
      initial={modele ? copie(modele) : brouillonArticleVide(categories[0]?.id ?? "")}
      memoriser={!modele}
      articles={articles}
      categories={categories}
    />
  );
}
