"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { deposerFichier } from "@/app/(admin)/admin/(tableau-de-bord)/blog/actions";
import { sauvegarderArticle, supprimerArticle } from "@/app/(admin)/admin/(tableau-de-bord)/blog/articles/actions";
import { ApercuArticle } from "@/components/admin/blog/apercu-article";
import { questionSuppressionArticle } from "@/components/admin/blog/articles-liste";
import { ChampsBloc, libelleBloc, Original, typesBlocs, ZoneAuto, type TypeInsertion } from "@/components/admin/blog/champs-bloc";
import { Compteur, PanneauGoogle } from "@/components/admin/blog/panneau-google";
import { Champ, classeChamp, Etiquettes, Interrupteur, Segments } from "@/components/admin/competitions/champs";
import { IconeAdmin } from "@/components/admin/icone-admin";
import { annoncerEnsuite, useMessage } from "@/components/admin/message";
import { Pastille } from "@/components/admin/pastille";
import { useSaisieLocale } from "@/components/admin/saisie-locale";
import { ZoneDepot } from "@/components/admin/zone-depot";
import { FORMAT_ARTICLE, FORMATS_FICHIER_IMAGE, texteFormat } from "@/config/formats-medias";
import type { BlocArticle, CategorieJournal, TraductionArticle } from "@/lib/api/types";
import {
  anglaisCommence,
  blocsATraduire,
  blocVide,
  controlesGoogle,
  DESCRIPTION_GOOGLE_MAX,
  etatArticle,
  etatsArticle,
  manquantsArticle,
  nouveauBloc,
  sectionsVides,
  TITRE_GOOGLE_MAX,
  versBrouillonArticle,
  type BrouillonArticle,
  type DepotsArticle,
} from "@/lib/admin/brouillon-article";
import { depuis, reduireImage, type ImageReduite } from "@/lib/admin/navigateur";
import { cn } from "@/lib/cn";
import type { FicheArticle } from "@/lib/contenu/stockage";
import { extensionAcceptee, poidsFichier, TAILLE_MAX_FICHIER } from "@/lib/contenu/types-fichiers";
import { isoDepuisParis } from "@/lib/format";
import { LARGEUR_GRANDE, LARGEUR_PETITE } from "@/lib/images-optimisees";
import { blocTraduit, LIMITES_ARTICLE as MAX, minutesLecture, nombreMots, traduireBloc } from "@/lib/journal";

type PieceImage = { grande: ImageReduite; petite: ImageReduite; apercu: string };
type Pieces = { images: Record<string, PieceImage>; fichiers: Record<string, File> };
type EnvoiReussi = Extract<Awaited<ReturnType<typeof deposerFichier>>, { ok: true }>;

const SANS_PIECE: Pieces = { images: {}, fichiers: {} };
/** Clé de l'image principale parmi les images choisies (les autres sont rangées par bloc). */
const UNE = "une";

/** Refus d'un fichier, à montrer tel quel. */
class Refus extends Error {}

const boutonIcone = "rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-30";

