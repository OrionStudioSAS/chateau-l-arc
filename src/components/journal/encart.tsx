import { Editable } from "@/components/cms/editable";
import { BoutonOr } from "@/components/ui/bouton-or";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/cn";
import { i18n } from "@/lib/i18n/serveur";

/** Invitation à l'Académie : colonne à côté des articles, ou bande en bas du Journal. */
export async function EncartJournal({ bande = false }: { bande?: boolean }) {
  const { T } = await i18n();
  const { JOURNAL_ENCART_BOUTON, JOURNAL_ENCART_TEXTE, JOURNAL_ENCART_TITRE } = T;
  const textes = (
    <>
      <div className="min-w-0">
        <Editable
          path="Journal · Encart.JOURNAL_ENCART_TITRE"
          as="p"
          className={cn("text-balance font-butler font-medium leading-[1.2]", bande ? "text-[30px] sm:text-[38px]" : "text-[24px]")}
        >
          {JOURNAL_ENCART_TITRE}
        </Editable>
        <Editable
          path="Journal · Encart.JOURNAL_ENCART_TEXTE"
          as="p"
          className={cn("mt-3 leading-relaxed text-sable-50/80", bande ? "max-w-xl text-[17px]" : "text-[15px]")}
        >
          {JOURNAL_ENCART_TEXTE}
        </Editable>
      </div>
      <BoutonOr href="/academie" className={cn("w-fit px-5 py-3.5 text-[12px] tracking-[0.06em]", !bande && "mt-5")}>
        <Editable path="Journal · Encart.JOURNAL_ENCART_BOUTON" as="span">
          {JOURNAL_ENCART_BOUTON}
        </Editable>
      </BoutonOr>
    </>
  );
  return bande ? (
    <aside className="bg-club-800 text-sable-50">
      <Container className="flex flex-wrap items-center justify-between gap-8 py-14 lg:py-16">{textes}</Container>
    </aside>
  ) : (
    <aside className="bg-club-800 px-6 py-7 text-sable-50">{textes}</aside>
  );
}
