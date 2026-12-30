"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import {
  deposerFichier,
  sauvegarderActualite,
  supprimerActualite,
} from "@/app/(admin)/admin/(tableau-de-bord)/blog/actions";
import { Champ, classeChamp, EditeurTexte, Segments } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { Pastille } from "@/components/admin/pastille";
import { useSaisieLocale } from "@/components/admin/saisie-locale";
import { ZoneDepot } from "@/components/admin/zone-depot";
import { FORMAT_ACTUALITE, FORMATS_FICHIER_IMAGE, texteFormat } from "@/config/formats-medias";
import { TexteRiche } from "@/components/ui/texte-riche";
import { LONGUEUR_MAX_TEXTE_ACTU, LONGUEUR_MAX_TITRE_ACTU } from "@/lib/actualites";
import {
  manquantsActualite,
  type BrouillonActualite,
  type DepotsActualite,
  type EtatActualite,
} from "@/lib/admin/brouillon-actualite";
import { depuis, reduireImage, type ImageReduite } from "@/lib/admin/navigateur";
import {
  ACCEPT_FICHIERS,
  extensionAcceptee,
  poidsFichier,
  TAILLE_MAX_FICHIER,
  TYPES_FICHIERS,
} from "@/lib/contenu/types-fichiers";
import { formatDate, isoDepuisParis } from "@/lib/format";
import { LARGEUR_GRANDE, LARGEUR_PETITE } from "@/lib/images-optimisees";

/** Confirmation commune au bouton de la liste et à celui de l'éditeur. */
export const questionSuppression = (titre: string) =>
  `Supprimer « ${titre} » ? Son image et son fichier seront retirés du site. C'est définitif.`;

export const etatsActualite: Record<EtatActualite, { libelle: string; ton: "vert" | "bleu" | "gris" }> = {
  publiee: { libelle: "Publiée", ton: "vert" },
  programmee: { libelle: "Programmée", ton: "bleu" },
  brouillon: { libelle: "Brouillon", ton: "gris" },
};

type Pieces = {
  image: { grande: ImageReduite; petite: ImageReduite; apercu: string } | null;
  fichier: File | null;
};

type EnvoiReussi = Extract<Awaited<ReturnType<typeof deposerFichier>>, { ok: true }>;

/** Refus d'un fichier, à montrer tel quel. */
class Refus extends Error {}

function EtiquetteFormat({ extension }: { extension: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-[10px] font-bold uppercase text-neutral-700">
      {extension}
    </span>
  );
}

/**
 * Création et modification d'une actualité, dans un panneau latéral comme
 * l'assistant des compétitions, mais en une seule page : titre, texte, image,
 * fichier joint, date et version anglaise.
 */
