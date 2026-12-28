import { Container } from "@/components/ui/container";
import { Lien as Link } from "@/components/ui/lien";
import type { Article, CategorieJournal } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import type { Langue } from "@/lib/i18n/langues";
import { i18n } from "@/lib/i18n/serveur";
import { cheminCategorie, versionCategorie } from "@/lib/journal";

/** Thèmes qui ont au moins un article dans la liste reçue, dans l'ordre choisi par le club. */
export const themesAvecArticles = (categories: CategorieJournal[], articles: Article[], langue: Langue) =>
  categories
    .map((categorie) => ({
      id: categorie.id,
      chemin: cheminCategorie(categorie),
      ...versionCategorie(categorie, langue),
      nombre: articles.filter((article) => article.categorie.id === categorie.id).length,
    }))
    .filter((theme) => theme.nombre > 0);

export type Theme = ReturnType<typeof themesAvecArticles>[number];

/** Onglets sous la bannière : tous les articles, puis un thème par onglet. */
export async function OngletsThemes({ themes, actif }: { themes: Theme[]; actif: string | null }) {
  const { tr } = await i18n();
  const onglets = [{ id: null, nom: tr("Tous les articles"), chemin: "/journal" }, ...themes];
  return (
    <div className="border-b border-club-950/10 bg-white">
      <Container>
        <nav aria-label={tr("Thèmes du Journal")} className="sans-barre -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <ul className="flex gap-7 whitespace-nowrap text-[15px] sm:gap-9">
            {onglets.map((onglet) => (
              <li key={onglet.chemin}>
                <Link
                  href={onglet.chemin}
                  aria-current={onglet.id === actif ? "page" : undefined}
                  className={cn(
                    "block border-b-2 py-4 transition-colors",
                    onglet.id === actif
                      ? "border-club-800 font-medium text-club-950"
                      : "border-transparent text-gris-500 hover:text-club-950",
                  )}
                >
                  {onglet.nom}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </div>
  );
}
