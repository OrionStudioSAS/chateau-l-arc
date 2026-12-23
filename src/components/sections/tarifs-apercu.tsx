"use client";

import { Lien as Link } from "@/components/ui/lien";
import { useEffect, useState } from "react";

import { Editable } from "@/components/cms/editable";
import { Container } from "@/components/ui/container";
import { LienFleche } from "@/components/ui/lien-fleche";
import { Surtitre } from "@/components/ui/surtitre";
import { headerActions } from "@/config/site";
import { cn } from "@/lib/cn";
import { proprietesLien } from "@/lib/liens";
import { parPartie, phraseSaisons, prixGreenFee, saisonDu, saisonsDe, type GrilleTarifs } from "@/lib/tarifs";
import type { Traducteur } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { typographie } from "@/lib/i18n/typographie";

type Saison = "haute" | "basse";

type Formule = {
  libelle: string;
  /** Prix affiché selon la saison choisie. */
  prix: Record<Saison, string>;
  unite: string;
  texte: string;
  points: Record<Saison, string[]>;
  action: { label: string; href: string };
  miseEnAvant?: string;
};

/** Les trois formules de l'accueil, tirées de la grille publiée (back-office, « Tarifs »). */
function formulesDe(
  grille: GrilleTarifs,
  tr: Traducteur,
  euros: (montant: number) => string,
  deuxPoints: string,
): Formule[] {
  const prix = (id: string, repli: number) =>
    [...grille.greenFees, ...grille.carnets, ...grille.locations].find((l) => l.id === id)?.prix ?? repli;
  // Lignes « 9 trous » et « 18 trous » de la grille, pour chaque saison.
  const neufHaute = prixGreenFee(grille, 9, "haute") ?? prix("gf-9-haute", 55);
  const neufBasse = prixGreenFee(grille, 9, "basse") ?? neufHaute;
  const dixHuitHaute = prixGreenFee(grille, 18, "haute") ?? prix("gf-18", 85);
  const dixHuitBasse = prixGreenFee(grille, 18, "basse") ?? dixHuitHaute;
  const voiturette = prix("voiturette-18", 40);
  const [carnet, grandCarnet] = grille.carnets;
  /** Rappel du prix de l'autre saison, ou « même tarif » s'il ne change pas. */
  const autreSaison = (haute: number, basse: number) =>
    haute === basse
      ? { haute: tr("Même tarif toute l'année"), basse: tr("Même tarif toute l'année") }
      : { haute: `${tr("Basse saison")}${deuxPoints}${euros(basse)}`, basse: `${tr("Haute saison")}${deuxPoints}${euros(haute)}` };
  const neuf = autreSaison(neufHaute, neufBasse);
  const dixHuit = autreSaison(dixHuitHaute, dixHuitBasse);

  const formules: Formule[] = [
    {
      libelle: tr("9 trous"),
      prix: { haute: euros(neufHaute), basse: euros(neufBasse) },
      unite: tr("/ joueur"),
      texte: tr("Idéal pour une partie après le travail ou une découverte du parcours."),
      points: {
        haute: [tr("7 j/7, toute la journée"), neuf.haute],
        basse: [tr("7 j/7, toute la journée"), neuf.basse],
      },
      action: { label: tr("Réserver"), href: headerActions.reservation.href },
    },
    {
      libelle: tr("18 trous"),
      prix: { haute: euros(dixHuitHaute), basse: euros(dixHuitBasse) },
      unite: tr("/ joueur"),
      texte: tr("Le parcours complet, à jouer à votre rythme sur la journée."),
      points: {
        haute: [dixHuit.haute, tr("Réservation en ligne"), `${tr("Voiturette")} ${euros(voiturette)} ${tr("en option")}`],
        basse: [dixHuit.basse, tr("Réservation en ligne"), `${tr("Voiturette")} ${euros(voiturette)} ${tr("en option")}`],
      },
      action: { label: tr("Réserver un départ"), href: headerActions.reservation.href },
      miseEnAvant: tr("Le plus joué"),
    },
  ];

  if (carnet) {
    const points = [
      `${tr("Soit")} ${euros(parPartie(carnet))} ${tr("le green fee")}`,
      ...(grandCarnet ? [`${tr(grandCarnet.libelle)}${deuxPoints}${euros(grandCarnet.prix)}`] : []),
    ];
    formules.push({
      libelle: tr(carnet.libelle),
      prix: { haute: euros(carnet.prix), basse: euros(carnet.prix) },
      unite: tr("le carnet"),
      texte: carnet.detail ? tr(carnet.detail) : "",
      points: { haute: points, basse: points },
      action: { label: tr("Acheter un carnet"), href: "/tarifs" },
    });
  }
  return formules;
}

const saisons: { cle: Saison; libelle: string }[] = [
  { cle: "haute", libelle: "Haute saison" },
  { cle: "basse", libelle: "Basse saison" },
];