/** Choix d'un bloc à insérer, ouvert par « + », « Ajouter un bloc » ou « / ». */
function MenuBlocs({ onChoisir, onFermer }: { onChoisir: (type: TypeInsertion) => void; onFermer: () => void }) {
  const menu = useRef<HTMLUListElement>(null);

  useEffect(() => {
    menu.current?.querySelector("button")?.focus();
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const boutons = [...(menu.current?.querySelectorAll("button") ?? [])];
      const rang = boutons.indexOf(document.activeElement as HTMLButtonElement);
      boutons[(rang + (e.key === "ArrowDown" ? 1 : -1) + boutons.length) % boutons.length]?.focus();
    };
    const surClic = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node)) onFermer();
    };
    document.addEventListener("keydown", surTouche);
    document.addEventListener("mousedown", surClic);
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.removeEventListener("mousedown", surClic);
    };
  }, [onFermer]);

  return (
    <ul
      ref={menu}
      aria-label="Ajouter un bloc"
      className="absolute left-0 top-full z-30 mt-1 grid w-[min(34rem,100%)] gap-0.5 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl sm:grid-cols-2"
    >
      {typesBlocs.map((t) => (
        <li key={t.libelle}>
          <button
            type="button"
            onClick={() => onChoisir(t)}
            className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-neutral-100 focus:bg-neutral-100 focus:outline-none"
          >
            <IconeAdmin nom={t.icone} className="mt-0.5 size-4 text-neutral-500" />
            <span>
              <span className="block text-[14px] font-medium text-neutral-900">{t.libelle}</span>
              <span className="block text-[12px] text-neutral-500">{t.aide}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Rédaction d'un article, sur sa propre page : le texte par blocs au centre,
 * les réglages et Google à droite, le plan à gauche sur grand écran. La saisie
 * est gardée dans le navigateur ; rien ne paraît avant « Publier ».
 */
export function EditeurArticle({
  initial,
  fiche: ficheInitiale,
  memoriser = true,
  categories,
  articles,
  enseignants,
}: {
  initial: BrouillonArticle;
  /** Null : nouvel article. */
  fiche: FicheArticle | null;
  /** Faux pour une copie : ne pas reprendre une autre saisie gardée sur l'appareil. */
  memoriser?: boolean;
  categories: CategorieJournal[];
  /** Autres articles, pour « À lire aussi » et les propositions de mots-clés. */
  articles: { id: string; titre: string; chemin: string; motsCles: string[] }[];
  enseignants: { nom: string; titre: string }[];
}) {
  const router = useRouter();
  const [fiche, setFiche] = useState(ficheInitiale);
  const [b, setB] = useState(initial);
  const [pieces, setPieces] = useState<Pieces>(SANS_PIECE);
  const [langue, setLangue] = useState<"fr" | "en">("fr");
  const [panneau, setPanneau] = useState<"article" | "google">("article");
  /** Emplacement du menu d'insertion ouvert ; `remplace` : bloc vide où « / » a été tapé. */
  const [menu, setMenu] = useState<{ rang: number; remplace?: string } | null>(null);
  const [apercu, setApercu] = useState(false);
  const [programmer, setProgrammer] = useState(Boolean(initial.publieLe));
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [progression, setProgression] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const { message, afficher } = useMessage();
  // Fichiers déjà reçus par le serveur : un nouvel essai ne les renvoie pas.
  const envoyes = useRef(new WeakMap<File, EnvoiReussi>());
  const aFocaliser = useRef<string | null>(null);

  const saisie = useSaisieLocale({
    cle: memoriser ? `chateau-larc:article:${initial.id ?? "nouveau"}` : null,
    valeur: b,
    // Images et fichiers ne se gardent pas dans le navigateur : seuls ceux du site reviennent.
    reprendre: (gardee) => {
      setB({
        ...initial,
        ...gardee,
        image: gardee.image?.url ? gardee.image : null,
        blocs: gardee.blocs.map((bloc) =>
          bloc.type === "image" && !bloc.image?.url
            ? { ...bloc, image: null }
            : bloc.type === "fichier" && !bloc.fichier?.url
              ? { ...bloc, fichier: null }
              : bloc,
        ),
      });
      setProgrammer(Boolean(gardee.publieLe));
    },
    depuisLe: ficheInitiale ? new Date(ficheInitiale.modifieLe).getTime() : 0,
  });

  useEffect(() => {
    const horloge = window.setInterval(() => setMaintenant(Date.now()), 5000);
    return () => window.clearInterval(horloge);
  }, []);

  // Un bloc ajouté prend le curseur.
  useEffect(() => {
    if (!aFocaliser.current) return;
    const bloc = document.getElementById(`bloc-${aFocaliser.current}`);
    aFocaliser.current = null;
    bloc?.querySelector<HTMLElement>("textarea, input:not([type=file]), select")?.focus();
  });

  const maj = useCallback((champs: Partial<BrouillonArticle>) => setB((actuel) => ({ ...actuel, ...champs })), []);
  const majAnglais = (champs: Partial<TraductionArticle>) =>
    setB((actuel) => ({ ...actuel, anglais: { ...actuel.anglais, ...champs } }));
  const majBlocs = (modifier: (blocs: BlocArticle[]) => BlocArticle[]) =>
    setB((actuel) => {
      const blocs = modifier(actuel.blocs);
      return { ...actuel, blocs: blocs.length ? blocs : [nouveauBloc("texte")] };
    });

  /**
   * Modifie un bloc français. Une ligne, une colonne ou une question ajoutée ou
   * retirée l'est aussi dans la traduction, qui reste alignée.
   */
  const majBloc = (bloc: BlocArticle) =>
    setB((actuel) => {
      const ancien = actuel.blocs.find((x) => x.id === bloc.id);
      const anglais = actuel.anglais.blocs[bloc.id];
      let traduction = anglais;
      if (ancien?.type === "tableau" && bloc.type === "tableau" && anglais?.type === "tableau" && bloc.lignes.length < ancien.lignes.length) {
        const retiree = ancien.lignes.findIndex((ligne, i) => bloc.lignes[i] !== ligne);
        traduction = { ...anglais, lignes: anglais.lignes.filter((_, i) => i !== retiree) };
      }
      if (ancien?.type === "faq" && bloc.type === "faq" && anglais?.type === "faq" && bloc.questions.length < ancien.questions.length) {
        const retiree = ancien.questions.findIndex((q, i) => bloc.questions[i] !== q);
        traduction = { ...anglais, questions: anglais.questions.filter((_, i) => i !== retiree) };
      }
      return {
        ...actuel,
        blocs: actuel.blocs.map((x) => (x.id === bloc.id ? bloc : x)),
        anglais: traduction ? { ...actuel.anglais, blocs: { ...actuel.anglais.blocs, [bloc.id]: traduction } } : actuel.anglais,
      };
    });

  const inserer = (rang: number, t: Pick<TypeInsertion, "type" | "niveau">, remplace?: string) => {
    const bloc = nouveauBloc(t.type, t.niveau);
    aFocaliser.current = bloc.id;
    setMenu(null);
    majBlocs((blocs) => (remplace ? blocs.map((x) => (x.id === remplace ? bloc : x)) : [...blocs.slice(0, rang), bloc, ...blocs.slice(rang)]));
  };

  const deplacer = (rang: number, sens: -1 | 1) =>
    majBlocs((blocs) => {
      const suite = [...blocs];
      [suite[rang], suite[rang + sens]] = [suite[rang + sens], suite[rang]];
      return suite;
    });

  const retirer = (bloc: BlocArticle) => {
    if (!blocVide(bloc) && !window.confirm(`Retirer ce bloc « ${libelleBloc(bloc)} » et son contenu ?`)) return;
    majBlocs((blocs) => blocs.filter((x) => x.id !== bloc.id));
  };

  /** Déplace un titre avec tout ce qui le suit, jusqu'au titre principal suivant. */
  const deplacerSection = (id: string, sens: -1 | 1) =>
    majBlocs((blocs) => {
      const sections: BlocArticle[][] = [[]];
      for (const bloc of blocs) {
        if (bloc.type === "titre" && bloc.niveau === 2) sections.push([bloc]);
        else sections.at(-1)!.push(bloc);
      }
      const rang = sections.findIndex((section) => section[0]?.id === id);
      const cible = rang + sens;
      if (cible < 1 || cible >= sections.length) return blocs;
      [sections[rang], sections[cible]] = [sections[cible], sections[rang]];
      return sections.flat();
    });

  const choisirImage = async (cle: string, fichier: File, alt?: string) => {
    try {
      const [grande, petite] = await Promise.all([
        reduireImage(fichier, LARGEUR_GRANDE, 2000),
        reduireImage(fichier, LARGEUR_PETITE, 1000),
      ]);
      setPieces((p) => ({ ...p, images: { ...p.images, [cle]: { grande, petite, apercu: URL.createObjectURL(grande.fichier) } } }));
      const nouvelle = { url: "", width: grande.largeur, height: grande.hauteur };
      // Description déjà saisie ici, sinon celle de la médiathèque.
      const decrite = (saisie?: string) => ({ ...nouvelle, alt: saisie || alt || "" });
      setB((actuel) =>
        cle === UNE
          ? { ...actuel, image: { legende: "", ...actuel.image, ...decrite(actuel.image?.alt) } }
          : {
              ...actuel,
              blocs: actuel.blocs.map((bloc) =>
                bloc.id === cle && bloc.type === "image" ? { ...bloc, image: decrite(bloc.image?.alt) } : bloc,
              ),
            },
      );
      setErreur(null);
    } catch {
      setErreur("Cette image est illisible. Essayez un JPEG ou un PNG.");
    }
  };

  const choisirFichier = (id: string, fichier: File) => {
    if (!extensionAcceptee(fichier.name)) return setErreur("Format non accepté : choisissez un PDF, un Word, un Excel ou une image.");
    if (fichier.size > TAILLE_MAX_FICHIER) {
      return setErreur(`« ${fichier.name} » pèse ${poidsFichier(fichier.size)}. La limite est de 4 Mo : réduisez-le avant de l'ajouter.`);
    }
    setErreur(null);
    setPieces((p) => ({ ...p, fichiers: { ...p.fichiers, [id]: fichier } }));
    const nom = fichier.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    majBlocs((blocs) =>
      blocs.map((bloc) =>
        bloc.id === id && bloc.type === "fichier"
          ? { ...bloc, fichier: { url: "", nom: nom.charAt(0).toUpperCase() + nom.slice(1), taille: fichier.size } }
          : bloc,
      ),
    );
  };

  /** Images et fichiers choisis dont le bloc est toujours là. */
  const enAttente = {
    images: Object.entries(pieces.images).filter(([cle]) =>
      cle === UNE ? b.image && !b.image.url : b.blocs.some((x) => x.id === cle && x.type === "image" && x.image && !x.image.url),
    ),
    fichiers: Object.entries(pieces.fichiers).filter(([cle]) =>
      b.blocs.some((x) => x.id === cle && x.type === "fichier" && x.fichier && !x.fichier.url),
    ),
  };
  const pieceEnAttente = enAttente.images.length + enAttente.fichiers.length > 0;

  useEffect(() => {
    if (!pieceEnAttente) return;
    const avantDePartir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avantDePartir);
    return () => window.removeEventListener("beforeunload", avantDePartir);
  }, [pieceEnAttente]);

  const etat = fiche ? etatArticle(fiche, maintenant) : null;
  const enLigne = etat === "publiee" || etat === "ancienne";
  const paru = Boolean(fiche?.publieLe && new Date(fiche.publieLe).getTime() <= maintenant);
  const datePubliee = programmer && b.publieLe ? new Date(isoDepuisParis(b.publieLe)) : null;
  const future = datePubliee !== null && datePubliee.getTime() > maintenant;
  const manquants = [...manquantsArticle(b), programmer && !b.publieLe && "la date de publication"].filter((x): x is string => Boolean(x));
  const publiable = manquants.length === 0;
  const categorie = categories.find((c) => c.id === b.categorie);
  const score = useMemo(() => controlesGoogle(b).score, [b]);
  const vides = useMemo(() => sectionsVides(b.blocs), [b.blocs]);
  const aTraduire = blocsATraduire(b);
  const commence = anglaisCommence(b.anglais);
  const anglaisComplet = Boolean(b.anglais.titre.trim() && b.anglais.chapo.trim()) && aTraduire === 0;

  const enregistrer = (statut: "publie" | "brouillon") => {
    if (enCours) return;
    setErreur(null);
    const total = enAttente.images.length + enAttente.fichiers.length;
    let rang = 0;

    const envoyer = async (fichier: File): Promise<EnvoiReussi> => {
      const deja = envoyes.current.get(fichier);
      if (deja) return deja;
      const donnees = new FormData();
      donnees.set("fichier", fichier);
      const recu = await deposerFichier(donnees);
      if (!recu.ok) throw new Refus(recu.message);
      envoyes.current.set(fichier, recu);
      return recu;
    };

    demarrer(async () => {
      try {
        const depots: DepotsArticle = { images: {}, fichiers: {} };
        for (const [cle, { grande, petite }] of enAttente.images) {
          setProgression(`Envoi ${(rang += 1)} sur ${total}…`);
          const depot = {
            grande: (await envoyer(grande.fichier)).depose,
            petite: (await envoyer(petite.fichier)).depose,
            largeur: grande.largeur,
            hauteur: grande.hauteur,
          };
          if (cle === UNE) depots.une = depot;
          else depots.images[cle] = depot;
        }
        for (const [cle, fichier] of enAttente.fichiers) {
          setProgression(`Envoi ${(rang += 1)} sur ${total}…`);
          depots.fichiers[cle] = await envoyer(fichier);
        }
        setProgression("Enregistrement…");
        const resultat = await sauvegarderArticle(programmer ? b : { ...b, publieLe: "" }, statut, depots);
        if (!resultat.ok) throw new Refus(resultat.message);

        const enregistre = versBrouillonArticle(resultat.fiche);
        saisie.oublier(enregistre);
        if (!b.id) {
          // Un nouvel article a maintenant sa propre adresse dans le back-office.
          annoncerEnsuite(resultat.message);
          router.replace(`/admin/blog/articles/${resultat.fiche.id}` as Route);
          return;
        }
        setFiche(resultat.fiche);
        setB(enregistre);
        setPieces(SANS_PIECE);
        setProgrammer(Boolean(enregistre.publieLe));
        setMaintenant(Date.now());
        afficher(true, resultat.message);
      } catch (e) {
        setErreur(e instanceof Refus ? e.message : "La connexion a été interrompue. Votre saisie est gardée, réessayez.");
      } finally {
        setProgression(null);
      }
    });
  };

  const supprimer = () => {
    if (!fiche || !window.confirm(questionSuppressionArticle(fiche.titre))) return;
    demarrer(async () => {
      const resultat = await supprimerArticle(fiche.id).catch(() => ({ ok: false, message: "La connexion a été interrompue. Réessayez." }));
      if (!resultat.ok) return setErreur(resultat.message);
      saisie.oublier();
      annoncerEnsuite(resultat.message);
      router.push("/admin/blog/articles");
    });
  };

  const imageVue = pieces.images[UNE]?.apercu ?? b.image?.url;
  const suggestions = [...new Set(articles.flatMap((a) => a.motsCles))];
  const sections = b.blocs.filter((bloc) => bloc.type === "titre");
  const mots = nombreMots(b.chapo, b.blocs);

  const plan = (
    <>
      {sections.length ? (
        <ol className="space-y-0.5">
          {sections.map((bloc) => {
            const principal = bloc.type === "titre" && bloc.niveau === 2;
            const principaux = sections.filter((s) => s.type === "titre" && s.niveau === 2);
            const rang = principaux.findIndex((s) => s.id === bloc.id);
            const texte = bloc.type === "titre" ? bloc.texte : "";
            return (
              <li key={bloc.id} className={cn("group/plan flex items-start gap-1", !principal && "pl-3")}>
                <button
                  type="button"
                  onClick={() => document.getElementById(`bloc-${bloc.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
                  className={cn(
                    "min-w-0 flex-1 rounded-md px-1.5 py-1 text-left text-[13px] leading-snug hover:bg-neutral-100",
                    principal ? "text-neutral-800" : "text-neutral-500",
                    vides.includes(texte) && "text-amber-700",
                  )}
                >
                  {texte || "Sans titre"}
                </button>
                {principal && langue === "fr" ? (
                  <span className="flex shrink-0 opacity-0 focus-within:opacity-100 group-hover/plan:opacity-100 [@media(hover:none)]:opacity-100">
                    <button type="button" aria-label={`Monter la section ${texte}`} disabled={rang === 0} onClick={() => deplacerSection(bloc.id, -1)} className={boutonIcone}>
                      <IconeAdmin nom="chevronHaut" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Descendre la section ${texte}`}
                      disabled={rang === principaux.length - 1}
                      onClick={() => deplacerSection(bloc.id, 1)}
                      className={boutonIcone}
                    >
                      <IconeAdmin nom="chevronHaut" className="size-3.5 rotate-180" />
                    </button>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-[13px] leading-snug text-neutral-500">Ajoutez des titres : ils forment le sommaire affiché à côté de l&apos;article.</p>
      )}
      {vides.length ? <p className="mt-3 text-[12px] leading-snug text-amber-700">Rien sous « {vides[0] || "Sans titre"} » pour l&apos;instant.</p> : null}
      <p className="mt-3 text-[12px] text-neutral-500">
        {mots} mots, {minutesLecture(b.chapo, b.blocs)} min de lecture
      </p>
    </>
  );

  const insertion = (rang: number) => (
    <div className="group/ins relative -my-1 flex h-6 items-center">
      <button
        type="button"
        aria-label="Insérer un bloc ici"
        onClick={() => setMenu({ rang })}
        className="flex w-full items-center gap-2 text-neutral-400 opacity-0 transition-opacity hover:text-club-800 focus-visible:opacity-100 group-hover/ins:opacity-100 [@media(hover:none)]:opacity-60"
      >
        <span className="h-px flex-1 bg-neutral-200" />
        <IconeAdmin nom="plus" className="size-4" />
        <span className="h-px flex-1 bg-neutral-200" />
      </button>
      {menu?.rang === rang && !menu.remplace ? <MenuBlocs onChoisir={(t) => inserer(rang, t)} onFermer={() => setMenu(null)} /> : null}
    </div>
  );

  const champsCommuns = { articles, enseignants };

  return (
    <>
      <div className="sticky top-14 z-20 -mx-4 -mt-6 border-b border-neutral-200 bg-white px-4 py-3 sm:-mx-6 sm:-mt-8 sm:px-6 lg:top-0 lg:-mx-0 lg:-mt-9 lg:px-0 lg:py-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
          <Link
            href="/admin/blog/articles"
            aria-label="Revenir aux articles"
            onClick={(e) => {
              if (pieceEnAttente && !window.confirm("Une image ou un fichier choisi n'est pas encore enregistré. Quitter quand même ?")) e.preventDefault();
            }}
            className="rounded-lg border border-neutral-200 p-2 text-neutral-600 hover:bg-neutral-50"
          >
            <IconeAdmin nom="chevronDroite" className="size-4 rotate-180" />
          </Link>
          <div className="min-w-0 flex-[1_1_14rem]">
            <h1 className="flex items-center gap-2 text-[17px] font-semibold text-neutral-900">
              <span className="truncate">{b.titre || "Nouvel article"}</span>
              <Pastille {...etatsArticle[etat ?? "brouillon"]} />
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-neutral-500">
              <IconeAdmin nom="nuage" className="size-3.5" />
              {saisie.date ? `Texte gardé sur cet appareil ${depuis(saisie.date, maintenant)}` : "Le texte est gardé sur cet appareil au fil de la saisie"}
              {saisie.retrouvee ? (
                <button
                  type="button"
                  onClick={() => {
                    setB(initial);
                    setPieces(SANS_PIECE);
                    setProgrammer(Boolean(initial.publieLe));
                    saisie.oublier(initial);
                  }}
                  className="font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-900"
                >
                  {fiche ? "Revenir à la version enregistrée" : "Repartir de zéro"}
                </button>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {enLigne && categorie && fiche ? (
              <a
                href={`/journal/${categorie.slug}/${fiche.slug}`}
                target="_blank"
                rel="noopener"
                aria-label="Voir l'article sur le site"
                className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-50"
              >
                <IconeAdmin nom="externe" className="size-4" />
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => setApercu(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <IconeAdmin nom="oeil" className="size-4" />
              Aperçu
            </button>
            <button
              type="button"
              disabled={enCours || !b.titre.trim()}
              onClick={() => enregistrer("brouillon")}
              className="rounded-lg border border-neutral-200 px-3 py-2 text-[14px] font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
            >
              {fiche?.statut === "publie" ? "Repasser en brouillon" : "Enregistrer"}
            </button>
            <button
              type="button"
              disabled={enCours || !publiable}
              onClick={() => enregistrer("publie")}
              className="rounded-lg bg-club-950 px-3.5 py-2 text-[14px] font-medium text-white hover:bg-club-800 disabled:opacity-50"
            >
              <span aria-live="polite">{progression ?? (future ? "Programmer" : enLigne ? "Mettre à jour" : "Publier")}</span>
            </button>
          </div>
        </div>
        {erreur ? (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-2.5 text-[14px] text-red-700">
            {erreur}
          </p>
        ) : !publiable && (b.titre || b.chapo) ? (
          <p className="mt-2 text-[13px] text-neutral-500">Pour publier, il manque {manquants.join(", ")}.</p>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px] wide:grid-cols-[180px_minmax(0,1fr)_290px]">
        <aside aria-label="Plan de l'article" className="hidden wide:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <h2 className="mb-2 px-1.5 text-[13px] font-medium text-neutral-900">Plan</h2>
            {plan}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segments
              libelle="Langue"
              valeur={langue}
              onChange={setLangue}
              options={[
                { valeur: "fr", libelle: "Français" },
                { valeur: "en", libelle: "Anglais" },
              ]}
              className="w-56"
            />
            <p className={cn("text-[13px]", commence && !anglaisComplet ? "text-amber-700" : "text-neutral-500")}>
              {anglaisComplet
                ? "Version anglaise complète"
                : commence
                  ? aTraduire
                    ? `Anglais : ${aTraduire} bloc${aTraduire > 1 ? "s" : ""} à traduire`
                    : "Anglais : titre ou introduction à traduire"
                  : "Pas de version anglaise"}
            </p>
          </div>
          <details className="mt-4 rounded-lg border border-neutral-200 px-4 py-3 wide:hidden">
            <summary className="cursor-pointer text-[13px] font-medium text-neutral-700">Plan de l&apos;article</summary>
            <div className="mt-3">{plan}</div>
          </details>

          {langue === "fr" ? (
            <div className="mt-5">
              <ZoneAuto
                aria-label="Titre de l'article"
                valeur={b.titre}
                onChange={(titre) => maj({ titre: titre.replace(/\n/g, " ") })}
                maxLength={MAX.titre}
                autoFocus={!fiche && !b.titre}
                placeholder="Titre de l'article"
                className="font-butler text-[34px] font-medium leading-[1.15] text-club-950 sm:text-[40px]"
              />
              <ZoneAuto
                aria-label="Introduction"
                valeur={b.chapo}
                onChange={(chapo) => maj({ chapo: chapo.replace(/\n/g, " ") })}
                maxLength={MAX.chapo}
                placeholder="Introduction : ce que le lecteur va apprendre, en deux phrases"
                className="mt-4 text-[18px] leading-relaxed text-neutral-700"
              />

              <div className="mt-6">
                {b.blocs.map((bloc, rang) => (
                  <div key={bloc.id}>
                    {insertion(rang)}
                    <section
                      id={`bloc-${bloc.id}`}
                      aria-label={libelleBloc(bloc)}
                      className="group/bloc relative scroll-mt-36 rounded-xl border border-transparent px-3 pb-3 pt-1.5 transition-colors focus-within:border-neutral-200 hover:border-neutral-200 sm:-mx-3"
                    >
                      <div className="mb-1 flex h-7 items-center justify-between gap-2">
                        <span className="text-[12px] text-neutral-400">{libelleBloc(bloc)}</span>
                        <span className="flex items-center opacity-50 group-focus-within/bloc:opacity-100 group-hover/bloc:opacity-100">
                          {bloc.type === "titre" ? (
                            <button
                              type="button"
                              onClick={() => majBloc({ ...bloc, niveau: bloc.niveau === 2 ? 3 : 2 })}
                              className="mr-1 rounded-md px-1.5 py-1 text-[12px] text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
                            >
                              {bloc.niveau === 2 ? "Passer en sous-titre" : "Passer en titre"}
                            </button>
                          ) : null}
                          <button type="button" aria-label="Monter ce bloc" disabled={rang === 0} onClick={() => deplacer(rang, -1)} className={boutonIcone}>
                            <IconeAdmin nom="chevronHaut" className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Descendre ce bloc"
                            disabled={rang === b.blocs.length - 1}
                            onClick={() => deplacer(rang, 1)}
                            className={boutonIcone}
                          >
                            <IconeAdmin nom="chevronHaut" className="size-4 rotate-180" />
                          </button>
                          <button type="button" aria-label="Retirer ce bloc" onClick={() => retirer(bloc)} className={cn(boutonIcone, "hover:text-red-700")}>
                            <IconeAdmin nom="corbeille" className="size-4" />
                          </button>
                        </span>
                      </div>
                      <ChampsBloc
                        bloc={bloc}
                        onChange={majBloc}
                        onSuivant={() => inserer(rang + 1, { type: "texte" })}
                        onMenu={() => setMenu({ rang, remplace: bloc.id })}
                        image={pieces.images[bloc.id]?.apercu}
                        fichier={pieces.fichiers[bloc.id]}
                        onImage={(f, alt) => choisirImage(bloc.id, f, alt)}
                        onFichier={(f) => choisirFichier(bloc.id, f)}
                        {...champsCommuns}
                      />
                      {menu?.remplace === bloc.id ? (
                        <MenuBlocs onChoisir={(t) => inserer(rang, t, bloc.id)} onFermer={() => setMenu(null)} />
                      ) : null}
                    </section>
                  </div>
                ))}
              </div>

              <div className="relative mt-3">
                <button
                  type="button"
                  disabled={b.blocs.length >= MAX.blocs}
                  onClick={() => setMenu({ rang: b.blocs.length })}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 px-4 py-3 text-[14px] text-neutral-600 hover:bg-neutral-50"
                >
                  <IconeAdmin nom="plus" className="size-4" />
                  Ajouter un bloc
                </button>
                {menu?.rang === b.blocs.length && !menu.remplace ? (
                  <MenuBlocs onChoisir={(t) => inserer(b.blocs.length, t)} onFermer={() => setMenu(null)} />
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              <p className="text-[13px] text-neutral-500">
                Le texte français est rappelé au-dessus de chaque champ. L&apos;article paraît en anglais quand tout est traduit ; d&apos;ici là,
                il n&apos;est pas listé sur le site anglais.
              </p>
              <div>
                <Original texte={b.titre} />
                <ZoneAuto
                  lang="en"
                  aria-label="Titre en anglais"
                  valeur={b.anglais.titre}
                  onChange={(titre) => majAnglais({ titre: titre.replace(/\n/g, " ") })}
                  maxLength={MAX.titre}
                  placeholder="Titre en anglais"
                  className="font-butler text-[32px] font-medium leading-[1.15] text-club-950"
                />
              </div>
              <div>
                <Original texte={b.chapo} />
                <ZoneAuto
                  lang="en"
                  aria-label="Introduction en anglais"
                  valeur={b.anglais.chapo}
                  onChange={(chapo) => majAnglais({ chapo: chapo.replace(/\n/g, " ") })}
                  maxLength={MAX.chapo}
                  placeholder="Introduction en anglais"
                  className="text-[18px] leading-relaxed text-neutral-700"
                />
              </div>
              {b.blocs
                .filter((bloc) => !blocVide(bloc) && bloc.type !== "lien")
                .map((bloc) => {
                  const traduction = traduireBloc(bloc, b.anglais.blocs[bloc.id]);
                  const fait = blocTraduit(bloc, b.anglais.blocs[bloc.id]);
                  return (
                    <section key={bloc.id} id={`bloc-${bloc.id}`} aria-label={libelleBloc(bloc)} className="scroll-mt-36 rounded-xl border border-neutral-200 p-4">
                      <p className={cn("mb-2 text-[12px]", fait ? "text-neutral-400" : "text-amber-700")}>
                        {libelleBloc(bloc)}
                        {fait ? "" : ", à traduire"}
                      </p>
                      <ChampsBloc
                        bloc={traduction}
                        original={bloc}
                        onChange={(suivant) =>
                          setB((actuel) => ({
                            ...actuel,
                            anglais: { ...actuel.anglais, blocs: { ...actuel.anglais.blocs, [bloc.id]: suivant } },
                          }))
                        }
                        {...champsCommuns}
                      />
                    </section>
                  );
                })}
              <section className="space-y-4 rounded-xl border border-neutral-200 p-4">
                <h2 className="text-[14px] font-medium text-neutral-900">Image principale, auteur et Google</h2>
                {b.image ? (
                  <>
                    <Champ libelle="Description de l'image principale">
                      {(id) => (
                        <>
                          <Original texte={b.image?.alt} />
                          <input id={id} lang="en" value={b.anglais.imageAlt} onChange={(e) => majAnglais({ imageAlt: e.target.value })} maxLength={160} className={classeChamp} />
                        </>
                      )}
                    </Champ>
                    {b.image.legende ? (
                      <Champ libelle="Légende de l'image principale">
                        {(id) => (
                          <>
                            <Original texte={b.image?.legende} />
                            <input id={id} lang="en" value={b.anglais.imageLegende} onChange={(e) => majAnglais({ imageLegende: e.target.value })} maxLength={MAX.ligne} className={classeChamp} />
                          </>
                        )}
                      </Champ>
                    ) : null}
                  </>
                ) : null}
                {b.auteur?.fonction ? (
                  <Champ libelle="Fonction de l'auteur">
                    {(id) => (
                      <>
                        <Original texte={b.auteur?.fonction} />
                        <input id={id} lang="en" value={b.anglais.fonction} onChange={(e) => majAnglais({ fonction: e.target.value })} maxLength={80} className={classeChamp} />
                      </>
                    )}
                  </Champ>
                ) : null}
                {b.auteur?.bio ? (
                  <Champ libelle="Présentation de l'auteur">
                    {(id) => (
                      <>
                        <Original texte={b.auteur?.bio} />
                        <ZoneAuto id={id} lang="en" valeur={b.anglais.bio} onChange={(bio) => majAnglais({ bio })} maxLength={MAX.bio} className={classeChamp} />
                      </>
                    )}
                  </Champ>
                ) : null}
                <Champ libelle="Titre dans Google" facultatif>
                  {(id) => (
                    <>
                      <input
                        id={id}
                        lang="en"
                        value={b.anglais.titreGoogle}
                        onChange={(e) => majAnglais({ titreGoogle: e.target.value })}
                        maxLength={100}
                        placeholder={b.anglais.titre}
                        className={classeChamp}
                      />
                      <Compteur valeur={(b.anglais.titreGoogle || b.anglais.titre).trim().length} max={TITRE_GOOGLE_MAX} />
                    </>
                  )}
                </Champ>
                <Champ libelle="Description dans Google" facultatif>
                  {(id) => (
                    <>
                      <ZoneAuto
                        id={id}
                        lang="en"
                        valeur={b.anglais.descriptionGoogle}
                        onChange={(descriptionGoogle) => majAnglais({ descriptionGoogle })}
                        maxLength={DESCRIPTION_GOOGLE_MAX + 100}
                        placeholder={b.anglais.chapo}
                        className={cn(classeChamp, "min-h-16")}
                      />
                      <Compteur valeur={(b.anglais.descriptionGoogle || b.anglais.chapo).trim().length} max={DESCRIPTION_GOOGLE_MAX} />
                    </>
                  )}
                </Champ>
              </section>
            </div>
          )}
        </div>

        <aside aria-label="Réglages de l'article">
          <div className="rounded-xl border border-neutral-200 p-4 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <Segments
              libelle="Réglages"
              valeur={panneau}
              onChange={setPanneau}
              options={[
                { valeur: "article", libelle: "Article" },
                { valeur: "google", libelle: `Google ${score} %` },
              ]}
              className="mb-5"
            />
            {panneau === "google" ? (
              <PanneauGoogle b={b} maj={maj} categorie={categorie?.slug ?? ""} adresseFigee={paru} />
            ) : (
              <div className="space-y-5">
                <Champ libelle="Catégorie" requis>
                  {(id) => (
                    <select id={id} value={b.categorie} onChange={(e) => maj({ categorie: e.target.value })} className={classeChamp}>
                      {categorie ? null : <option value="">Choisir…</option>}
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nom}
                        </option>
                      ))}
                    </select>
                  )}
                </Champ>

                <Champ libelle="Image principale" facultatif>
                  {(id) => (
                    <ZoneDepot
                      id={id}
                      accept="image/jpeg,image/png,image/webp"
                      icone="image"
                      invite="Ajouter une image"
                      formats={`${texteFormat(FORMAT_ARTICLE)} conseillé. ${FORMATS_FICHIER_IMAGE}.`}
                      mediatheque="image"
                      fichier={
                        b.image && imageVue
                          ? {
                              // eslint-disable-next-line @next/next/no-img-element
                              vignette: <img src={imageVue} alt="" className="h-12 w-16 shrink-0 rounded-md object-cover" />,
                              nom: b.image.url ? "En ligne" : "Nouvelle",
                              detail: `${b.image.width} × ${b.image.height}`,
                            }
                          : null
                      }
                      onChoisir={(f, alt) => choisirImage(UNE, f, alt)}
                      onRetirer={() => maj({ image: null })}
                    />
                  )}
                </Champ>
                {b.image ? (
                  <>
                    <Champ libelle="Description de l'image" requis>
                      {(id) => (
                        <input
                          id={id}
                          value={b.image?.alt ?? ""}
                          onChange={(e) => maj({ image: b.image && { ...b.image, alt: e.target.value } })}
                          maxLength={160}
                          placeholder="Golfeuse au practice"
                          className={classeChamp}
                        />
                      )}
                    </Champ>
                    <Champ libelle="Légende" facultatif>
                      {(id) => (
                        <input
                          id={id}
                          value={b.image?.legende ?? ""}
                          onChange={(e) => maj({ image: b.image && { ...b.image, legende: e.target.value } })}
                          maxLength={MAX.ligne}
                          className={classeChamp}
                        />
                      )}
                    </Champ>
                  </>
                ) : null}

                <Champ libelle="Signé par">
                  {() => (
                    <Segments
                      libelle="Signé par"
                      valeur={b.auteur ? "personne" : "club"}
                      onChange={(v) => maj({ auteur: v === "club" ? null : { nom: "", fonction: "", bio: "" } })}
                      options={[
                        { valeur: "club", libelle: "Le club" },
                        { valeur: "personne", libelle: "Une personne" },
                      ]}
                    />
                  )}
                </Champ>
                {b.auteur ? (
                  <>
                    <Champ libelle="Nom" requis aide="Demandez son accord à la personne avant de signer de son nom.">
                      {(id) => (
                        <>
                          <input
                            id={id}
                            list={`${id}-liste`}
                            value={b.auteur?.nom ?? ""}
                            onChange={(e) => {
                              const connu = enseignants.find((p) => p.nom === e.target.value);
                              maj({ auteur: b.auteur && { ...b.auteur, nom: e.target.value, fonction: connu?.titre ?? b.auteur.fonction } });
                            }}
                            maxLength={80}
                            className={classeChamp}
                          />
                          <datalist id={`${id}-liste`}>
                            {enseignants.map((p) => (
                              <option key={p.nom} value={p.nom} />
                            ))}
                          </datalist>
                        </>
                      )}
                    </Champ>
                    <Champ libelle="Fonction" facultatif>
                      {(id) => (
                        <input
                          id={id}
                          value={b.auteur?.fonction ?? ""}
                          onChange={(e) => maj({ auteur: b.auteur && { ...b.auteur, fonction: e.target.value } })}
                          maxLength={80}
                          className={classeChamp}
                        />
                      )}
                    </Champ>
                    <Champ libelle="Présentation" facultatif aide="Affichée en bas de l'article.">
                      {(id) => (
                        <ZoneAuto
                          id={id}
                          valeur={b.auteur?.bio ?? ""}
                          onChange={(bio) => maj({ auteur: b.auteur && { ...b.auteur, bio } })}
                          maxLength={MAX.bio}
                          className={cn(classeChamp, "min-h-16 leading-relaxed")}
                        />
                      )}
                    </Champ>
                  </>
                ) : null}

                <Champ libelle="Publication">
                  {(id) => (
                    <>
                      <Segments
                        libelle="Date de publication"
                        valeur={programmer ? "date" : "maintenant"}
                        onChange={(v) => setProgrammer(v === "date")}
                        options={[
                          { valeur: "maintenant", libelle: "Maintenant" },
                          { valeur: "date", libelle: "Une date" },
                        ]}
                      />
                      {programmer ? (
                        <>
                          <input
                            id={id}
                            type="datetime-local"
                            aria-label="Date et heure"
                            value={b.publieLe}
                            onChange={(e) => maj({ publieLe: e.target.value })}
                            className={cn(classeChamp, "mt-2")}
                          />
                          <p className="mt-1.5 text-[12px] text-neutral-500">
                            {future ? "L'article paraîtra tout seul, à quelques minutes près." : "C'est la date affichée sur le site."}
                          </p>
                        </>
                      ) : null}
                    </>
                  )}
                </Champ>

                <Champ libelle="Mots-clés" facultatif aide="Pour la recherche du Journal et le choix des articles liés.">
                  {(id) => (
                    <Etiquettes
                      id={id}
                      valeurs={b.motsCles}
                      suggestions={suggestions}
                      onChange={(motsCles) => maj({ motsCles: motsCles.slice(0, MAX.motsCles) })}
                    />
                  )}
                </Champ>

                <Interrupteur
                  titre="À la une du Journal"
                  texte="En grand, en haut de la page. Un seul article à la fois."
                  actif={b.alaUne}
                  onChange={(alaUne) => maj({ alaUne })}
                />
                <Interrupteur
                  titre="Guide de la catégorie"
                  texte="Le premier article à lire sur ce thème. Un seul par catégorie."
                  actif={b.pilier}
                  onChange={(pilier) => maj({ pilier })}
                />

                {fiche ? (
                  <button
                    type="button"
                    disabled={enCours}
                    onClick={supprimer}
                    className="flex items-center gap-1.5 rounded-md px-1 py-1.5 text-[14px] text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <IconeAdmin nom="corbeille" className="size-4" />
                    Supprimer l&apos;article
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </aside>
      </div>

      {apercu ? (
        <ApercuArticle
          titre={b.titre}
          chapo={b.chapo}
          categorie={categorie?.nom ?? ""}
          image={b.image && imageVue ? { ...b.image, url: imageVue } : null}
          blocs={b.blocs
            .filter((bloc) => !blocVide(bloc))
            .map((bloc) =>
              bloc.type === "image" && bloc.image && pieces.images[bloc.id]
                ? { ...bloc, image: { ...bloc.image, url: pieces.images[bloc.id].apercu } }
                : bloc,
            )}
          cites={Object.fromEntries(articles.map((a) => [a.id, a]))}
          extensions={Object.fromEntries(
            Object.entries(pieces.fichiers).flatMap(([cle, f]) => {
              const extension = extensionAcceptee(f.name);
              return extension ? [[cle, extension]] : [];
            }),
          )}
          onFermer={() => setApercu(false)}
        />
      ) : null}
      {message}
    </>
  );
}
