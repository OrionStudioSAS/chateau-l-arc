import { cn } from "@/lib/cn";

export type Ton = "vert" | "bleu" | "gris" | "ambre";

const tons: Record<Ton, string> = {
  vert: "bg-emerald-50 text-emerald-700 [&>i]:bg-emerald-500",
  bleu: "bg-blue-50 text-blue-700 [&>i]:bg-blue-500",
  gris: "bg-neutral-100 text-neutral-600 [&>i]:bg-neutral-400",
  ambre: "bg-amber-50 text-amber-800 [&>i]:bg-amber-500",
};

/** État d'une ligne (publiée, brouillon…) : point de couleur et libellé. */
export function Pastille({ libelle, ton }: { libelle: string; ton: Ton }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[13px] font-medium", tons[ton])}>
      <i aria-hidden="true" className="size-1.5 rounded-full" />
      {libelle}
    </span>
  );
}