export function EditeurActualite({
  initial,
  etat,
  modifieLe,
  memoriser = true,
  onFermer,
  onTermine,
}: {
  initial: BrouillonActualite;
  /** Null : nouvelle actualité. */
  etat: EtatActualite | null;
  /** Dernier enregistrement en ligne (ms), 0 pour une nouvelle actualité. */
  modifieLe: number;
  /** Faux pour une copie : ne pas reprendre une autre saisie gardée sur l'appareil. */
  memoriser?: boolean;
  onFermer: () => void;
  onTermine: (message: string) => void;
}) {
  const [b, setB] = useState(initial);
  const [pieces, setPieces] = useState<Pieces>({ image: null, fichier: null });
  const [erreur, setErreur] = useState<string | null>(null);
  const [apercu, setApercu] = useState(false);
  const [anglais, setAnglais] = useState(Boolean(initial.titreAnglais || initial.texteAnglais));
  const [programmer, setProgrammer] = useState(Boolean(initial.publieLe));
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [progression, setProgression] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  // Fichiers déjà reçus par le serveur : un nouvel essai ne les renvoie pas.
  const envoyes = useRef(new WeakMap<File, EnvoiReussi>());

  const saisie = useSaisieLocale({
    cle: memoriser ? `chateau-larc:actualite:${initial.id ?? "nouvelle"}` : null,
    valeur: b,
    // Image et fichier ne se gardent pas dans le navigateur : ceux du site font foi.
    reprendre: (gardee) => {
      setB({ ...initial, ...gardee, image: initial.image, fichier: initial.fichier });
      setAnglais(Boolean(gardee.titreAnglais || gardee.texteAnglais));
      setProgrammer(Boolean(gardee.publieLe));
    },
    depuisLe: modifieLe,
  });

  useEffect(() => {
    const horloge = window.setInterval(() => setMaintenant(Date.now()), 5000);
    return () => window.clearInterval(horloge);
  }, []);

  const maj = <K extends keyof BrouillonActualite>(cle: K, valeur: BrouillonActualite[K]) =>
    setB((actuel) => ({ ...actuel, [cle]: valeur }));

  const pieceEnAttente = Boolean(pieces.image || pieces.fichier);
  const fermer = useCallback(() => {
    if (enCours) return;
    if (pieceEnAttente && !window.confirm("L'image ou le fichier choisi n'est pas encore enregistré. Fermer quand même ?")) return;
    onFermer();
  }, [enCours, pieceEnAttente, onFermer]);

  const manquants = manquantsActualite(b, Boolean(pieces.fichier));
  const datePubliee = programmer && b.publieLe ? new Date(isoDepuisParis(b.publieLe)) : null;
  const future = datePubliee !== null && datePubliee.getTime() > maintenant;
  const dateManquante = programmer && !b.publieLe;

  const enregistrer = useCallback(
    (statut: "publie" | "brouillon") => {
      if (enCours) return;
      setErreur(null);

      const envoyer = async (fichier: File, etape: string): Promise<EnvoiReussi> => {
        const deja = envoyes.current.get(fichier);
        if (deja) return deja;
        setProgression(etape);
        const donnees = new FormData();
        donnees.set("fichier", fichier);
        const recu = await deposerFichier(donnees);
        if (!recu.ok) throw new Refus(recu.message);
        envoyes.current.set(fichier, recu);
        return recu;
      };

      demarrer(async () => {
        try {
          const depots: DepotsActualite = {};
          if (pieces.image) {
            const { grande, petite } = pieces.image;
            depots.image = {
              grande: (await envoyer(grande.fichier, "Envoi de l'image…")).depose,
              petite: (await envoyer(petite.fichier, "Envoi de l'image…")).depose,
              largeur: grande.largeur,
              hauteur: grande.hauteur,
            };
          }
          if (pieces.fichier) depots.fichier = await envoyer(pieces.fichier, "Envoi du fichier…");
          setProgression("Enregistrement…");
          const resultat = await sauvegarderActualite(programmer ? b : { ...b, publieLe: "" }, statut, depots);
          if (!resultat.ok) throw new Refus(resultat.message);
          saisie.oublier();
          onTermine(resultat.message);
        } catch (e) {
          setErreur(e instanceof Refus ? e.message : "La connexion a été interrompue. Votre saisie est gardée, réessayez.");
        } finally {
          setProgression(null);
        }
      });
    },
    [b, pieces, programmer, enCours, saisie, onTermine],
  );

  const supprimer = () => {
    if (!initial.id || !window.confirm(questionSuppression(initial.titre))) return;
    const id = initial.id;
    setErreur(null);
    demarrer(async () => {
      const resultat = await supprimerActualite(id);
      if (!resultat.ok) return setErreur(resultat.message);
      saisie.oublier();
      onTermine(resultat.message);
    });
  };

  const publiable = manquants.length === 0 && !dateManquante;
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (apercu) setApercu(false);
        else fermer();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && publiable) {
        e.preventDefault();
        enregistrer("publie");
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [apercu, fermer, enregistrer, publiable]);

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  const choisirImage = async (fichier: File, alt?: string) => {
    try {
      const [grande, petite] = await Promise.all([
        reduireImage(fichier, LARGEUR_GRANDE, 2000),
        reduireImage(fichier, LARGEUR_PETITE, 1000),
      ]);
      setPieces((p) => ({ ...p, image: { grande, petite, apercu: URL.createObjectURL(grande.fichier) } }));
      setB((actuel) => ({ ...actuel, image: { url: "", alt: actuel.image?.alt || alt || "", width: grande.largeur, height: grande.hauteur } }));
      setErreur(null);
    } catch {
      setErreur("Cette image est illisible. Essayez un JPEG ou un PNG.");
    }
  };

  const choisirFichier = (fichier: File) => {
    if (!extensionAcceptee(fichier.name)) {
      return setErreur("Format non accepté : choisissez un PDF, un Word, un Excel ou une image.");
    }
    if (fichier.size > TAILLE_MAX_FICHIER) {
      return setErreur(`« ${fichier.name} » pèse ${poidsFichier(fichier.size)}. La limite est de 4 Mo : réduisez-le avant de l'ajouter.`);
    }
    setErreur(null);
    setPieces((p) => ({ ...p, fichier }));
    const nom = fichier.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    const nomPropre = nom.charAt(0).toUpperCase() + nom.slice(1);
    setB((actuel) => ({ ...actuel, fichier: { url: "", nom: nomPropre, taille: fichier.size } }));
  };

  const imageVue = pieces.image?.apercu ?? (b.image?.url ? b.image.url : null);
  const extensionFichier = extensionAcceptee(pieces.fichier?.name ?? b.fichier?.url ?? "");
  const etiquette = etatsActualite[etat ?? "brouillon"];
  const libellePublier = etat === "publiee" && !future ? "Mettre à jour" : future ? "Programmer" : "Publier";
  const dateApercu = (datePubliee ?? new Date(maintenant)).toISOString();

  return (
    <div className="fixed inset-0 z-50">
      <div aria-hidden="true" className="absolute inset-0 bg-neutral-900/30" onClick={fermer} />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-editeur"
        className="absolute inset-y-0 right-0 flex w-full max-w-[620px] flex-col bg-white shadow-2xl sm:inset-y-2 sm:right-2 sm:rounded-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="titre-editeur" className="flex flex-wrap items-center gap-2 text-[18px] font-semibold text-neutral-900">
              {initial.id ? "Modifier l'actualité" : "Nouvelle actualité"}
              <Pastille {...etiquette} />
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] text-neutral-500">
              <IconeAdmin nom="nuage" className="size-3.5" />
              {saisie.date
                ? `Texte gardé sur cet appareil ${depuis(saisie.date, maintenant)}`
                : "Le texte est gardé sur cet appareil au fil de la saisie"}
              {saisie.retrouvee ? (
                <button
                  type="button"
                  onClick={() => {
                    setB(initial);
                    setPieces({ image: null, fichier: null });
                    setAnglais(Boolean(initial.titreAnglais || initial.texteAnglais));
                    setProgrammer(Boolean(initial.publieLe));
                    saisie.oublier();
                  }}
                  className="font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-900"
                >
                  {initial.id ? "Revenir à la version du site" : "Repartir de zéro"}
                </button>
              ) : null}
            </p>
          </div>
          <button type="button" aria-label="Fermer" onClick={fermer} className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100">
            <IconeAdmin nom="fermer" className="size-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <Champ libelle="Titre" requis>
            {(id) => (
              <input
                id={id}
                value={b.titre}
                onChange={(e) => maj("titre", e.target.value)}
                maxLength={LONGUEUR_MAX_TITRE_ACTU}
                placeholder="Le parcours passe aux greens d'hiver"
                autoFocus={!initial.id}
                className={classeChamp}
              />
            )}
          </Champ>

          <Champ libelle="Texte">
            {(id) => (
              <EditeurTexte
                id={id}
                valeur={b.texte}
                onChange={(v) => maj("texte", v)}
                exemple="Ce qui change, à partir de quand, et qui contacter…"
                longueurMax={LONGUEUR_MAX_TEXTE_ACTU}
                lignes={10}
              />
            )}
          </Champ>

          <Champ libelle="Image" facultatif>
            {(id) => (
              <ZoneDepot
                id={id}
                accept="image/jpeg,image/png,image/webp"
                icone="image"
                invite="Ajouter une image"
                formats={`${texteFormat(FORMAT_ACTUALITE)} conseillé. ${FORMATS_FICHIER_IMAGE}.`}
                mediatheque="image"
                fichier={
                  b.image && imageVue
                    ? {
                        // eslint-disable-next-line @next/next/no-img-element
                        vignette: <img src={imageVue} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />,
                        nom: pieces.image?.grande.fichier.name ?? "Image en ligne",
                        detail: `${b.image.width} × ${b.image.height} px (conseillé : ${texteFormat(FORMAT_ACTUALITE)})`,
                      }
                    : null
                }
                onChoisir={choisirImage}
                onRetirer={() => {
                  setPieces((p) => ({ ...p, image: null }));
                  maj("image", null);
                }}
              />
            )}
          </Champ>
          {b.image ? (
            <Champ
              libelle="Description de l'image"
              facultatif
              aide="Lue aux personnes malvoyantes et utile à Google. Exemple : « Joueurs au départ du trou 1, sous la neige »."
            >
              {(id) => (
                <input
                  id={id}
                  value={b.image?.alt ?? ""}
                  onChange={(e) => setB((actuel) => (actuel.image ? { ...actuel, image: { ...actuel.image, alt: e.target.value } } : actuel))}
                  maxLength={160}
                  className={classeChamp}
                />
              )}
            </Champ>
          ) : null}

          <Champ libelle="Fichier à télécharger" facultatif>
            {(id) => (
              <ZoneDepot
                id={id}
                accept={ACCEPT_FICHIERS}
                icone="envoi"
                invite="Ajouter un PDF ou un autre fichier"
                formats="PDF, Word, Excel ou image, 4 Mo maximum"
                mediatheque="document"
                fichier={
                  b.fichier && extensionFichier
                    ? {
                        vignette: <EtiquetteFormat extension={extensionFichier} />,
                        nom: pieces.fichier?.name ?? b.fichier.nom,
                        detail: `${TYPES_FICHIERS[extensionFichier].libelle}, ${poidsFichier(b.fichier.taille)}`,
                      }
                    : null
                }
                onChoisir={choisirFichier}
                onRetirer={() => {
                  setPieces((p) => ({ ...p, fichier: null }));
                  maj("fichier", null);
                }}
              />
            )}
          </Champ>
          {b.fichier ? (
            <Champ libelle="Nom affiché du fichier" aide="C'est le texte du lien de téléchargement sur le site.">
              {(id) => (
                <input
                  id={id}
                  value={b.fichier?.nom ?? ""}
                  onChange={(e) => setB((actuel) => (actuel.fichier ? { ...actuel, fichier: { ...actuel.fichier, nom: e.target.value } } : actuel))}
                  maxLength={100}
                  className={classeChamp}
                />
              )}
            </Champ>
          ) : null}

          <Champ
            libelle="Date de publication"
            aide={
              future
                ? "L'actualité paraîtra toute seule à cette heure, à quelques minutes près."
                : programmer && b.publieLe
                  ? "C'est la date affichée sur le site."
                  : undefined
            }
          >
            {(id) => (
              <div className="grid gap-3 sm:grid-cols-2">
                <Segments
                  libelle="Date de publication"
                  valeur={programmer ? "date" : "maintenant"}
                  onChange={(v) => setProgrammer(v === "date")}
                  options={[
                    { valeur: "maintenant", libelle: "Maintenant" },
                    { valeur: "date", libelle: "Choisir une date" },
                  ]}
                />
                {programmer ? (
                  <input
                    id={id}
                    type="datetime-local"
                    value={b.publieLe}
                    onChange={(e) => maj("publieLe", e.target.value)}
                    className={classeChamp}
                  />
                ) : null}
              </div>
            )}
          </Champ>

          <div className="rounded-lg border border-neutral-200">
            <button
              type="button"
              aria-expanded={anglais}
              onClick={() => setAnglais((v) => !v)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
            >
              <span>
                <span className="block text-[14px] font-medium text-neutral-900">Version anglaise</span>
                <span className="mt-0.5 block text-[13px] text-neutral-500">
                  Sans elle, l&apos;actualité n&apos;est pas listée sur le site anglais.
                </span>
              </span>
              <IconeAdmin nom="chevronHaut" className={`size-4 shrink-0 text-neutral-400 ${anglais ? "" : "rotate-180"}`} />
            </button>
            {anglais ? (
              <div className="space-y-4 border-t border-neutral-200 px-4 py-4">
                <Champ libelle="Titre en anglais">
                  {(id) => (
                    <input
                      id={id}
                      lang="en"
                      value={b.titreAnglais}
                      onChange={(e) => maj("titreAnglais", e.target.value)}
                      maxLength={LONGUEUR_MAX_TITRE_ACTU}
                      className={classeChamp}
                    />
                  )}
                </Champ>
                <Champ libelle="Texte en anglais">
                  {(id) => (
                    <EditeurTexte
                      id={id}
                      valeur={b.texteAnglais}
                      onChange={(v) => maj("texteAnglais", v)}
                      exemple=""
                      longueurMax={LONGUEUR_MAX_TEXTE_ACTU}
                      lignes={8}
                    />
                  )}
                </Champ>
              </div>
            ) : null}
          </div>
        </div>

        {erreur ? (
          <p role="alert" className="mx-5 mb-3 rounded-lg bg-red-50 px-4 py-3 text-[14px] text-red-700 sm:mx-6">
            {erreur}
          </p>
        ) : null}

        <footer className="border-t border-neutral-200 px-5 py-3.5 sm:px-6">
          {(b.titre || b.texte || b.fichier) && !publiable ? (
            <p className="mb-2.5 text-[13px] text-neutral-500">
              Pour publier, il manque {[...manquants, dateManquante && "la date de publication"].filter(Boolean).join(", ")}.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setApercu(true)}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[14px] text-neutral-700 hover:bg-neutral-100"
            >
              <IconeAdmin nom="oeil" className="size-4" />
              Aperçu
            </button>
            {initial.id ? (
              <button
                type="button"
                disabled={enCours}
                onClick={supprimer}
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[14px] text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                <IconeAdmin nom="corbeille" className="size-4" />
                Supprimer
              </button>
            ) : null}
            <span className="ml-auto" />
            <button
              type="button"
              disabled={enCours || !b.titre.trim()}
              onClick={() => enregistrer("brouillon")}
              className="rounded-lg border border-neutral-200 px-3 py-2 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
            >
              {etat === "publiee" || etat === "programmee" ? "Repasser en brouillon" : "Enregistrer le brouillon"}
            </button>
            <button
              type="button"
              disabled={enCours || !publiable}
              onClick={() => enregistrer("publie")}
              className="flex items-center gap-2 rounded-lg bg-club-950 px-3.5 py-2 text-[14px] font-medium text-white hover:bg-club-800 disabled:opacity-50"
            >
              <span aria-live="polite">{progression ?? libellePublier}</span>
            </button>
          </div>
        </footer>
      </section>

      {apercu ? (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-neutral-900/50 p-4 sm:p-10" onClick={() => setApercu(false)}>
          <div role="dialog" aria-modal="true" aria-label="Aperçu" onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium text-neutral-500">Aperçu</p>
              <button type="button" aria-label="Fermer l'aperçu" onClick={() => setApercu(false)} className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100">
                <IconeAdmin nom="fermer" className="size-4" />
              </button>
            </div>
            <p className="mt-4 text-[14px] text-neutral-500">{formatDate(dateApercu)}</p>
            <h3 className="mt-2 font-butler text-[30px] font-medium leading-tight text-club-950">{b.titre || "Sans titre"}</h3>
            {imageVue ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageVue} alt={b.image?.alt ?? ""} className="mt-6 w-full rounded-sm" />
            ) : null}
            {b.texte ? <TexteRiche source={b.texte} className="mt-6 text-[16px] leading-relaxed text-neutral-800" /> : null}
            {b.fichier && extensionFichier ? (
              <div className="mt-6 flex items-center gap-3 border border-neutral-200 p-3">
                <EtiquetteFormat extension={extensionFichier} />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-medium text-neutral-900">{b.fichier.nom || b.titre}</span>
                  <span className="block text-[13px] text-neutral-500">
                    {TYPES_FICHIERS[extensionFichier].libelle}, {poidsFichier(b.fichier.taille)}
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
