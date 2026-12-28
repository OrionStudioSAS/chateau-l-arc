"use client";

import { useEffect, useRef, useState } from "react";

import { IconeAdmin, type NomIconeAdmin } from "@/components/admin/icone-admin";
import { cn } from "@/lib/cn";

export type ActionMenu = { libelle: string; icone: NomIconeAdmin; onClick: () => void; danger?: boolean };

/** Menu « … » d'une ligne. */
export function MenuActions({ actions }: { actions: ActionMenu[] }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !zone.current?.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener("mousedown", fermer);
    document.addEventListener("keydown", fermer);
    return () => {
      document.removeEventListener("mousedown", fermer);
      document.removeEventListener("keydown", fermer);
    };
  }, [ouvert]);

  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        aria-label="Plus d'actions"
        aria-expanded={ouvert}
        onClick={() => setOuvert((v) => !v)}
        className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
      >
        <IconeAdmin nom="points" className="size-5" />
      </button>
      {ouvert ? (
        <ul className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
          {actions.map((action) => (
            <li key={action.libelle}>
              <button
                type="button"
                onClick={() => {
                  setOuvert(false);
                  action.onClick();
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[14px] hover:bg-neutral-100",
                  action.danger ? "text-red-700" : "text-neutral-800",
                )}
              >
                <IconeAdmin nom={action.icone} className="size-4 opacity-70" />
                {action.libelle}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
