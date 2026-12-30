"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { publierPage } from "@/app/(admin)/admin/(tableau-de-bord)/pages/actions";
import { BoutonMediatheque } from "@/components/admin/mediatheque/choix";
import { classeChamp } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import {
  ecartFormat,
  estChampVideo,
  FORMAT_VIDEO,
  formatImage,
  FORMATS_FICHIER_IMAGE,
  texteFormat,
  type FormatImage,
} from "@/config/formats-medias";
import { clesImage, erreurNombre, listesExtensibles, listesRepliables, type PageCms } from "@/config/pages-cms";
import { estImage, type ChampCms, type MiseAJourCms, type SectionCms } from "@/lib/cms/constantes";
import { cn } from "@/lib/cn";
import { identifiantYoutube } from "@/lib/youtube";

type Valeur = ChampCms["valeur"];
const PREFIXE_FICHIER = "fichier:";

/** Réduit une image à 2400 px de large au plus (JPEG) : envoi léger, rendu net. */
async function reduire(fichier: File): Promise<File> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, 2400 / image.width);
  const toile = document.createElement("canvas");
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  const dessin = toile.getContext("2d");
  if (dessin) {
    // Le JPEG n'a pas de transparence : sans ce fond blanc, un logo PNG détouré sortirait sur du noir.
    dessin.fillStyle = "#fff";
    dessin.fillRect(0, 0, toile.width, toile.height);
    dessin.drawImage(image, 0, 0, toile.width, toile.height);
  }
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Image illisible");
  return new File([blob], fichier.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** « Section.NOM » ou « Section.NOM.2.titre » → morceaux. */
function decouper(chemin: string) {
  const [section, nom, index, cle] = chemin.split(".");
  return { section, nom, index: index === undefined ? null : Number(index), cle: cle ?? null };
}

function ChampImage({
  valeur,
  apercu,
  onChoisir,
  onRetirer,
  entiere,
  format,
}: {
  valeur: string;
  apercu: string;
  onChoisir: (fichier: File) => void;
  /** Image facultative : « Retirer » la vide. */
  onRetirer?: () => void;
  /** Logo : montré en entier plutôt que recadré. */
  entiere?: boolean;
  /** Format conseillé, rappelé sous l'image. */
  format?: FormatImage;
}) {
  const champ = useRef<HTMLInputElement>(null);
  // Dimensions lues sur l'image affichée ; `src` évite de garder celles de la précédente.
  const [lue, setLue] = useState<{ src: string; largeur: number; hauteur: number } | null>(null);
  const dimensions = valeur && lue?.src === apercu ? lue : null;
  const nouvelle = valeur.startsWith(PREFIXE_FICHIER);
  const ecart = nouvelle && dimensions && format ? ecartFormat(dimensions, format) : null;
  return (
    <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
      <div className="flex items-center gap-3">
        {valeur ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={apercu}
            alt=""
            onLoad={(e) => setLue({ src: apercu, largeur: e.currentTarget.naturalWidth, hauteur: e.currentTarget.naturalHeight })}
            className={cn("h-12 w-16 rounded", entiere ? "bg-white object-contain" : "object-cover")}
          />
        ) : (
          <span className="flex h-12 w-16 items-center justify-center rounded bg-neutral-200/70 text-neutral-400">
            <IconeAdmin nom="image" className="size-4" />
          </span>
        )}
        <div className="min-w-0 flex-1 text-[12px] text-neutral-500">
          <p className="truncate">{!valeur ? "Aucune image" : nouvelle ? "Nouvelle image" : valeur.split("/").pop()}</p>
          {dimensions ? <p>{dimensions.largeur} × {dimensions.hauteur} px</p> : null}
        </div>
        {valeur && onRetirer ? (
          <button type="button" onClick={onRetirer} className="rounded-md px-2 py-1.5 text-[13px] text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800">
            Retirer
          </button>
        ) : null}
        <input
          ref={champ}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Choisir une image"
          onChange={(e) => {
            const fichier = e.target.files?.[0];
            if (fichier) onChoisir(fichier);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => champ.current?.click()} className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-200/60">
          {valeur ? "Remplacer" : "Ajouter"}
        </button>
      </div>
      <BoutonMediatheque onChoisir={onChoisir} className="mt-1 text-[12px]" />
      <div className="mt-2 space-y-0.5 border-t border-neutral-200 px-1 pt-2 text-[12px] leading-relaxed text-neutral-600">
        {format ? <p>Format conseillé : <span className="font-medium text-neutral-800">{texteFormat(format)}</span></p> : null}
        {format?.conseil ? <p>{format.conseil}</p> : null}
        <p className="text-neutral-500">{FORMATS_FICHIER_IMAGE}</p>
        {ecart ? <p role="status" className="font-medium text-amber-800">{ecart}</p> : null}
      </div>
    </div>
  );
}

/** Vidéo YouTube : un lien collé devient aussitôt son identifiant, la vignette confirme la vidéo. */
function ChampLienVideo({
  id,
  valeur,
  actif,
  onChange,
  onFocus,
}: {
  id: string;
  valeur: string;
  actif: boolean;
  onChange: (v: string) => void;
  onFocus: () => void;
}) {
  const identifiant = identifiantYoutube(valeur);
  return (
    <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
      <div className="flex items-center gap-3">
        {identifiant ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`https://i.ytimg.com/vi/${identifiant}/mqdefault.jpg`} alt="" className="h-12 w-[85px] shrink-0 rounded object-cover" />
        ) : (
          <span className="h-12 w-[85px] shrink-0 rounded bg-neutral-200/70" />
        )}
        <input
          id={id}
          value={valeur}
          onFocus={onFocus}
          onChange={(e) => onChange(identifiantYoutube(e.target.value) ?? e.target.value)}
          placeholder="Lien YouTube"
          aria-describedby={`${id}-aide`}
          aria-invalid={!identifiant}
          className={cn(classeChamp, actif && "border-or-500 ring-2 ring-or-500/20")}
        />
      </div>
      <div id={`${id}-aide`} className="mt-2 space-y-0.5 border-t border-neutral-200 px-1 pt-2 text-[12px] leading-relaxed text-neutral-600">
        <p>Collez le lien YouTube de la vidéo.</p>
        <p>{FORMAT_VIDEO}</p>
        {identifiant ? (
          <a href={`https://www.youtube.com/watch?v=${identifiant}`} target="_blank" rel="noopener" className="inline-block font-medium text-neutral-800 underline underline-offset-2">
            Voir la vidéo sur YouTube
          </a>
        ) : (
          <p role="status" className="font-medium text-red-700">Lien YouTube non reconnu.</p>
        )}
      </div>
    </div>
  );
}

