"use client";

import { IconeAdmin } from "@/components/admin/icone-admin";
import { cn } from "@/lib/cn";
import { extensionMedia, type Media } from "@/lib/medias";

/** Damier discret : un logo blanc détouré reste visible. */
const DAMIER =
  "bg-neutral-100 bg-[conic-gradient(#e7e7e4_25%,transparent_0_50%,#e7e7e4_0_75%,transparent_0)] bg-[length:16px_16px]";

export function VisuelMedia({ media, grand }: { media: Media; grand?: boolean }) {
  if (!media.vignette) {
    return (
      <span className="flex size-full flex-col items-center justify-center gap-1.5 bg-neutral-100 text-neutral-500">
        <IconeAdmin nom="page" className={grand ? "size-10" : "size-7"} />
        <span className="text-[12px] font-semibold">{extensionMedia(media)}</span>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={grand && media.type === "image" ? media.copie : media.vignette}
      alt=""
      loading={grand ? undefined : "lazy"}
      decoding="async"
      className={cn("size-full", media.type === "video" ? "object-cover" : `object-contain ${DAMIER}`)}
    />
  );
}

/** Recherche : même champ dans l'écran et dans la fenêtre de choix. */
export function ChampRecherche({ valeur, onChange, className }: { valeur: string; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <IconeAdmin nom="recherche" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      <input
        type="search"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nom, description, page…"
        aria-label="Rechercher un fichier"
        className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pl-9 pr-3 text-[14px] outline-none placeholder:text-neutral-400 focus:border-club-600 focus:ring-2 focus:ring-club-600/15"
      />
    </div>
  );
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

export function GrilleMedias({ medias, onOuvrir, className }: { medias: Media[]; onOuvrir: (media: Media) => void; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5", className)}>
      {medias.map((media) => (
        <li key={media.id}>
          <button
            type="button"
            onClick={() => onOuvrir(media)}
            className="group block w-full overflow-hidden rounded-xl border border-neutral-200 bg-white text-left outline-none transition-colors hover:border-neutral-400 focus-visible:border-club-600 focus-visible:ring-2 focus-visible:ring-club-600/30"
          >
            <span className="block aspect-[4/3] overflow-hidden border-b border-neutral-200">
              <VisuelMedia media={media} />
            </span>
            <span className="block px-3 py-2">
              <span className="block truncate text-[13px] font-medium text-neutral-900" title={media.nom}>
                {media.nom}
              </span>
              <span className="block truncate text-[12px] text-neutral-500">
                {media.categorie}
                {media.usages.length ? ` · ${pluriel(media.usages.length, "usage")}` : ""}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
