"use client";

import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/cn";

type Contenu = { ok: boolean; texte: string };

/** Message à montrer par l'écran suivant (l'article supprimé, la liste l'annonce). */
let enAttente: Contenu | null = null;
export const annoncerEnsuite = (texte: string) => {
  enAttente = { ok: true, texte };
};

/** Confirmation ou erreur affichée quatre secondes en bas de l'écran. */
export function useMessage() {
  const [message, setMessage] = useState<Contenu | null>(null);

  useEffect(() => {
    if (!enAttente) return;
    const recu = enAttente;
    enAttente = null;
    const minuteur = window.setTimeout(() => setMessage(recu), 0);
    return () => window.clearTimeout(minuteur);
  }, []);

  useEffect(() => {
    if (!message) return;
    const minuteur = window.setTimeout(() => setMessage(null), message.ok ? 4000 : 8000);
    return () => window.clearTimeout(minuteur);
  }, [message]);

  const afficher = useCallback((ok: boolean, texte: string) => setMessage({ ok, texte }), []);
  const element = message ? (
    <p
      role={message.ok ? "status" : "alert"}
      className={cn(
        "fixed bottom-4 left-1/2 z-[70] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg px-4 py-2.5 text-[14px] text-white shadow-lg lg:left-[calc(50%+var(--menu-bord)/2)]",
        message.ok ? "bg-club-800" : "bg-red-700",
      )}
    >
      {message.texte}
    </p>
  ) : null;
  return { message: element, afficher };
}
