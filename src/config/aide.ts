import type { NomIconeAdmin } from "@/components/admin/icone-admin";

/**
 * Contenu d'« Aide & contact » : ce que fait chaque écran, les guides pas à pas
 * et les questions qui reviennent. À relire quand un écran du back-office change.
 */

type Ecran = { titre: string; href: string; icone: NomIconeAdmin; sujet: SujetAide; texte: string };

export const sujetsAide = {
  golf: "Golf",
  site: "Site et contenus",
  medias: "Images et fichiers",
  demandes: "Demandes",
  compte: "Compte",
} as const;
export type SujetAide = keyof typeof sujetsAide;

export const ecransAide = {
  accueil: {
    titre: "Accueil",
    href: "/admin",
    icone: "maison",
    sujet: "site",
    texte:
      "Les chiffres du site sur la période choisie (aujourd'hui, 7 jours, 30 jours, saison) : visites, clics sur les inscriptions et la pop-up, appels depuis le site. À droite, ce que voient vos visiteurs en ce moment.",
  },
  demandes: {
    titre: "Demandes",
    href: "/admin/demandes",
    icone: "courrier",
    sujet: "demandes",
    texte:
      "Les messages envoyés depuis la page Contact : adhésion, Académie, événement ou autre question. Chaque demande peut être confiée à une personne et suivie : à traiter, en cours, traitée.",
  },
  statut: {
    titre: "Statut des installations",
    href: "/admin/statut",
    icone: "drapeau",
    sujet: "golf",
    texte:
      "Ce que vos visiteurs voient en haut du site : parcours ouvert ou fermé et état des autres installations. Vous pouvez ajouter une précision, par exemple « 8h – 19h ». « Historique » montre les dernières publications.",
  },
  competitions: {
    titre: "Compétitions",
    href: "/admin/competitions",
    icone: "trophee",
    sujet: "golf",
    texte:
      "Créez une compétition, ouvrez ses inscriptions et publiez ses résultats en PDF. « Ajouter au calendrier » sert aux autres dates du club. La liste s'affiche aussi en calendrier et peut être exportée.",
  },
  tarifs: {
    titre: "Tarifs",
    href: "/admin/tarifs",
    icone: "etiquette",
    sujet: "golf",
    texte:
      "Green fees, carnets, locations, practice, abonnements, Académie et dates des saisons. Un prix modifié ici est mis à jour partout : accueil, pages Tarifs et Académie, FAQ et formulaire de contact.",
  },
  bandeau: {
    titre: "Bandeau d'information",
    href: "/admin/bandeau",
    icone: "bandeau",
    sujet: "site",
    texte:
      "Une ligne en haut de toutes les pages, 90 caractères au plus, avec un bouton si besoin. À afficher pour une fermeture, une compétition ou une nouveauté, puis à masquer.",
  },
  popup: {
    titre: "Pop-up marketing",
    href: "/admin/popup-marketing",
    icone: "megaphone",
    sujet: "site",
    texte:
      "Une fenêtre à l'arrivée sur le site, avec titre, texte, image et bouton. Elle s'affiche entre deux dates. Un visiteur qui la ferme ne la revoit pas pendant 30 jours, sauf si vous la publiez de nouveau.",
  },
  pages: {
    titre: "Pages",
    href: "/admin/pages",
    icone: "page",
    sujet: "site",
    texte:
      "La page s'affiche telle qu'elle est en ligne. Cliquez sur le texte ou l'image à changer : son champ s'ouvre à droite et l'aperçu suit votre saisie. Rien ne part en ligne avant « Publier ».",
  },
  blog: {
    titre: "Blog & Actus",
    href: "/admin/blog",
    icone: "livre",
    sujet: "site",
    texte:
      "Les actualités, courtes, pour la vie du club ; les articles, plus longs, pour le Journal ; et les catégories du Journal. Chaque texte se prépare en brouillon, se programme à une date ou paraît tout de suite.",
  },
  mediatheque: {
    titre: "Médiathèque",
    href: "/admin/mediatheque",
    icone: "image",
    sujet: "medias",
    texte:
      "Les images, documents et vidéos du site, et vos ajouts. Ouvrez un fichier pour voir où il est utilisé. Les fichiers d'origine du site sont protégés. Tout fichier ajouté est public.",
  },
  translate: {
    titre: "Orion Translate",
    href: "/admin/orion-translate",
    icone: "traduction",
    sujet: "site",
    texte:
      "Les langues du site et leur avancement. Relisez et corrigez chaque traduction, retrouvez les textes non traduits ou à revoir. Une langue en brouillon reste invisible pour les visiteurs et pour Google.",
  },
} satisfies Record<string, Ecran>;
export type CleEcran = keyof typeof ecransAide;

