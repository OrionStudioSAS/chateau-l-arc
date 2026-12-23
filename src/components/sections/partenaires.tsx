import Image from "next/image";

import { Editable } from "@/components/cms/editable";
import { Container } from "@/components/ui/container";
import { i18n } from "@/lib/i18n/serveur";
import { adresseWeb } from "@/lib/liens";

const SECTION = "Accueil · Partenaires";

/**
 * « Ils accompagnent le club » : titre et partenaires se gèrent dans le
 * back-office (Pages › Accueil : ajout, retrait, logo, lien). Sans logo, le
 * nom du partenaire s'affiche à sa place.
 */
export async function Partenaires() {
  const { T } = await i18n();
  const { PARTENAIRES_LISTE, PARTENAIRES_TITRE } = T;
  return (
    <section className="border-t border-encre/10 bg-white py-12 lg:py-14">
      <Container>
        {/* Bandeau discret : un simple intitulé au-dessus d'une rangée de logos. */}
        <Editable path={`${SECTION}.PARTENAIRES_TITRE`} as="h2" className="text-center text-[11px] font-normal uppercase tracking-[0.2em] text-encre/50">
          {PARTENAIRES_TITRE}
        </Editable>

        {/* Trois logos par rangée en mobile, sept sur grand écran ; la dernière
            rangée reste centrée, quel que soit le nombre de partenaires. */}
        <ul className="mt-8 flex flex-wrap items-center justify-center gap-y-6">
          {PARTENAIRES_LISTE.map((partenaire, index) => {
            const nom = partenaire.nom.trim();
            if (!nom && !partenaire.logo) return null;
            const url = adresseWeb(partenaire.url);
            const logo = (
              <Editable
                path={`${SECTION}.PARTENAIRES_LISTE.${index}.logo`}
                image
                as="span"
                className="relative flex size-24 max-w-full items-center justify-center lg:size-28"
              >
                {partenaire.logo ? (
                  <Image
                    src={partenaire.logo}
                    alt={nom}
                    width={200}
                    height={200}
                    sizes="(min-width: 1024px) 112px, 96px"
                    className="size-full object-contain"
                  />
                ) : (
                  <span className="text-center text-[13px] font-medium leading-snug text-encre/70">{nom}</span>
                )}
              </Editable>
            );

            return (
              <li key={`${nom}-${index}`} className="flex w-1/3 items-center justify-center px-2 lg:w-[14.28%]">
                {url ? (
                  <a
                    href={url}
                    rel="noreferrer noopener"
                    target="_blank"
                    className="transition-opacity hover:opacity-70"
                  >
                    {logo}
                  </a>
                ) : (
                  logo
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