function ChampTexte({
  id,
  valeur,
  actif,
  multiligne,
  onChange,
  onFocus,
}: {
  id: string;
  valeur: string;
  actif: boolean;
  /** Texte de plusieurs phrases, même vide au départ. */
  multiligne?: boolean;
  onChange: (v: string) => void;
  onFocus: () => void;
}) {
  // Fixé à l'ouverture : changer de champ en cours de frappe ferait perdre le curseur.
  const [longAuDepart] = useState(multiligne || valeur.length > 70);
  const long = longAuDepart || valeur.includes("\n");
  const commun = cn(classeChamp, actif && "border-or-500 ring-2 ring-or-500/20");
  return long ? (
    <textarea id={id} value={valeur} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} rows={Math.min(8, Math.ceil(valeur.length / 45) + 1)} className={cn(commun, "resize-y leading-relaxed")} />
  ) : (
    <input id={id} value={valeur} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} className={commun} />
  );
}

/**
 * Éditeur visuel d'une page (rubrique « Pages ») : la page s'affiche dans un
 * aperçu (iframe, ?edit) ; un clic sur un texte ou une image ouvre le champ
 * correspondant, chaque saisie s'applique en direct dans l'aperçu. La
 * publication modifie src/constants.ts : le design (CSS) n'est jamais touché.
 */
