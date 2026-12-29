"use client";

import { Champ, classeChamp } from "@/components/admin/competitions/champs";
import { ZoneAuto } from "@/components/admin/blog/champs-bloc";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { site } from "@/config/site";
import { controlesGoogle, DESCRIPTION_GOOGLE_MAX, TITRE_GOOGLE_MAX, type BrouillonArticle } from "@/lib/admin/brouillon-article";
import { slugifier } from "@/lib/admin/formulaire-competition";
import { cn } from "@/lib/cn";
import { titreAvecMarque } from "@/lib/titre-google";

export function Compteur({ valeur, max }: { valeur: number; max: number }) {
  return (
    <span className={cn("mt-1 block text-right text-[12px] tabular-nums", valeur > max ? "font-medium text-amber-700" : "text-neutral-400")}>
      {valeur} / {max}
    </span>
  );
}

/** Onglet « Google » de l'éditeur : résultat tel qu'il s'affichera, adresse et vérifications. */
export function PanneauGoogle({
  b,
  maj,
  categorie,
  adresseFigee,
}: {
  b: BrouillonArticle;
  maj: (champs: Partial<BrouillonArticle>) => void;
  /** Adresse de la catégorie (« debuter-le-golf »). */
  categorie: string;
  /** Vrai une fois l'article paru : l'adresse ne change plus. */
  adresseFigee: boolean;
}) {
  const { score, controles } = controlesGoogle(b);
  const slug = b.slug || slugifier(b.titre);
  const titre = b.titreGoogle.trim() || b.titre.trim() || "Titre de l'article";
  const description = b.descriptionGoogle.trim() || b.chapo.trim() || "L'introduction de l'article s'affichera ici.";
  const reussis = controles.filter((c) => c.ok).length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[14px] font-medium text-neutral-900">
          {reussis === controles.length ? "Tout est prêt pour Google" : `${reussis} vérifications réussies sur ${controles.length}`}
        </p>
        <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <div
            className={cn("h-full rounded-full transition-[width]", score >= 80 ? "bg-emerald-600" : score >= 55 ? "bg-amber-500" : "bg-red-500")}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <Champ libelle="Expression visée" aide="Les mots que taperait un lecteur : « débuter le golf Aix-en-Provence ».">
        {(id) => (
          <input id={id} value={b.motCle} onChange={(e) => maj({ motCle: e.target.value })} maxLength={80} className={classeChamp} />
        )}
      </Champ>

      <div>
        <p className="mb-1.5 text-[13px] font-medium text-neutral-700">Aperçu dans Google</p>
        <div className="rounded-lg border border-neutral-200 p-3">
          <p className="truncate text-[12px] text-neutral-500">
            {new URL(site.url).host} › journal › {categorie}
          </p>
          <p className="mt-1 line-clamp-2 text-[16px] leading-snug text-[#1a0dab]">
            {titreAvecMarque(titre)}
          </p>
          <p className="mt-1 line-clamp-3 text-[13px] leading-normal text-neutral-600">{description}</p>
        </div>
      </div>

      <Champ libelle="Titre dans Google" facultatif>
        {(id) => (
          <>
            <input
              id={id}
              value={b.titreGoogle}
              onChange={(e) => maj({ titreGoogle: e.target.value })}
              maxLength={100}
              placeholder={b.titre}
              className={classeChamp}
            />
            <Compteur valeur={(b.titreGoogle || b.titre).trim().length} max={TITRE_GOOGLE_MAX} />
          </>
        )}
      </Champ>

      <Champ libelle="Description dans Google" facultatif>
        {(id) => (
          <>
            <ZoneAuto
              id={id}
              valeur={b.descriptionGoogle}
              onChange={(descriptionGoogle) => maj({ descriptionGoogle })}
              maxLength={DESCRIPTION_GOOGLE_MAX + 100}
              placeholder={b.chapo}
              className={cn(classeChamp, "min-h-20 leading-relaxed")}
            />
            <Compteur valeur={(b.descriptionGoogle || b.chapo).trim().length} max={DESCRIPTION_GOOGLE_MAX} />
          </>
        )}
      </Champ>

      <Champ
        libelle="Adresse de la page"
        aide={adresseFigee ? "L'article est paru : son adresse ne change plus, pour que les liens partagés restent bons." : "Reprise du titre si vous la laissez vide."}
      >
        {(id) => (
          <input
            id={id}
            value={b.slug}
            onChange={(e) => maj({ slug: e.target.value })}
            onBlur={(e) => maj({ slug: slugifier(e.target.value) })}
            readOnly={adresseFigee}
            maxLength={80}
            placeholder={slug}
            className={cn(classeChamp, "font-mono text-[13px] read-only:bg-neutral-50 read-only:text-neutral-500")}
          />
        )}
      </Champ>

      <div>
        <p className="text-[13px] font-medium text-neutral-700">Vérifications</p>
        <ul className="mt-2 space-y-2">
          {controles.map((c) => (
            <li key={c.texte} className="flex gap-2 text-[13px] leading-snug text-neutral-800">
              <IconeAdmin nom={c.ok ? "coche" : "info"} className={cn("mt-px size-4", c.ok ? "text-emerald-600" : "text-amber-600")} />
              <span>
                <span className="sr-only">{c.ok ? "Réussi : " : "À revoir : "}</span>
                {c.texte}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
