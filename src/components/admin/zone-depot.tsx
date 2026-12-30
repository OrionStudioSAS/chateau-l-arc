"use client";

import { useState } from "react";

import { IconeAdmin, type NomIconeAdmin } from "@/components/admin/icone-admin";
import { BoutonMediatheque } from "@/components/admin/mediatheque/choix";
import { cn } from "@/lib/cn";

/**
 * Emplacement d'un fichier : clic ou glisser-déposer tant qu'il est vide, puis
 * fiche du fichier choisi avec « Remplacer » et « Retirer ».
 */
export function ZoneDepot({
  id,
  accept,
  icone,
  invite,
  formats,
  mediatheque,
  fichier,
  onChoisir,
  onRetirer,
}: {
  id: string;
  accept: string;
  icone: NomIconeAdmin;
  /** Texte de l'emplacement vide (« Ajouter une image »). */
  invite: string;
  formats: string;
  /** Ce que propose le bouton « Médiathèque ». */
  mediatheque: "image" | "document";
  /** Fichier en place : vignette ou étiquette de format, nom et détail. */
  fichier: { vignette: React.ReactNode; nom: string; detail: string } | null;
  /** `alt` : description d'une image reprise de la médiathèque. */
  onChoisir: (fichier: File, alt?: string) => void;
  onRetirer: () => void;
}) {
  const [survol, setSurvol] = useState(false);

  return (
    <div
      className="relative"
      onDragOver={(e) => {
        e.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSurvol(false);
        const depose = e.dataTransfer.files[0];
        if (depose) onChoisir(depose);
      }}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="peer sr-only"
        onChange={(e) => {
          const choisi = e.target.files?.[0];
          // Vidé : le même fichier peut être choisi de nouveau après un retrait.
          e.target.value = "";
          if (choisi) onChoisir(choisi);
        }}
      />
      {fichier ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border p-2.5 peer-focus-visible:ring-2 peer-focus-visible:ring-club-600/30",
            survol ? "border-club-600 bg-club-600/5" : "border-neutral-200 bg-neutral-50",
          )}
        >
          {fichier.vignette}
          <div className="min-w-24 flex-1">
            <p className="truncate text-[14px] font-medium text-neutral-900">{fichier.nom}</p>
            <p className="truncate text-[12px] text-neutral-500">{fichier.detail}</p>
          </div>
          <label htmlFor={id} className="cursor-pointer rounded-md px-2.5 py-1.5 text-[14px] text-neutral-700 hover:bg-neutral-200/60">
            Remplacer
          </label>
          <button
            type="button"
            aria-label={`Retirer ${fichier.nom}`}
            onClick={onRetirer}
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-200/60"
          >
            <IconeAdmin nom="fermer" className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-center text-[14px] text-neutral-600 peer-focus-visible:ring-2 peer-focus-visible:ring-club-600/30",
            survol ? "border-club-600 bg-club-600/5" : "border-neutral-300 hover:bg-neutral-50",
          )}
        >
          <IconeAdmin nom={icone} className="size-5 text-neutral-400" />
          {invite}
          <span className="text-[12px] text-neutral-500">{formats}</span>
        </label>
      )}
      <BoutonMediatheque type={mediatheque} onChoisir={onChoisir} className="-ml-1 mt-1" />
    </div>
  );
}