export type EntreeAide = {
  titre: string;
  /** Une liste : guide pas à pas ; un texte : question fréquente. */
  reponse: string | string[];
  sujet: SujetAide;
  /** Écran à ouvrir pour le faire. */
  ecran?: CleEcran;
};

export const guidesAide: EntreeAide[] = [
  {
    titre: "Annoncer la fermeture du parcours",
    sujet: "golf",
    ecran: "statut",
    reponse: [
      "Ouvrez « Statut des installations » et changez l'état du parcours.",
      "Cliquez sur « Publier ». Le haut du site est à jour aussitôt.",
      "Pour expliquer la raison, affichez aussi un message dans « Bandeau d'information ».",
      "Pensez à tout remettre en place à la réouverture.",
    ],
  },
  {
    titre: "Créer une compétition",
    sujet: "golf",
    ecran: "competitions",
    reponse: [
      "Dans Compétitions, cliquez sur « Nouvelle compétition ».",
      "Renseignez le nom, la date et la formule, puis les inscriptions, l'affiche et le règlement.",
      "Relisez le récapitulatif et publiez, ou gardez un brouillon pour plus tard.",
    ],
  },
  {
    titre: "Publier les résultats d'une compétition",
    sujet: "golf",
    ecran: "competitions",
    reponse: [
      "Dans Compétitions, ouvrez l'onglet « Terminées ».",
      "Dans le menu de la compétition, choisissez « Publier les résultats ».",
      "Ajoutez le classement en PDF (4 Mo au plus) et, si vous le souhaitez, le nom des vainqueurs.",
      "Pour corriger, choisissez « Remplacer les résultats » : le nouveau PDF prend la place de l'ancien.",
    ],
  },
  {
    titre: "Changer un tarif",
    sujet: "golf",
    ecran: "tarifs",
    reponse: [
      "Ouvrez Tarifs et cliquez sur le prix à modifier.",
      "Vérifiez vos changements avec « Voir les changements ».",
      "Cliquez sur « Publier » : le prix est repris partout sur le site.",
    ],
  },
  {
    titre: "Modifier un texte ou une photo du site",
    sujet: "site",
    ecran: "pages",
    reponse: [
      "Ouvrez Pages et choisissez la page à modifier.",
      "Cliquez sur le texte ou la photo dans l'aperçu. Pour une photo, prenez un fichier sur votre ordinateur ou dans la Médiathèque. Le format conseillé est indiqué.",
      "Vérifiez l'aperçu, sur ordinateur et sur mobile, puis cliquez sur « Publier ».",
    ],
  },
  {
    titre: "Modifier un trou du parcours",
    sujet: "golf",
    ecran: "pages",
    reponse: [
      "Ouvrez Pages, puis « Le parcours ».",
      "Dans « Trou par trou », ouvrez le trou voulu.",
      "Changez le par, le handicap, les distances, le conseil du pro ou le lien YouTube de la vidéo.",
      "Contrôlez les totaux affichés, puis cliquez sur « Publier ».",
    ],
  },
  {
    titre: "Publier une actualité",
    sujet: "site",
    ecran: "blog",
    reponse: [
      "Dans Blog & Actus, cliquez sur « Nouvelle actualité ».",
      "Ajoutez un titre, un texte et, si besoin, une image et un fichier à télécharger.",
      "Publiez tout de suite, choisissez une date de parution ou gardez un brouillon.",
    ],
  },
  {
    titre: "Réutiliser une image ou un PDF",
    sujet: "medias",
    ecran: "mediatheque",
    reponse: [
      "Sous le champ image ou fichier, cliquez sur « Médiathèque ».",
      "Cherchez par nom ou par page, puis cliquez sur le fichier.",
      "Le champ reçoit une copie : l'original reste dans la Médiathèque.",
    ],
  },
  {
    titre: "Répondre à une demande",
    sujet: "demandes",
    ecran: "demandes",
    reponse: [
      "Ouvrez la demande et confiez-la à une personne si besoin.",
      "Un brouillon de réponse est proposé : relisez-le, puis cliquez sur « Répondre par e-mail » ou « Copier cette réponse ».",
      "Une fois la réponse envoyée, cliquez sur « Marquer comme traitée ».",
    ],
  },
];

