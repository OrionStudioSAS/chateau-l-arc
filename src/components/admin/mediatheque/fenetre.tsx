"use client";

import { useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/cn";

/**
 * Fenêtre modale native : le clavier y reste enfermé, et le bouton d'origine
 * retrouve le focus à la fermeture. Elle peut s'ouvrir par-dessus un éditeur :
 * ses touches ne lui parviennent pas (Échap ne ferme qu'elle).
 */
export function Fenetre({
  titre,
  onFermer,
  className,
  children,
}: {
  /** Identifiant du titre (aria-labelledby). */
  titre: string;
  /** Échap ou clic à côté : à l'appelant de fermer, ou de demander confirmation. */
  onFermer: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const fenetre = useRef<HTMLDialogElement>(null);

  // Avant l'affichage, et fermée avant d'être retirée de la page : le focus revient au bouton d'origine.
  useLayoutEffect(() => {
    const element = fenetre.current;
    if (!element) return;
    // Écouteur natif : ceux des éditeurs sont posés sur `document`, que React partage.
    const retenir = (e: KeyboardEvent) => e.stopPropagation();
    element.addEventListener("keydown", retenir);
    const precedent = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.removeEventListener("keydown", retenir);
      document.documentElement.style.overflow = precedent;
      element.close();
    };
  }, []);

  return (
    <dialog
      ref={fenetre}
      aria-labelledby={titre}
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFermer();
      }}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl bg-white text-left text-neutral-900 shadow-2xl backdrop:bg-neutral-900/40 open:flex",
        className,
      )}
    >
      {children}
    </dialog>
  );
}
