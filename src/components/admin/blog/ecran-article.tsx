import { EditeurArticle } from "@/components/admin/blog/editeur-article";
import { ACADEMIE_ENSEIGNANTS } from "@/constants";
import type { BrouillonArticle } from "@/lib/admin/brouillon-article";
import type { CategorieJournal } from "@/lib/api/types";
import type { FicheArticle } from "@/lib/contenu/stockage";

/** Éditeur d'article avec ce qu'il lui faut des autres contenus, réduit à l'essentiel. */
export function EcranArticle({
  fiche,
  initial,
  memoriser,
  articles,
  categories,
}: {
  fiche: FicheArticle | null;
  initial: BrouillonArticle;
  memoriser?: boolean;
  articles: FicheArticle[];
  categories: CategorieJournal[];
}) {
  const slugs = new Map(categories.map((c) => [c.id, c.slug]));
  return (
    <EditeurArticle
      key={fiche?.id ?? "nouveau"}
      fiche={fiche}
      initial={initial}
      memoriser={memoriser}
      categories={categories}
      articles={articles
        .filter((a) => a.id !== fiche?.id)
        .map((a) => ({ id: a.id, titre: a.titre, chemin: `/journal/${slugs.get(a.categorie)}/${a.slug}`, motsCles: a.motsCles }))}
      enseignants={ACADEMIE_ENSEIGNANTS.map(({ nom, titre }) => ({ nom, titre }))}
    />
  );
}
