"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/client";

type Section = { id: string; titre: string; ancre: string };

/** Sommaire de l'article : la section lue est marquée au fil du défilement. */
export function Sommaire({ sections }: { sections: Section[] }) {
  const { tr } = useI18n();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let demande = 0;
    const suivre = () => {
      demande = 0;
      const repere = window.innerHeight / 3;
      const passees = sections.filter(({ ancre }) => (document.getElementById(ancre)?.getBoundingClientRect().top ?? Infinity) <= repere);
      setActive(passees.at(-1)?.ancre ?? null);
    };
    const surDefilement = () => {
      if (!demande) demande = window.requestAnimationFrame(suivre);
    };
    surDefilement();
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => {
      window.removeEventListener("scroll", surDefilement);
      if (demande) window.cancelAnimationFrame(demande);
    };
  }, [sections]);

  return (
    <nav aria-label={tr("Sommaire")}>
      <ol className="space-y-1">
        {sections.map(({ ancre, titre }) => (
          <li key={ancre}>
            <a
              href={`#${ancre}`}
              aria-current={active === ancre ? "true" : undefined}
              className={cn(
                "block border-l-2 py-1.5 pl-3.5 text-[15px] leading-snug transition-colors",
                active === ancre ? "border-or-500 font-medium text-club-950" : "border-club-950/10 text-gris-500 hover:text-club-950",
              )}
            >
              {titre}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const lienPartage = "underline-offset-4 hover:text-club-950 hover:underline";

/** Partage par lien, réseaux ou e-mail, sans script d'un tiers. */
export function Partage({ url, titre }: { url: string; titre: string }) {
  const { tr } = useI18n();
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    if (!copie) return;
    const minuteur = window.setTimeout(() => setCopie(false), 2500);
    return () => window.clearTimeout(minuteur);
  }, [copie]);

  const adresse = encodeURIComponent(url);
  return (
    <ul aria-label={tr("Partager l'article")} className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-gris-500">
      <li>
        <button type="button" onClick={() => navigator.clipboard?.writeText(url).then(() => setCopie(true))} className={lienPartage}>
          <span aria-live="polite">{copie ? tr("Lien copié") : tr("Copier le lien")}</span>
        </button>
      </li>
      <li>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${adresse}`} target="_blank" rel="noopener noreferrer" className={lienPartage}>
          Facebook
        </a>
      </li>
      <li>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${adresse}`} target="_blank" rel="noopener noreferrer" className={lienPartage}>
          LinkedIn
        </a>
      </li>
      <li>
        <a href={`mailto:?subject=${encodeURIComponent(titre)}&body=${adresse}`} className={lienPartage}>
          {tr("E-mail")}
        </a>
      </li>
    </ul>
  );
}