/** Nom affiché des clés d'objets (« texteLien » → « Texte du lien »). */
const libellesCles: Record<string, string> = {
  reponse: "Réponse",
  nom: "Prénom et nom",
  photo: "Photo (facultative)",
  email: "E-mail (bouton « Réserver un cours » ; vide : téléphone du club)",
  lien: "Lien (page du site /…, https://, tel: ou mailto:)",
  texteLien: "Texte du lien",
};
const libelleCle = (cle: string) => libellesCles[cle] ?? cle.charAt(0).toUpperCase() + cle.slice(1);

export function EditeurVisuel({ page, sections }: { page: PageCms; sections: SectionCms[] }) {
  const champs = useMemo(
    () => new Map(sections.flatMap((s) => s.champs.map((c) => [c.nom, { ...c, section: s.nom }]))),
    [sections],
  );
  const [publies, setPublies] = useState<Record<string, Valeur>>(() =>
    Object.fromEntries([...champs.values()].map((c) => [c.nom, c.valeur])),
  );
  const [brouillon, setBrouillon] = useState<Record<string, Valeur>>(publies);
  const [fichiers, setFichiers] = useState<Record<string, { fichier: File; url: string }>>({});
  // Listes extensibles : rang d'origine de chaque élément (null : ajouté).
  const [provenances, setProvenances] = useState<Record<string, (number | null)[]>>({});
  const [presents, setPresents] = useState<string[] | null>(null);
  const [actif, setActif] = useState<string | null>(null);
  // Listes repliables (les 18 trous) : l'élément ouvert, « NOM.rang ».
  const [deplie, setDeplie] = useState<string | null>(null);
  const [appareil, setAppareil] = useState<"ordinateur" | "mobile">("ordinateur");
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const iframe = useRef<HTMLIFrameElement>(null);
  const panneau = useRef<HTMLDivElement>(null);

  const envoyer = useCallback((donnees: Record<string, unknown>) => {
    iframe.current?.contentWindow?.postMessage(donnees, window.location.origin);
  }, []);

  // URL locale des images choisies, lisible sans attendre le rendu suivant.
  const urlsLocales = useRef<Record<string, string>>({});

  /** URL affichable d'une valeur d'image (fichier choisi ou image du site). */
  const urlImage = useCallback((valeur: string) => urlsLocales.current[valeur] ?? valeur, []);

  /** Pousse dans l'aperçu toutes les valeurs d'un champ (texte ou éléments de liste). */
  const pousser = useCallback(
    (nom: string, valeur: Valeur, section: string) => {
      if (typeof valeur === "string") {
        envoyer({ type: "cms:field-update", path: `${section}.${nom}`, value: estImage(valeur) || valeur.startsWith(PREFIXE_FICHIER) ? urlImage(valeur) : valeur });
      } else if (Array.isArray(valeur)) {
        valeur.forEach((element, i) => {
          if (typeof element === "string") {
            envoyer({
              type: "cms:field-update",
              path: `${section}.${nom}.${i}`,
              value: estImage(element) || element.startsWith(PREFIXE_FICHIER) ? urlImage(element) : element,
            });
          } else {
            for (const [cle, v] of Object.entries(element)) {
              envoyer({
                type: "cms:field-update",
                path: `${section}.${nom}.${i}.${cle}`,
                value: estImage(v) || v.startsWith(PREFIXE_FICHIER) ? urlImage(v) : v,
              });
            }
          }
        });
      }
    },
    [envoyer, urlImage],
  );

  // Messages de l'aperçu : zones présentes, clics.
  useEffect(() => {
    const surMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== iframe.current?.contentWindow) return;
      if (e.data?.type === "cms:ready") {
        // Union : un formulaire masqué garde ses champs dans le panneau.
        setPresents((avant) => [...new Set([...(avant ?? []), ...((e.data.chemins as string[]) ?? [])])]);
        // Aperçu (re)chargé : on y remet la saisie en cours.
        for (const [nom, valeur] of Object.entries(brouillon)) {
          const champ = champs.get(nom);
          if (champ && JSON.stringify(valeur) !== JSON.stringify(champ.valeur)) pousser(nom, valeur, champ.section);
        }
      }
      if (e.data?.type === "cms:field-click") {
        setActif(e.data.path);
        const { nom, index } = decouper(e.data.path);
        if (index !== null && listesRepliables[nom]) setDeplie(`${nom}.${index}`);
        envoyer({ type: "cms:focus", path: e.data.path });
        window.setTimeout(() => {
          const el = panneau.current?.querySelector<HTMLElement>(`[data-champ="${CSS.escape(e.data.path)}"]`);
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
          el?.querySelector<HTMLElement>("input:not([type=file]), textarea")?.focus({ preventScroll: true });
        }, 50);
      }
    };
    window.addEventListener("message", surMessage);
    return () => window.removeEventListener("message", surMessage);
  }, [brouillon, champs, envoyer, pousser]);

  // Sections visibles sur la page, dans l'ordre de l'aperçu.
  const sectionsPage = useMemo(() => {
    if (!presents) return [];
    const ordre: string[] = [];
    for (const chemin of presents) {
      const { section } = decouper(chemin);
      if (!ordre.includes(section)) ordre.push(section);
    }
    return ordre
      .map((nom) => sections.find((s) => s.nom === nom))
      .filter((s): s is SectionCms => Boolean(s))
      .map((s) => ({
        ...s,
        // Seuls les champs réellement affichés sur cette page.
        champs: s.champs.filter((c) => presents.some((p) => decouper(p).section === s.nom && decouper(p).nom === c.nom)),
      }));
  }, [presents, sections]);

  const modifier = (nom: string, valeur: Valeur) => {
    const champ = champs.get(nom);
    if (!champ) return;
    setBrouillon((b) => ({ ...b, [nom]: valeur }));
    pousser(nom, valeur, champ.section);
  };

  /** Image choisie pour un champ : réduite, gardée en mémoire, montrée dans l'aperçu. */
  const remplacerImage = async (fichier: File, cleFichier: string, appliquer: (marqueur: string) => void) => {
    try {
      const reduit = await reduire(fichier);
      const url = URL.createObjectURL(reduit);
      const marqueur = `${PREFIXE_FICHIER}${cleFichier}`;
      urlsLocales.current[marqueur] = url;
      setFichiers((f) => ({ ...f, [marqueur]: { fichier: reduit, url } }));
      appliquer(marqueur);
    } catch {
      afficher(false, "Cette image est illisible. Essayez un JPEG ou un PNG.");
    }
  };

  const modifies = [...champs.keys()].filter((nom) => JSON.stringify(brouillon[nom]) !== JSON.stringify(publies[nom]));

  const afficher = (ok: boolean, texte: string) => {
    setMessage({ ok, texte });
    window.setTimeout(() => setMessage(null), 6000);
  };

  const annuler = () => {
    for (const nom of modifies) {
      const champ = champs.get(nom);
      if (champ) pousser(nom, publies[nom], champ.section);
    }
    setBrouillon(publies);
    setFichiers({});
    setProvenances({});
  };

  const publier = useCallback(() => {
    if (modifies.length === 0 || enCours) return;
    const mises = modifies.map(
      (nom) =>
        ({
          nom,
          type: champs.get(nom)!.type,
          valeur: brouillon[nom],
          ...(provenances[nom] ? { provenance: provenances[nom] } : {}),
        }) as MiseAJourCms,
    );
    const donnees = new FormData();
    donnees.set("page", page.titre);
    donnees.set("mises", JSON.stringify(mises));
    const utilises = JSON.stringify(mises);
    for (const [marqueur, { fichier }] of Object.entries(fichiers)) {
      if (utilises.includes(marqueur)) donnees.set(marqueur, fichier);
    }

    demarrer(async () => {
      const resultat = await publierPage(donnees);
      if (resultat.ok) {
        setPublies(brouillon);
        setProvenances({});
      }
      afficher(resultat.ok, resultat.message);
    });
  }, [modifies, enCours, champs, brouillon, fichiers, provenances, page.titre]);

  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        publier();
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [publier]);

  /** Vignette d'un champ image dans le panneau (rendu : lit l'état, pas le ref). */
  const apercuImage = (valeur: string) => fichiers[valeur]?.url ?? valeur;

  const focaliser = (chemin: string) => {
    setActif(chemin);
    envoyer({ type: "cms:focus", path: chemin });
  };

  const rendreValeur = (section: string, champ: ChampCms) => {
    const chemin = `${section}.${champ.nom}`;
    const valeur = brouillon[champ.nom];

    if (champ.type === "texte") {
      const texte = valeur as string;
      return (
        <div data-champ={chemin} key={champ.nom}>
          <label htmlFor={chemin} className="mb-1.5 block text-[13px] font-medium text-neutral-700">{champ.libelle}</label>
          {estImage(champ.valeur) ? (
            <ChampImage
              valeur={texte}
              apercu={apercuImage(texte)}
              onChoisir={(f) => remplacerImage(f, champ.nom, (m) => modifier(champ.nom, m))}
              format={formatImage(champ.nom)}
            />
          ) : estChampVideo(champ.nom) ? (
            <ChampLienVideo id={chemin} valeur={texte} actif={actif === chemin} onFocus={() => focaliser(chemin)} onChange={(v) => modifier(champ.nom, v)} />
          ) : (
            <ChampTexte id={chemin} valeur={texte} actif={actif === chemin} onFocus={() => focaliser(chemin)} onChange={(v) => modifier(champ.nom, v)} />
          )}
        </div>
      );
    }

    if (champ.type === "liste") {
      const liste = valeur as string[];
      return (
        <div data-champ={chemin} key={champ.nom}>
          <p className="mb-1.5 text-[13px] font-medium text-neutral-700">{champ.libelle}</p>
          <div className="space-y-2">
            {liste.map((element, i) =>
              estImage(champ.valeur[i] ?? "") ? (
                <div key={i} data-champ={`${chemin}.${i}`}>
                  <ChampImage
                    valeur={element}
                    apercu={apercuImage(element)}
                    format={formatImage(champ.nom, i)}
                    onChoisir={(f) =>
                      remplacerImage(f, `${champ.nom}-${i}`, (m) => modifier(champ.nom, liste.map((x, j) => (j === i ? m : x))))
                    }
                  />
                </div>
              ) : (
              <div key={i} data-champ={`${chemin}.${i}`}>
                <ChampTexte
                  id={`${chemin}.${i}`}
                  valeur={element}
                  actif={actif === `${chemin}.${i}`}
                  onFocus={() => focaliser(`${chemin}.${i}`)}
                  onChange={(v) => modifier(champ.nom, liste.map((x, j) => (j === i ? v : x)))}
                />
              </div>
              ),
            )}
          </div>
        </div>
      );
    }

    const objets = valeur as Record<string, string>[];
    const extensible = listesExtensibles[champ.nom];
    const repliable = listesRepliables[champ.nom];
    const libelles = extensible?.libelles ?? repliable?.libelles;
    const bilan = repliable?.bilan(objets);
    const provenance = provenances[champ.nom] ?? objets.map((_, i) => i);
    const ajouter = () => {
      if (!extensible) return;
      setProvenances((p) => ({ ...p, [champ.nom]: [...provenance, null] }));
      modifier(champ.nom, [...objets, Object.fromEntries(champ.cles.map((cle) => [cle, extensible.modele[cle] ?? ""]))]);
    };
    const retirer = (i: number) => {
      const nom = objets[i]?.nom?.trim();
      if (!window.confirm(`Retirer ${nom ? `« ${nom} »` : "cet élément"} ? Il disparaîtra du site à la publication.`)) return;
      setProvenances((p) => ({ ...p, [champ.nom]: provenance.filter((_, j) => j !== i) }));
      modifier(champ.nom, objets.filter((_, j) => j !== i));
    };
    return (
      <div data-champ={chemin} key={champ.nom}>
        <p className="mb-1.5 text-[13px] font-medium text-neutral-700">{repliable?.titre ?? champ.libelle}</p>
        {bilan ? (
          <div className="mb-3 rounded-lg bg-neutral-50 px-3 py-2 text-[12px] leading-relaxed text-neutral-600">
            <p><span className="font-medium text-neutral-800">Totaux :</span> {bilan.totaux}</p>
            <p>Si un total change, corrigez-le aussi dans « Repères de départ » et dans les textes du site.</p>
            {bilan.alerte ? <p role="status" className="font-medium text-amber-800">{bilan.alerte}</p> : null}
          </div>
        ) : null}
        <div className={repliable ? "space-y-1.5" : "space-y-3"}>
          {objets.map((objet, i) => {
            const ouvert = !repliable || deplie === `${champ.nom}.${i}`;
            return (
              <div key={i} className="space-y-2 rounded-lg border border-neutral-200 p-3">
                {repliable ? (
                  <button
                    type="button"
                    aria-expanded={ouvert}
                    onClick={() => {
                      setDeplie(ouvert ? null : `${champ.nom}.${i}`);
                      // L'aperçu montre l'élément qu'on ouvre.
                      if (!ouvert) focaliser(`${chemin}.${i}.${champ.cles[0]}`);
                    }}
                    className="-m-3 flex w-[calc(100%+1.5rem)] items-center justify-between gap-2 rounded-lg p-3 text-left text-[13px] hover:bg-neutral-50"
                  >
                    <span className="font-medium text-neutral-800">{repliable.element} {i + 1}</span>
                    <span className="flex items-center gap-2 text-[12px] text-neutral-500">
                      {repliable.mention(objet)}
                      <span aria-hidden="true" className={cn("transition-transform", ouvert && "rotate-90")}>›</span>
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                      {extensible ? `${extensible.element} ${i + 1}${objet.nom?.trim() ? ` · ${objet.nom}` : ""}` : `Élément ${i + 1}`}
                    </p>
                    {extensible && objets.length > extensible.min ? (
                      <button
                        type="button"
                        onClick={() => retirer(i)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-red-700 hover:bg-red-50"
                      >
                        <IconeAdmin nom="corbeille" className="size-3.5" />
                        Retirer
                      </button>
                    ) : null}
                  </div>
                )}
                {ouvert ? (
                  <div className={repliable ? "grid grid-cols-6 gap-x-2 gap-y-3 pt-3" : "space-y-2"}>
                    {champ.cles.map((cle) => {
                      const sousChemin = `${chemin}.${i}.${cle}`;
                      const v = objet[cle] ?? "";
                      const maj = (nouvelle: string) =>
                        modifier(champ.nom, objets.map((o, j) => (j === i ? { ...o, [cle]: nouvelle } : o)));
                      const nombre = repliable?.nombres[cle];
                      const erreur = nombre ? erreurNombre(champ.nom, cle, v) : null;
                      const image = clesImage.includes(cle) || estImage(champ.valeur[i]?.[cle] ?? "");
                      return (
                        <div
                          key={cle}
                          data-champ={sousChemin}
                          className={repliable ? (nombre ? (nombre.facultatif ? "col-span-2" : "col-span-3") : "col-span-6") : undefined}
                        >
                          <label htmlFor={sousChemin} className="mb-1 block text-[12px] text-neutral-500">{libelles?.[cle] ?? libelleCle(cle)}</label>
                          {image ? (
                            <ChampImage
                              valeur={v}
                              apercu={apercuImage(v)}
                              onChoisir={(f) => remplacerImage(f, `${champ.nom}-${i}-${cle}-${Date.now()}`, maj)}
                              onRetirer={extensible ? () => maj("") : undefined}
                              entiere={cle === "logo"}
                              format={formatImage(champ.nom, i)}
                            />
                          ) : estChampVideo(champ.nom, cle) ? (
                            <ChampLienVideo id={sousChemin} valeur={v} actif={actif === sousChemin} onFocus={() => focaliser(sousChemin)} onChange={maj} />
                          ) : nombre ? (
                            <>
                              <input
                                id={sousChemin}
                                value={v}
                                inputMode="numeric"
                                maxLength={String(nombre.max).length}
                                placeholder={nombre.facultatif ? "Aucun" : undefined}
                                aria-invalid={Boolean(erreur)}
                                onFocus={() => focaliser(sousChemin)}
                                onChange={(e) => maj(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))}
                                className={cn(classeChamp, actif === sousChemin && "border-or-500 ring-2 ring-or-500/20", erreur && "border-red-600")}
                              />
                              {erreur ? <p role="status" className="mt-1 text-[12px] text-red-700">{erreur}</p> : null}
                            </>
                          ) : (
                            <ChampTexte id={sousChemin} valeur={v} multiligne={Boolean(repliable)} actif={actif === sousChemin} onFocus={() => focaliser(sousChemin)} onChange={maj} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
          {extensible ? (
            <>
              {objets.length < extensible.max ? (
                <button
                  type="button"
                  onClick={ajouter}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 px-3 py-2.5 text-[13px] font-medium text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50"
                >
                  <IconeAdmin nom="plus" className="size-4" />
                  {extensible.ajout}
                </button>
              ) : null}
              {objets.length !== champ.valeur.length ? (
                <p className="text-[12px] text-neutral-500">Les ajouts et retraits apparaissent sur la page après publication.</p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-x-0 bottom-0 top-14 z-20 flex flex-col bg-white lg:bottom-2 lg:left-[var(--menu-bord)] lg:right-2 lg:top-[61px] lg:flex-row lg:rounded-b-xl">
      <div className="flex min-h-[45vh] flex-1 flex-col bg-neutral-100 lg:min-h-0 lg:rounded-bl-xl">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-2">
          <Link href="/admin/pages" className="flex items-center gap-1 text-[14px] text-neutral-600 hover:text-neutral-900">
            <IconeAdmin nom="retour" className="size-4" />
            Pages
          </Link>
          <p className="truncate text-[14px] font-medium text-neutral-900">{page.titre}</p>
          <div className="flex items-center gap-2">
            <div role="radiogroup" aria-label="Appareil" className="flex rounded-lg bg-neutral-100 p-0.5">
              {(["ordinateur", "mobile"] as const).map((a) => (
                <button key={a} type="button" role="radio" aria-checked={appareil === a} aria-label={a === "ordinateur" ? "Ordinateur" : "Mobile"} onClick={() => setAppareil(a)} className={cn("rounded-md px-2 py-1", appareil === a ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500")}>
                  <IconeAdmin nom={a} className="size-4" />
                </button>
              ))}
            </div>
            <a href={page.chemin} target="_blank" rel="noopener" aria-label="Ouvrir la page en ligne" className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100">
              <IconeAdmin nom="fleche" className="size-4" />
            </a>
          </div>
        </div>
        <div className="flex flex-1 justify-center overflow-hidden p-3">
          <iframe
            ref={iframe}
            src={`${page.chemin}?edit`}
            title={`Aperçu modifiable : ${page.titre}`}
            className={cn(
              "h-full rounded-lg border border-neutral-200 bg-white shadow-sm transition-[width]",
              appareil === "ordinateur" ? "w-full" : "w-[390px]",
            )}
          />
        </div>
      </div>

      <aside ref={panneau} className="flex w-full flex-col border-t border-neutral-200 lg:w-[380px] lg:border-l lg:border-t-0">
        <header className="border-b border-neutral-200 px-5 py-3.5">
          <h1 className="text-[15px] font-semibold text-neutral-900">Contenus de la page</h1>
          <p className="mt-0.5 text-[13px] text-neutral-500">Cliquez sur un texte ou une image dans l&apos;aperçu.</p>
          {/* Prix automatiques (lib/valeurs) : jamais de prix recopié à la main. */}
          <details className="mt-2 text-[12px] text-neutral-600">
            <summary className="cursor-pointer font-medium text-neutral-700">Prix et dates automatiques</summary>
            <p className="mt-1.5 leading-relaxed">
              Pour afficher un prix de la rubrique Tarifs, écrivez son intitulé entre accolades : il restera toujours à jour.
              L&apos;aperçu montre les accolades pendant la saisie ; le prix s&apos;affiche une fois publié.
            </p>
            <ul className="mt-1.5 space-y-0.5 font-mono text-[11px] text-neutral-700">
              <li>{"{Voiturette 18 trous}"} · {"{1 seau de balles membres}"}</li>
              <li>{"{9 trous basse saison}"} · {"{18 trous haute saison}"}</li>
              <li>{"{Individuel 7/7}"} · {"{Individuel 7/7 par mois}"}</li>
              <li>{"{remise}"} · {"{remise jusqu'au}"} · {"{année des abonnements}"}</li>
              <li>{"{période haute saison}"} · {"{période basse saison}"}</li>
              <li>{"{École de golf 4 – 7 ans}"} · {"{Prestige · 6 mois}"} · {"{Prestige dès}"}</li>
              <li>{"{licence moins de 13 ans}"} · {"{licence 13–18 ans}"} · {"{remise membres académie}"}</li>
            </ul>
          </details>
        </header>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4 pb-28">
          {presents === null ? (
            <p className="text-[14px] text-neutral-500">Chargement de l&apos;aperçu…</p>
          ) : sectionsPage.length === 0 ? (
            <p className="rounded-lg bg-neutral-50 px-4 py-3 text-[14px] text-neutral-600">
              Aucun contenu modifiable sur cette page pour l&apos;instant. Demandez-le à l&apos;équipe Orion.
            </p>
          ) : (
            sectionsPage.map((section) => (
              <section key={section.nom}>
                <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-neutral-500">
                  {section.nom.split(" · ").pop()}
                </h2>
                <div className="space-y-4">{section.champs.map((c) => rendreValeur(section.nom, c))}</div>
              </section>
            ))
          )}
        </div>
      </aside>

      {modifies.length > 0 ? (
        <div role="region" aria-label="Modifications non publiées" className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-xl flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-neutral-900 px-4 py-3 text-white shadow-2xl sm:inset-x-6 lg:left-[calc(var(--menu-bord)+8px)]">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-or-400" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium">
              {modifies.length} modification{modifies.length > 1 ? "s" : ""} non publiée{modifies.length > 1 ? "s" : ""}
            </p>
            <p className="truncate text-[12px] text-white/60">
              {modifies.map((nom) => champs.get(nom)?.libelle).join(" · ")}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={annuler} disabled={enCours} className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[14px] hover:bg-white/10 disabled:opacity-50">
              Annuler
            </button>
            <button type="button" onClick={publier} disabled={enCours} className="flex items-center gap-2 rounded-lg bg-or-500 px-3 py-1.5 text-[14px] font-medium hover:bg-or-600 disabled:opacity-60">
              {enCours ? "Publication…" : "Publier"}
              <span aria-hidden="true" className="hidden gap-0.5 sm:flex">
                <kbd className="rounded bg-white/20 px-1 font-sans text-[11px]">⌘</kbd>
                <kbd className="rounded bg-white/20 px-1 font-sans text-[11px]">↵</kbd>
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {message ? (
        <p role="status" className={cn("fixed left-1/2 z-50 max-w-md -translate-x-1/2 rounded-lg px-4 py-2.5 text-center text-[14px] text-white shadow-lg lg:left-[calc(50%+var(--menu-bord)/2)]", message.ok ? "bg-club-800" : "bg-red-700", modifies.length > 0 ? "bottom-24" : "bottom-4")}>
          {message.texte}
        </p>
      ) : null}
    </div>
  );
}