/** Bloc tarifs de l'accueil : trois formules et bascule haute / basse saison. */
export function TarifsApercu({ grille }: { grille: GrilleTarifs }) {
  const { T, tr, euros, locale, langue } = useI18n();
  const { TARIFS_TITRE } = T;
  const [saison, setSaison] = useState<Saison>("haute");
  // Dates des saisons : celles de la grille du back-office, jamais écrites en dur.
  const descriptionSaisons = phraseSaisons(saisonsDe(grille, tr, locale));

  // Saison du jour sélectionnée après le chargement (la page est prérendue).
  useEffect(() => {
    const minuteur = window.setTimeout(() => setSaison(saisonDu(new Date(), grille.saisons)), 0);
    return () => window.clearTimeout(minuteur);
  }, [grille.saisons]);
  const formules = formulesDe(grille, tr, euros, typographie(langue).deuxPoints);
  const prixLocation = (id: string) => grille.locations.find((l) => l.id === id);
  const extras = [
    prixLocation("voiturette-18") && `${tr("Voiturette")} ${euros(prixLocation("voiturette-18")!.prix)}`,
    prixLocation("chariot") && `${tr("Chariot manuel")} ${euros(prixLocation("chariot")!.prix)}`,
    prixLocation("seau-1") && `${tr("Seau de balles")} ${euros(prixLocation("seau-1")!.prix)}`,
  ].filter(Boolean);

  return (
    <section className="bg-white py-14 lg:py-20">
      <Container>
        <div className="text-center">
          <Surtitre className="text-or-600">{tr("Tarifs")}</Surtitre>

          <Editable path="Accueil · Tarifs.TARIFS_TITRE" as="h2" className="mt-5 font-butler text-[34px] font-medium leading-[1.1] text-club-950 sm:text-[48px]">
            {TARIFS_TITRE}
          </Editable>

          <p className="mx-auto mt-4 max-w-2xl text-[14px] text-encre/55">{descriptionSaisons}</p>

          <div
            role="group"
            aria-label={tr("Saison")}
            className="mt-6 inline-flex rounded-full bg-sable-100 p-1"
          >
            {saisons.map((item) => (
              <button
                key={item.cle}
                type="button"
                aria-pressed={saison === item.cle}
                onClick={() => setSaison(item.cle)}
                className={cn(
                  "rounded-full px-5 py-2 text-[13px] font-medium transition-colors",
                  saison === item.cle
                    ? "bg-club-950 text-sable-50"
                    : "text-encre/70 hover:text-encre",
                )}
              >
                {tr(item.libelle)}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-10 grid gap-5 md:grid-cols-3 md:gap-4 lg:gap-5">
          {formules.map((formule) => {
            const fonce = Boolean(formule.miseEnAvant);
            return (
              <li
                key={formule.libelle}
                className={cn(
                  "flex flex-col rounded-sm p-7 lg:p-8",
                  fonce ? "bg-club-950 text-sable-50" : "border border-encre/10 bg-white",
                )}
              >
                <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-or-500">
                  {formule.libelle}
                  {formule.miseEnAvant ? (
                    <span className="rounded-full bg-or-500 px-2.5 py-0.5 text-[10px] tracking-[0.08em] text-white">
                      {formule.miseEnAvant}
                    </span>
                  ) : null}
                </p>

                <p className="mt-4 flex items-baseline gap-2">
                  <span
                    className={cn(
                      "font-butler text-[44px] font-medium leading-none lg:text-[52px]",
                      fonce ? "text-sable-50" : "text-club-950",
                    )}
                  >
                    {formule.prix[saison]}
                  </span>
                  <span className={cn("text-[13px]", fonce ? "text-sable-50/60" : "text-encre/50")}>
                    {formule.unite}
                  </span>
                </p>

                <p className={cn("mt-4 text-[14px] leading-relaxed", fonce ? "text-sable-50/75" : "text-encre/65")}>
                  {formule.texte}
                </p>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {formule.points[saison].map((point) => (
                    <li
                      key={point}
                      className={cn("flex gap-2.5 text-[13px]", fonce ? "text-sable-50/85" : "text-encre/70")}
                    >
                      <span aria-hidden="true" className={fonce ? "text-or-400" : "text-club-600"}>
                        ✓
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>

                <Link
                  href={formule.action.href}
                  {...proprietesLien(formule.action.href)}
                  className={cn(
                    "mt-8 flex items-center justify-center gap-2 rounded-sm px-5 py-3.5 text-[13px] font-semibold transition-colors",
                    fonce
                      ? "bg-or-500 text-white hover:bg-or-600"
                      : "border border-club-950/25 text-club-950 hover:bg-sable-50",
                  )}
                >
                  {formule.action.label} <span aria-hidden="true">→</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center text-[13px] text-encre/55">
          <span>{extras.join(" · ")}</span>
          <LienFleche href="/tarifs" className="text-[13px]">
            {tr("Tous les tarifs et abonnements")}
          </LienFleche>
        </p>
      </Container>
    </section>
  );
}
