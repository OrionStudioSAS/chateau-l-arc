"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { deposerFichier } from "@/app/(admin)/admin/(tableau-de-bord)/blog/actions";
import { ajouterMedias, modifierMedia, supprimerMedia } from "@/app/(admin)/admin/(tableau-de-bord)/mediatheque/actions";
import { Champ, classeChamp } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { Fenetre } from "@/components/admin/mediatheque/fenetre";
import { ChampRecherche, GrilleMedias, VisuelMedia } from "@/components/admin/mediatheque/grille";
import { useMessage } from "@/components/admin/message";
import { reduireImage } from "@/lib/admin/navigateur";
import { cn } from "@/lib/cn";
import { ACCEPT_FICHIERS, extensionAcceptee, poidsFichier, TAILLE_MAX_FICHIER, TYPES_FICHIERS } from "@/lib/contenu/types-fichiers";
import {
  CATEGORIE_AJOUTS,
  correspond,
  extensionMedia,
  LONGUEUR_MAX_ALT,
  LONGUEUR_MAX_NOM,
  nomLisible,
  TAILLE_LOT,
  type AjoutMedia,
  type Media,
  type TypeMedia,
} from "@/lib/medias";

const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const COUPURE = "La connexion a été interrompue. Réessayez.";

type Onglet = "tous" | TypeMedia;
type Usage = "" | "utilise" | "libre";

/** Prépare et dépose un fichier, sans rien publier : images réduites à 2400 px, avec leur vignette. */
async function deposer(fichier: File): Promise<AjoutMedia> {
  const envoyer = async (piece: File) => {
    const donnees = new FormData();
    donnees.set("fichier", piece);
    const resultat = await deposerFichier(donnees).catch(() => ({ ok: false as const, message: COUPURE }));
    if (!resultat.ok) throw new Error(resultat.message);
    return resultat;
  };

  const extension = extensionAcceptee(fichier.name);
  if (!extension) {
    throw new Error(
      fichier.type.startsWith("video/")
        ? "les vidéos se publient sur YouTube, puis leur lien se colle dans Pages."
        : "format non accepté. Choisissez un JPEG, PNG, WebP, PDF, Word ou Excel.",
    );
  }
  const nom = nomLisible(fichier.name);

  if (!TYPES_FICHIERS[extension].mime.startsWith("image/")) {
    if (fichier.size > TAILLE_MAX_FICHIER) throw new Error(`pèse ${poidsFichier(fichier.size)}, la limite est de 4 Mo.`);
    return { nom, ...(await envoyer(fichier)), image: null };
  }

  const [grande, petite] = await Promise.all([
    reduireImage(fichier, 2400, 2400, { transparence: true }),
    reduireImage(fichier, 480, 480, { transparence: true }),
  ]).catch(() => {
    throw new Error("image illisible. Essayez un JPEG ou un PNG.");
  });
  if (grande.fichier.size > TAILLE_MAX_FICHIER) throw new Error("encore trop lourde une fois réduite (4 Mo au plus).");
  const envoi = await envoyer(grande.fichier);
  const vignette = await envoyer(petite.fichier);
  return { nom, ...envoi, image: { vignette, largeur: grande.largeur, hauteur: grande.hauteur } };
}

