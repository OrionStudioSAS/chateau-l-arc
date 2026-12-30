"use client";

import { useEffect } from "react";

/**
 * Côté site, dans l'aperçu de l'éditeur visuel (?edit, dans une iframe) :
 * signale les zones modifiables, applique en direct les valeurs saisies,
 * met en évidence la zone active et neutralise la navigation.
 */
export function CmsBridge() {
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("edit")) return;
    if (window === window.parent) return;

    const zones = (path: string) =>
      document.querySelectorAll<HTMLElement>(`[data-cms-path="${CSS.escape(path)}"]`);

    // Zone demandée mais pas encore affichée (autre trou du parcours…).
    let enAttente: string | null = null;
    const activer = (path: string) => {
      document.querySelectorAll(".cms-active").forEach((el) => el.classList.remove("cms-active"));
      const cible = zones(path);
      cible.forEach((el) => el.classList.add("cms-active"));
      cible[0]?.scrollIntoView({ behavior: "smooth", block: "center" });
      enAttente = cible.length ? null : path;
    };

    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;

      if (e.data?.type === "cms:field-update") {
        zones(e.data.path).forEach((el) => {
          if (el.hasAttribute("data-cms-image")) {
            let img = el instanceof HTMLImageElement ? el : el.querySelector("img");
            // Zone sans image (photo facultative, initiales) : on en pose une.
            if (!img && e.data.value) {
              img = document.createElement("img");
              img.alt = "";
              Object.assign(img.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover" });
              el.appendChild(img);
            }
            if (img) {
              img.removeAttribute("srcset");
              img.style.visibility = e.data.value ? "" : "hidden";
              if (e.data.value) img.src = e.data.value;
            }
          } else {
            el.textContent = e.data.value || (el.dataset.cmsInvite ?? "");
          }
        });
      }

      if (e.data?.type === "cms:focus") activer(e.data.path);
    };

    // Aperçu : pas de navigation (liens, formulaires), seules les zones s'éditent.
    const bloquer = (e: Event) => {
      const cible = e.target as Element | null;
      if (cible?.closest("[data-cms-path]")) return;
      if (cible?.closest("a, button[type=submit], form")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("message", handleMessage);
    document.addEventListener("click", bloquer, true);
    document.addEventListener("submit", bloquer, true);

    const style = document.createElement("style");
    style.textContent = `
      [data-cms-path] {
        transition: outline 0.15s ease, box-shadow 0.15s ease;
        cursor: pointer !important;
      }
      [data-cms-path]:hover {
        outline: 2px solid rgba(184, 148, 79, 0.7);
        outline-offset: 4px;
        border-radius: 4px;
      }
      [data-cms-path].cms-active {
        outline: 2px solid rgb(184, 148, 79);
        outline-offset: 4px;
        box-shadow: 0 0 0 6px rgba(184, 148, 79, 0.18);
        border-radius: 4px;
      }
      [data-cms-image]:hover, [data-cms-image].cms-active { outline-offset: -3px; }
    `;
    document.head.appendChild(style);

    // Les zones reçoivent leur attribut juste après l'hydratation : on attend
    // un peu. Elles sont réannoncées quand la page change (formulaire de la
    // page Contact, confirmation…), pour que leurs champs apparaissent.
    let derniere = "";
    const annoncer = () => {
      if (enAttente) activer(enAttente);
      const chemins = [
        ...new Set([...document.querySelectorAll("[data-cms-path]")].map((el) => el.getAttribute("data-cms-path"))),
      ];
      const empreinte = chemins.join("|");
      if (empreinte === derniere) return;
      derniere = empreinte;
      window.parent.postMessage({ type: "cms:ready", chemins }, window.location.origin);
    };
    let annonce = window.setTimeout(annoncer, 400);
    const observateur = new MutationObserver(() => {
      window.clearTimeout(annonce);
      annonce = window.setTimeout(annoncer, 300);
    });
    observateur.observe(document.body, { childList: true, subtree: true });

    return () => {
      observateur.disconnect();
      window.clearTimeout(annonce);
      window.removeEventListener("message", handleMessage);
      document.removeEventListener("click", bloquer, true);
      document.removeEventListener("submit", bloquer, true);
      style.remove();
    };
  }, []);

  return null;
}
