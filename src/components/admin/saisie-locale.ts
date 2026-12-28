"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Garde une saisie en cours dans ce navigateur, une seconde après la dernière
 * frappe, et la rend au retour (onglet fermé, page rechargée…). `depuisLe` :
 * date de la version en ligne ; une saisie plus ancienne qu'elle est oubliée.
 */
export function useSaisieLocale<T>({
  cle,
  valeur,
  reprendre,
  depuisLe,
}: {
  /** Null : rien n'est gardé (copie d'une fiche). */
  cle: string | null;
  valeur: T;
  reprendre: (gardee: T) => void;
  depuisLe: number;
}) {
  const [date, setDate] = useState<number | null>(null);
  const [retrouvee, setRetrouvee] = useState(false);
  const reference = useRef(valeur);

  useEffect(() => {
    if (!cle) return;
    try {
      const garde = JSON.parse(window.localStorage.getItem(cle) ?? "null");
      if (!garde?.donnees) return;
      if (garde.date < depuisLe) return window.localStorage.removeItem(cle);
      reference.current = garde.donnees;
      reprendre(garde.donnees);
      // Lecture unique au montage, après l'hydratation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDate(garde.date);
      setRetrouvee(true);
    } catch {
      // Stockage indisponible : on repart de la version enregistrée.
    }
    // Au montage seulement : l'éditeur est recréé pour chaque fiche.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cle || reference.current === valeur) return;
    const minuteur = window.setTimeout(() => {
      try {
        const maintenant = Date.now();
        window.localStorage.setItem(cle, JSON.stringify({ donnees: valeur, date: maintenant }));
        reference.current = valeur;
        setDate(maintenant);
      } catch {
        // Voir plus haut.
      }
    }, 1000);
    return () => window.clearTimeout(minuteur);
  }, [cle, valeur]);

  /** `enregistree` : la valeur désormais en ligne, à ne pas garder une seconde fois. */
  const oublier = useCallback((enregistree?: T) => {
    if (enregistree) reference.current = enregistree;
    setDate(null);
    setRetrouvee(false);
    try {
      if (cle) window.localStorage.removeItem(cle);
    } catch {
      // Voir plus haut.
    }
  }, [cle]);

  return { date, retrouvee, oublier };
}