/** Fiche d'un média : aperçu, utilisations, nom et description pour un fichier ajouté. */
function FicheMedia({
  media,
  onFermer,
  onTermine,
}: {
  media: Media;
  onFermer: () => void;
  onTermine: (message: string) => void;
}) {
  const titre = useId();
  const [nom, setNom] = useState(media.nom);
  const [alt, setAlt] = useState(media.alt);
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [enCours, demarrer] = useTransition();
  const modifie = !media.protege && (nom !== media.nom || alt !== media.alt);
  const image = media.type === "image";

  const fermer = () => {
    if (enCours) return;
    if (!modifie || window.confirm("Fermer sans enregistrer vos modifications ?")) onFermer();
  };

  const executer = (action: () => Promise<{ ok: boolean; message: string }>) =>
    demarrer(async () => {
      setErreur(null);
      const resultat = await action().catch(() => ({ ok: false, message: COUPURE }));
      if (resultat.ok) onTermine(resultat.message);
      else setErreur(resultat.message);
    });

  // Adresse complète : un lien collé dans un article marche aussi sur la version anglaise.
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(new URL(media.src, window.location.origin).href);
      setCopie(true);
      window.setTimeout(() => setCopie(false), 2000);
    } catch {
      setErreur("La copie n'a pas fonctionné dans ce navigateur.");
    }
  };

  const details = [
    media.type === "video" ? "Vidéo YouTube" : extensionMedia(media),
    media.w && media.h ? `${media.w} × ${media.h} px` : null,
    media.poids ? poidsFichier(media.poids) : null,
  ].filter(Boolean);

  return (
    <Fenetre titre={titre} onFermer={fermer} className="max-w-[860px]">
      <form
        className="flex min-h-0 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (modifie && !enCours) executer(() => modifierMedia(media.id, { nom, alt }));
        }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titre} className="truncate text-[18px] font-semibold">{media.nom}</h2>
            <p className="mt-0.5 text-[13px] text-neutral-500">{details.join(" · ")}</p>
          </div>
          <button type="button" aria-label="Fermer" onClick={fermer} className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100">
            <IconeAdmin nom="fermer" className="size-4" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <a
              href={media.src}
              target="_blank"
              rel="noopener"
              aria-label={`Ouvrir ${media.nom} dans un nouvel onglet`}
              className="block aspect-[4/3] overflow-hidden rounded-lg border border-neutral-200 outline-none focus-visible:ring-2 focus-visible:ring-club-600/40"
            >
              <VisuelMedia media={media} grand />
            </a>
          </div>

          <div className="space-y-5 text-[14px]">
            <div className="text-[13px] text-neutral-600">
              <p className="font-medium text-neutral-900">{media.categorie}</p>
              <p className="mt-0.5">
                {media.ajoute
                  ? `Ajouté le ${jour.format(new Date(media.ajoute))}.`
                  : media.type === "video"
                    ? "Se remplace dans Pages, en collant un autre lien YouTube."
                    : "Fichier du site, protégé : il se remplace là où il est utilisé."}
              </p>
            </div>

            {media.protege ? null : (
              <>
                <Champ libelle="Nom" requis>
                  {(id) => <input id={id} value={nom} maxLength={LONGUEUR_MAX_NOM} onChange={(e) => setNom(e.target.value)} className={classeChamp} />}
                </Champ>
                {image ? (
                  <Champ libelle="Description de l'image" aide="Lue par les lecteurs d'écran et par Google. Reprise quand vous choisissez l'image dans un article ou une actualité.">
                    {(id) => (
                      <textarea
                        id={id}
                        rows={3}
                        value={alt}
                        maxLength={LONGUEUR_MAX_ALT}
                        onChange={(e) => setAlt(e.target.value)}
                        placeholder="Le green du 7 au lever du jour, Sainte-Victoire en fond"
                        className={classeChamp}
                      />
                    )}
                  </Champ>
                ) : null}
              </>
            )}

            <div>
              <h3 className="text-[13px] font-medium text-neutral-700">
                {media.usages.length ? `Utilisé à ${media.usages.length} endroit${media.usages.length > 1 ? "s" : ""}` : "Utilisation"}
              </h3>
              {media.usages.length ? (
                <ul className="mt-1.5 max-h-40 space-y-1 overflow-y-auto text-[13px] text-neutral-600">
                  {media.usages.map((usage) => (
                    <li key={usage}>{usage}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[13px] text-neutral-500">
                  Aucune page détectée.
                  {!media.protege && image ? " Une image reprise dans une page y est copiée : supprimer celle-ci ne l'enlève pas du site." : ""}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copier} className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50">
                <IconeAdmin nom={copie ? "coche" : "copie"} className="size-3.5" />
                <span aria-live="polite">{copie ? "Lien copié" : "Copier le lien"}</span>
              </button>
              {media.type === "video" ? (
                <Link href="/admin/pages" className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50">
                  <IconeAdmin nom="crayon" className="size-3.5" />
                  Ouvrir Pages
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {erreur ? <p role="alert" className="border-t border-red-100 bg-red-50 px-5 py-2.5 text-[13px] text-red-700">{erreur}</p> : null}

        {media.protege ? null : (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3">
            {media.usages.length ? (
              <p className="text-[13px] text-neutral-500">Utilisé sur le site : suppression impossible.</p>
            ) : (
              <button
                type="button"
                disabled={enCours}
                onClick={() => {
                  if (window.confirm(`Supprimer « ${media.nom} » de la médiathèque ?`)) executer(() => supprimerMedia(media.id));
                }}
                className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[14px] text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <IconeAdmin nom="corbeille" className="size-4" />
                Supprimer
              </button>
            )}
            {modifie ? (
              <button type="submit" disabled={enCours || !nom.trim()} className="rounded-lg bg-club-950 px-3.5 py-2 text-[14px] font-medium text-white hover:bg-club-800 disabled:opacity-50">
                {enCours ? "Enregistrement…" : "Enregistrer"}
              </button>
            ) : null}
          </footer>
        )}
      </form>
    </Fenetre>
  );
}

const classeFiltre =
  "min-w-0 flex-1 rounded-lg sm:flex-none border border-neutral-200 bg-white px-2.5 py-1.5 text-[14px] text-neutral-800 outline-none focus:border-club-600 focus:ring-2 focus:ring-club-600/15";

/** Écran « Médiathèque » : médias du site et fichiers ajoutés, avec recherche, filtres et ajout. */
export function MediathequeAdmin({ medias }: { medias: Media[] }) {
  const router = useRouter();
  const [onglet, setOnglet] = useState<Onglet>("tous");
  const [categorie, setCategorie] = useState("");
  const [usage, setUsage] = useState<Usage>("");
  const [recherche, setRecherche] = useState("");
  const [ouvert, setOuvert] = useState<Media | null>(null);
  const [progression, setProgression] = useState<string | null>(null);
  const [refus, setRefus] = useState<string[]>([]);
  const [survol, setSurvol] = useState(false);
  const { message, afficher } = useMessage();
  const choix = useRef<HTMLInputElement>(null);
  const occupe = progression !== null;

  // Quitter la page pendant un envoi perdrait les fichiers restants.
  useEffect(() => {
    if (!occupe) return;
    const prevenir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", prevenir);
    return () => window.removeEventListener("beforeunload", prevenir);
  }, [occupe]);

  const ajouter = async (fichiers: File[]) => {
    if (occupe || fichiers.length === 0) return;
    const refuses: string[] = [];
    let ajoutes = 0;
    setRefus([]);
    setProgression("Préparation…");
    for (let debut = 0; debut < fichiers.length; debut += TAILLE_LOT) {
      const lot: AjoutMedia[] = [];
      const noms: string[] = [];
      for (const [i, fichier] of fichiers.slice(debut, debut + TAILLE_LOT).entries()) {
        setProgression(`Envoi ${debut + i + 1} sur ${fichiers.length}…`);
        try {
          lot.push(await deposer(fichier));
          noms.push(fichier.name);
        } catch (erreur) {
          const motif = (erreur as Error).message;
          refuses.push(motif.includes(fichier.name) ? motif : `${fichier.name} : ${motif}`);
        }
      }
      if (lot.length === 0) continue;
      setProgression("Enregistrement…");
      const resultat = await ajouterMedias(lot).catch(() => ({ ok: false, message: COUPURE }));
      if (resultat.ok) ajoutes += lot.length;
      else refuses.push(`${noms.join(", ")} : ${resultat.message}`);
    }
    setProgression(null);
    setRefus(refuses);
    if (ajoutes) {
      afficher(true, ajoutes > 1 ? `${ajoutes} fichiers ajoutés.` : "Fichier ajouté.");
      setOnglet("tous");
      setCategorie("");
      setUsage("");
      setRecherche("");
      router.refresh();
    }
  };

  const filtres = medias.filter(
    (m) =>
      (!categorie || m.categorie === categorie) &&
      (!usage || (usage === "utilise") === m.usages.length > 0) &&
      correspond(m, recherche),
  );
  const visibles = filtres.filter((m) => onglet === "tous" || m.type === onglet);
  const nombre = (type: TypeMedia) => filtres.filter((m) => m.type === type).length;
  const onglets: { cle: Onglet; libelle: string; nombre: number }[] = [
    { cle: "tous", libelle: "Tous", nombre: filtres.length },
    { cle: "image", libelle: "Images", nombre: nombre("image") },
    { cle: "document", libelle: "Documents", nombre: nombre("document") },
    { cle: "video", libelle: "Vidéos", nombre: nombre("video") },
  ];
  const categories = [...new Set([CATEGORIE_AJOUTS, ...medias.map((m) => m.categorie)])];

  return (
    <div
      className="relative"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSurvol(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setSurvol(false);
        void ajouter([...e.dataTransfer.files]);
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-neutral-900">Médiathèque</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-neutral-500">
            Retrouvez les images, documents et vidéos du site, et ajoutez les vôtres pour les reprendre dans vos pages et articles.
            Tout fichier ajouté est public.
          </p>
        </div>
        <input
          ref={choix}
          type="file"
          multiple
          accept={ACCEPT_FICHIERS}
          className="sr-only"
          tabIndex={-1}
          aria-label="Fichiers à ajouter"
          onChange={(e) => {
            const fichiers = [...(e.target.files ?? [])];
            e.target.value = "";
            void ajouter(fichiers);
          }}
        />
        <button
          type="button"
          disabled={occupe}
          onClick={() => choix.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-club-950 px-3 py-2 text-[14px] font-medium text-white hover:bg-club-800 disabled:opacity-60"
        >
          <IconeAdmin nom="plus" className="size-4" />
          <span aria-live="polite">{progression ?? "Ajouter des fichiers"}</span>
        </button>
      </div>

      {refus.length ? (
        <div role="alert" className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-800">
          <div className="min-w-0">
            <p className="font-medium">{refus.length > 1 ? `${refus.length} envois ont été refusés` : "Un envoi a été refusé"}</p>
            <ul className="mt-1 space-y-0.5 break-words text-[13px]">
              {refus.map((ligne) => (
                <li key={ligne}>{ligne}</li>
              ))}
            </ul>
          </div>
          <button type="button" aria-label="Masquer" onClick={() => setRefus([])} className="rounded-md p-1 hover:bg-red-100">
            <IconeAdmin nom="fermer" className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="mt-6 border-b border-neutral-200">
        <nav aria-label="Filtrer par type" className="-mb-px flex gap-5 overflow-x-auto">
          {onglets.map((o) => (
            <button
              key={o.cle}
              type="button"
              aria-current={onglet === o.cle ? "page" : undefined}
              onClick={() => setOnglet(o.cle)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-[14px] transition-colors",
                onglet === o.cle ? "border-neutral-900 font-medium text-neutral-900" : "border-transparent text-neutral-500 hover:text-neutral-800",
              )}
            >
              {o.libelle}
              <span className={cn("text-[13px] tabular-nums", onglet === o.cle ? "text-neutral-500" : "text-neutral-400")}>{o.nombre}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <ChampRecherche valeur={recherche} onChange={setRecherche} className="w-full sm:w-auto sm:min-w-64 sm:flex-1" />
        <select aria-label="Catégorie" value={categorie} onChange={(e) => setCategorie(e.target.value)} className={classeFiltre}>
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Utilisation" value={usage} onChange={(e) => setUsage(e.target.value as Usage)} className={classeFiltre}>
          <option value="">Toutes les utilisations</option>
          <option value="utilise">Utilisés sur le site</option>
          <option value="libre">Sans page détectée</option>
        </select>
      </div>

      {visibles.length ? (
        <GrilleMedias medias={visibles} onOuvrir={setOuvert} className="mt-5" />
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-neutral-300 px-5 py-14 text-center text-[14px] text-neutral-500">
          {categorie === CATEGORIE_AJOUTS && !recherche && !usage && onglet === "tous"
            ? "Aucun ajout pour l'instant. Glissez vos fichiers ici, ou cliquez sur « Ajouter des fichiers »."
            : "Aucun fichier ne correspond à ces filtres."}
        </div>
      )}

      {survol ? (
        <div className="pointer-events-none absolute -inset-3 z-10 flex items-start justify-center rounded-2xl border-2 border-dashed border-club-600 bg-white/85 pt-40">
          <p className="rounded-lg bg-club-950 px-4 py-2 text-[14px] font-medium text-white">Déposez vos fichiers pour les ajouter</p>
        </div>
      ) : null}

      {ouvert ? (
        <FicheMedia
          key={ouvert.id}
          media={ouvert}
          onFermer={() => setOuvert(null)}
          onTermine={(texte) => {
            setOuvert(null);
            afficher(true, texte);
            router.refresh();
          }}
        />
      ) : null}
      {message}
    </div>
  );
}
