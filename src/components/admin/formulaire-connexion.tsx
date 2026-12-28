"use client";

import { useActionState, useState } from "react";

import { seConnecter } from "@/app/(admin)/admin/actions";
import { IconeAdmin } from "@/components/admin/icone-admin";
import type { EtatConnexion } from "@/lib/auth-etats";

const champ =
  "h-11 w-full rounded-[10px] border border-neutral-200 bg-white pl-[38px] text-[16px] text-neutral-900 sm:text-[14px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] outline-none transition-colors placeholder:text-neutral-400 focus:border-club-800 focus:ring-3 focus:ring-club-800/10";
const picto = "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500";

export function FormulaireConnexion({ suite, lienOrion }: { suite: string; lienOrion: string }) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(seConnecter, { statut: "vide" });
  // Gardé après une erreur : React vide les champs d'un formulaire une fois l'action terminée.
  const [email, setEmail] = useState("");
  const [visible, setVisible] = useState(false);

  return (
    <form action={action}>
      <input type="hidden" name="suite" value={suite} />

      <label htmlFor="email" className="block text-[13px] font-medium text-neutral-600">
        Adresse email
      </label>
      <div className="relative mt-2">
        <IconeAdmin nom="courrier" className={picto} />
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${champ} pr-3`}
        />
      </div>

      <div className="mt-5 flex items-center justify-between gap-4 text-[13px] font-medium">
        <label htmlFor="motDePasse" className="text-neutral-600">
          Mot de passe
        </label>
        {/* Les mots de passe sont gérés par Orion Studio (variable ADMIN_COMPTES). */}
        <a
          href={lienOrion}
          target="_blank"
          rel="noopener"
          className="rounded-sm text-or-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-club-800"
        >
          Mot de passe oublié&nbsp;?
        </a>
      </div>
      <div className="relative mt-2">
        <IconeAdmin nom="cadenas" className={picto} />
        <input
          id="motDePasse"
          name="motDePasse"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
          aria-invalid={etat.statut === "erreur"}
          aria-describedby={etat.statut === "erreur" ? "erreur-connexion" : undefined}
          className={`${champ} pr-11`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-[10px] text-neutral-500 hover:text-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-club-800"
        >
          <IconeAdmin nom={visible ? "oeilBarre" : "oeil"} className="size-4" />
        </button>
      </div>

      {etat.statut === "erreur" ? (
        <p id="erreur-connexion" role="alert" className="mt-3 text-[13px] text-red-700">
          {etat.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={enCours}
        className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] bg-[#1d3b2a] text-[14px] font-semibold text-white shadow-[0_2px_4px_rgba(16,24,40,0.16)] transition-colors hover:bg-club-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-club-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {enCours ? "Connexion…" : "Se connecter"}
        <span aria-hidden="true" className="flex h-[18px] w-4 items-center justify-center rounded-[4px] bg-white text-[#1d3b2a]">
          <IconeAdmin nom="entree" className="size-2.5 stroke-[2.4]" />
        </span>
      </button>
    </form>
  );
}