export const questionsAide: EntreeAide[] = [
  {
    titre: "Quand ma modification est-elle visible sur le site ?",
    sujet: "site",
    reponse:
      "Tout de suite pour le statut, le bandeau, la pop-up, les tarifs, les compétitions, les actualités et les articles. Dans « Pages », comptez une à deux minutes. Si rien n'a changé après cinq minutes, rechargez la page du site en vidant le cache du navigateur (Cmd + Maj + R sur Mac, Ctrl + F5 sur Windows).",
  },
  {
    titre: "Je ne vois pas une nouveauté du back-office",
    sujet: "compte",
    reponse: "Rafraîchissez la page du back-office : Cmd + R sur Mac, Ctrl + R sur Windows.",
  },
  {
    titre: "Comment replier le menu ?",
    sujet: "compte",
    reponse:
      "Sur ordinateur, le bouton à côté du nom du club, en haut à gauche, replie le menu sur ses pictogrammes ou le déplie. Votre choix est retenu sur ce navigateur. Menu replié, le nom d'une rubrique s'affiche quand la souris passe sur son pictogramme.",
  },
  {
    titre: "Puis-je revenir en arrière ?",
    sujet: "site",
    reponse:
      "Avant de publier, « Annuler » efface vos changements en cours. Après la publication, remettez l'ancien texte et publiez de nouveau. Si vous ne l'avez plus, écrivez à Orion : les versions précédentes sont conservées.",
  },
  {
    titre: "Quelles images puis-je envoyer ?",
    sujet: "medias",
    ecran: "mediatheque",
    reponse:
      "Des fichiers JPEG, PNG ou WebP. Ils sont allégés automatiquement : inutile de les préparer. Le format conseillé est indiqué à côté de chaque champ, et l'écran prévient si l'image est trop petite.",
  },
  {
    titre: "Comment changer une vidéo ?",
    sujet: "medias",
    ecran: "pages",
    reponse:
      "Les vidéos du site sont sur YouTube. Publiez la vôtre sur YouTube, en public ou en non répertorié, puis collez son lien dans le champ vidéo de la page.",
  },
  {
    titre: "Pourquoi ne puis-je pas supprimer ce fichier ?",
    sujet: "medias",
    ecran: "mediatheque",
    reponse:
      "Un fichier d'origine du site est protégé : il se remplace là où il est utilisé. Un fichier que vous avez ajouté ne se supprime pas tant qu'un lien y mène : sa fiche indique où. Retirez d'abord ce lien.",
  },
  {
    titre: "Le bandeau peut-il se masquer tout seul ?",
    sujet: "site",
    ecran: "bandeau",
    reponse:
      "Oui, s'il est lié à une compétition : il disparaît une fois la compétition passée. Sinon, il reste affiché jusqu'à ce que vous le masquiez. L'écran vous le précise sous le message.",
  },
  {
    titre: "Faut-il remplir l'anglais ?",
    sujet: "site",
    ecran: "translate",
    reponse:
      "Non. Pour les pages du site, un texte laissé vide s'affiche en français. « Orion Translate » montre ce qu'il reste à traduire ou à revoir. Une actualité ou un article se traduit directement dans son éditeur.",
  },
  {
    titre: "J'ai fermé un article sans l'enregistrer",
    sujet: "site",
    ecran: "blog",
    reponse:
      "Le texte est gardé sur votre appareil au fil de la saisie : rouvrez l'article depuis le même navigateur pour le retrouver. Les images et fichiers non enregistrés sont à choisir de nouveau.",
  },
  {
    titre: "Comment ajouter une page au site ?",
    sujet: "site",
    ecran: "pages",
    reponse:
      "Une nouvelle page se demande à Orion Studio, avec le bouton « Demander une nouvelle page » de l'écran Pages. Orion la conçoit avec vous, pour qu'elle garde le design du site.",
  },
  {
    titre: "Ce que le back-office ne modifie pas",
    sujet: "site",
    reponse: "La mise en page, les menus et les nouvelles fonctions. Pour ces points, écrivez à Orion Studio.",
  },
  {
    titre: "D'où viennent les chiffres de l'accueil ?",
    sujet: "site",
    ecran: "accueil",
    reponse:
      "Le site compte lui-même ses visites, sans cookie et sans conserver d'adresse IP. Les chiffres peuvent donc différer de ceux d'un outil comme Google Analytics.",
  },
  {
    titre: "Comment donner un accès à un collègue ?",
    sujet: "compte",
    reponse: "Écrivez à Orion Studio en précisant l'adresse e-mail professionnelle de votre collègue.",
  },
  {
    titre: "Mon mot de passe ne fonctionne plus",
    sujet: "compte",
    reponse:
      "Vérifiez l'adresse e-mail et la touche majuscule. Si vous avez perdu votre mot de passe, écrivez à Orion Studio pour en recevoir un nouveau. N'envoyez jamais votre mot de passe dans un message.",
  },
];
