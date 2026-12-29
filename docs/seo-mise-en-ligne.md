# SEO — ce qui est en place et check-list de mise en ligne

Domaine officiel : **https://www.chateaularcgolfclub.com** (avec www).

## En place dans le code

| Point | Détail |
| --- | --- |
| Titres et descriptions | Uniques par page, ciblés « golf 18 trous / Aix-en-Provence / Fuveau / Sainte-Victoire », 45 à 60 caractères pour les titres (gabarit « … \| Château l'Arc Golf Club »), 135 à 160 pour les descriptions. |
| Balise canonique | Propre à chaque page (`lib/seo.tsx`). L'ancienne version renvoyait toutes les pages vers l'accueil. |
| Open Graph et Twitter | Titre, description et image 1200 × 630 par page (`public/og/`, `scripts/generer-og.mjs`) ; affiche pour les compétitions. |
| Indexation | Les pages sans contenu ne sont pas indexées. Articles, thèmes et actualités entrent seuls dans le sitemap à leur parution : rien à renvoyer à Google. |
| Sitemap | `/sitemap.xml` : pages indexables et compétitions publiées, avec leurs images. |
| robots.txt | Ouvert, sauf `/admin`, `/api/` et l'aperçu de l'éditeur (`?edit`). Prévisualisations Vercel : tout fermé. |
| Hors domaine officiel | En-tête `X-Robots-Tag: noindex` sur toute autre adresse (`*.vercel.app`, prévisualisations) : pas de contenu dupliqué. Back-office toujours en noindex. |
| Français et anglais | Site complet en `/en` avec adresses traduites ; `hreflang` réciproques (fr, en, x-default), présents aussi dans le sitemap. |
| IA (GEO, AEO) | `/llms.txt` : présentation, tarifs, pages clés, articles et actualités, en français et en anglais. Réponses de la FAQ et tarifs lisibles dans le HTML. |
| Données structurées | Accueil : `GolfCourse` + `SportsActivityLocation` (adresse, coordonnées, téléphone, équipements) et `WebSite`. Fil d'Ariane (`BreadcrumbList`) sur les pages à bannière. `SportsEvent` sur chaque compétition (date, lieu, droit de jeu). `FAQPage` sur la FAQ. |
| Structure | Un seul H1 par page, hiérarchie H1 → H2 → H3, `lang` selon la langue de la page, toutes les images avec un attribut `alt`, aucun lien interne cassé (audit automatisé). |
| Journal et actualités | Titre et description Google par article et par thème, `BlogPosting` (+ `FAQPage`) rattaché au `Blog` du Journal, `NewsArticle` pour les actualités. Au-delà de 65 caractères, le nom du club est retiré du titre (`src/lib/titre-google.ts`). Rubrique vide ou article non traduit : `noindex`. |
| Flux RSS | `/rss.xml` (français) et `/rss-en.xml` (anglais) : 30 derniers articles et actualités, annoncés dans l'en-tête des pages dès qu'il y a du contenu dans la langue. |
| Performance | Image de bannière (LCP) chargée en priorité, images en WebP aux bonnes tailles, police en `display: swap`, pas de fichier inutile embarqué côté serveur. |
| URL | Une seule version par page : « / » final supprimé en 301, ancien site redirigé en 301 (`docs/plan-redirections-301.md`). |
| Icônes | Favicon SVG, icône Apple 180 px, manifeste web avec icônes 192 et 512 px. |

## À faire à la mise en ligne

1. ✅ (24/12/2026) **Vercel → Settings → Domains** : ajouter `www.chateaularcgolfclub.com` (domaine principal) et `chateaularcgolfclub.com` en redirection permanente vers le www. Mettre à jour les DNS chez le registraire selon les indications de Vercel.
2. ✅ (24/12/2026) Adresse officielle fixée dans le code (`DOMAINE_CANONIQUE`, `src/config/site.ts`) : plus aucune variable Vercel à régler. `NEXT_PUBLIC_SITE_URL` ne sert qu'en local.
3. **Google Search Console** : propriété de domaine `chateaularcgolfclub.com` (vérification DNS), ou balise meta via la variable `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`. Soumettre `https://www.chateaularcgolfclub.com/sitemap.xml`. Même chose dans Bing Webmaster Tools (import depuis Search Console).
4. **Fiche Google Business Profile** : vérifier que l'URL du site pointe vers `https://www.chateaularcgolfclub.com/` (sans `/fr/`), et que le nom, l'adresse et le téléphone sont identiques à ceux du site.
5. **Contrôles** : test des résultats enrichis de Google sur l'accueil, `/competitions/<une-competition>` et `/faq` ; PageSpeed Insights sur l'accueil (mobile).
6. **Suivi les 4 premières semaines** : rapport « Pages » de Search Console (404 éventuels à rediriger), positions sur « golf Aix-en-Provence », « golf Fuveau », « golf Sainte-Victoire », « école de golf Aix ».

## À compléter côté contenu (impact SEO fort)

- Créer les pages encore absentes (restaurant, groupe et privatisation, devenir membre, proshop…) et les ajouter au sitemap.
- Practice : nombre de postes, dont couverts (`ENTRAINEMENT_PARAGRAPHES`).
- Après une modification de texte dans l'admin, relancer Orion Translate : l'anglais ne suit pas tout seul.
- Compléter les réseaux sociaux du club (LinkedIn, TikTok, YouTube : `reseaux` dans `src/config/site.ts`) : ils alimentent `sameAs` des données structurées.
- Ajouter les horaires d'ouverture de l'accueil (données structurées `openingHours`).
- Publier régulièrement dans le Journal, et traduire les articles en anglais : sans traduction, ils restent hors de l'index anglais.

Publicité : voir `docs/sea-google-ads.md`.
