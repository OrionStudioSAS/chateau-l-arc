"use client";

import { createContext, use, useState } from "react";

/** Menu replié sur ses pictogrammes (grand écran), et de quoi le changer. */
const Menu = createContext<{ replie: boolean; changer: (replie: boolean) => void }>({ replie: false, changer: () => {} });
export const useMenu = () => use(Menu);

/** Retenu un an sur ce navigateur ; lu par le serveur, le menu s'affiche tout de suite dans le bon état. */
function retenir(replie: boolean) {
  document.cookie = `menu_admin=${replie ? "replie" : "deplie"}; path=/admin; max-age=31536000; samesite=lax`;
}

/**
 * Cadre du back-office : barre latérale à gauche, page à droite. `--menu-bord`
 * (bord droit du menu) place les éléments fixes, comme l'éditeur de pages et les
 * barres « Publier ». Dans la barre, `group-data-replie/menu:` vise l'état replié ;
 * le tiroir mobile, hors de ce groupe, reste toujours déplié.
 */
export function CadreAdmin({ initial, barre, children }: { initial: boolean; barre: React.ReactNode; children: React.ReactNode }) {
  const [replie, setReplie] = useState(initial);
  const [bulle, setBulle] = useState<{ texte: string; haut: number } | null>(null);

  const changer = (valeur: boolean) => {
    setReplie(valeur);
    setBulle(null);
    retenir(valeur);
  };

  /** Menu replié : le nom de la rubrique survolée ou visée au clavier s'affiche à côté. */
  const montrer = (cible: EventTarget) => {
    const element = replie ? (cible as HTMLElement).closest<HTMLElement>("[data-bulle]") : null;
    if (!element) return setBulle(null);
    const { top, height } = element.getBoundingClientRect();
    setBulle({ texte: element.dataset.bulle!, haut: top + height / 2 });
  };

  return (
    <Menu value={{ replie, changer }}>
      <div
        style={{ "--menu-bord": replie ? "76px" : "248px" } as React.CSSProperties}
        className="min-h-screen bg-[#f4f4f1] lg:flex lg:gap-2 lg:p-2"
      >
        <aside
          data-replie={replie || undefined}
          onMouseOver={(e) => montrer(e.target)}
          onFocus={(e) => montrer(e.target)}
          onMouseLeave={() => setBulle(null)}
          onBlur={() => setBulle(null)}
          onScroll={() => setBulle(null)}
          className="group/menu sticky top-2 z-30 hidden h-[calc(100vh-1rem)] w-[calc(var(--menu-bord)-16px)] shrink-0 overflow-y-auto px-1.5 py-2 [scrollbar-width:none] lg:block"
        >
          {barre}
          {replie && bulle ? (
            <span
              aria-hidden="true"
              style={{ top: bulle.haut }}
              className="pointer-events-none fixed left-[var(--menu-bord)] -translate-y-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2.5 py-1.5 text-[13px] font-medium text-white shadow-lg"
            >
              {bulle.texte}
            </span>
          ) : null}
        </aside>
        {children}
      </div>
    </Menu>
  );
}
