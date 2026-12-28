import { Editable } from "@/components/cms/editable";
import { CartesArticles } from "@/components/journal/cartes";
import { Container } from "@/components/ui/container";
import { LienFleche } from "@/components/ui/lien-fleche";
import { Surtitre } from "@/components/ui/surtitre";
import { carteActualite, disponibleEn } from "@/lib/actualites";
import { getActualites, getArticles } from "@/lib/api/content";
import { i18n } from "@/lib/i18n/serveur";
import { articleDisponibleEn, carteArticle, type CarteArticle } from "@/lib/journal";

/** Accueil : les trois dernières parutions, articles et actualités mêlés. Rien tant que rien n'est paru. */
export async function JournalApercu() {
  const [articles, actualites, { T, tr, langue, locale }] = await Promise.all([getArticles(), getActualites(), i18n()]);
  const lisibles = articles.filter((article) => articleDisponibleEn(article, langue));
  const actus = actualites.filter((actu) => disponibleEn(actu, langue));

  const cartes = [
    ...lisibles.map((article) => ({ publieLe: article.publieLe, carte: carteArticle(article, langue, locale) })),
    ...actus.map((actu) => {
      const { slug, date, titre, extrait, image } = carteActualite(actu, langue, locale);
      const carte: CarteArticle = {
        id: actu.id,
        chemin: `/actualites/${slug}`,
        titre,
        chapo: extrait,
        categorie: tr("Actualités"),
        date,
        minutes: null,
        auteur: null,
        image: image ?? null,
        recherche: "",
      };
      return { publieLe: actu.publieLe, carte };
    }),
  ]
    .sort((a, b) => new Date(b.publieLe).getTime() - new Date(a.publieLe).getTime())
    .slice(0, 3)
    .map(({ carte }) => carte);
  if (!cartes.length) return null;

  return (
    <section className="border-t border-club-950/10 bg-white py-14 lg:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-12">
          <div>
            <Editable path="Accueil · Journal.ACCUEIL_JOURNAL_SURTITRE" as="div">
              <Surtitre aligne="gauche" className="text-or-600">
                {T.ACCUEIL_JOURNAL_SURTITRE}
              </Surtitre>
            </Editable>
            <Editable
              path="Accueil · Journal.ACCUEIL_JOURNAL_TITRE"
              as="h2"
              className="mt-5 font-butler text-[34px] font-medium leading-[1.1] text-club-950 sm:text-[48px]"
            >
              {T.ACCUEIL_JOURNAL_TITRE}
            </Editable>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            {lisibles.length ? (
              <LienFleche href="/journal" className="text-[14px]">
                {tr("Tous les articles")}
              </LienFleche>
            ) : null}
            {actus.length ? (
              <LienFleche href="/actualites" className="text-[14px]">
                {tr("Toutes les actualités")}
              </LienFleche>
            ) : null}
          </div>
        </div>
        <CartesArticles cartes={cartes} />
      </Container>
    </section>
  );
}
