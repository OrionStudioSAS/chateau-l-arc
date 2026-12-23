# SEA — plan Google Ads prêt à lancer

À lancer **après** la bascule du domaine : les annonces doivent mener à `https://www.chateaularcgolfclub.com`.
Aucun volume de recherche ni coût par clic n'est indiqué ici : à relever dans l'outil de planification des mots clés, une fois le compte Google Ads du club créé.

## Réglages de campagne

| Réglage | Valeur conseillée |
| --- | --- |
| Type | Réseau de Recherche uniquement (décocher Display et partenaires) |
| Zone FR | Rayon de 40 km autour de Fuveau, option « Présence » (personnes situées dans la zone) |
| Zone EN | Mêmes villes, option « Présence ou intérêt », langue du navigateur : anglais |
| Mots clés | Expression `"…"` et exact `[…]` au départ, pas de requête large |
| Enchères | « Maximiser les clics » avec un CPC plafond, puis « Maximiser les conversions » une fois les conversions mesurées |
| Modèle de suivi | `?utm_source=google&utm_medium=cpc&utm_campaign=…` (le marquage automatique `gclid` suffit aussi) |

## Groupes d'annonces

| Groupe | Mots clés | Page d'arrivée |
| --- | --- | --- |
| Green fee | "golf aix en provence", "green fee aix en provence", "golf 18 trous aix", "golf 9 trous aix", "golf fuveau", "parcours golf sainte victoire" | `/tarifs` |
| Cours | "cours de golf aix en provence", "école de golf aix", "apprendre le golf aix", "carte verte golf aix", "stage golf enfant aix" | `/academie` |
| Abonnement | "abonnement golf aix en provence", "devenir membre golf aix", "abonnement golf bouches du rhône" | `/tarifs#abonnements` |
| Marque | "château l'arc golf", "golf château l'arc", "golf chateau de l'arc fuveau" | `/` |
| Anglais | "golf near aix en provence", "golf course provence", "green fee aix en provence", "golf near marseille", "golf lessons aix en provence" | `/en/rates`, `/en/academy` |

**Mots clés à exclure :** mini golf, minigolf, volkswagen, vw, golf 7, golf 8, gti, occasion, voiture, emploi, recrutement, jeu vidéo, gratuit, mariage, météo.

## Annonces

Limites de Google : 30 caractères par titre, 90 par description. Longueurs vérifiées.

**Green fee**
- Titres : Golf 18 trous près d'Aix · Château l'Arc Golf Club · Green fee 9 ou 18 trous · Réservez votre départ · Face à la Sainte-Victoire · Signé Robert Trent Jones II
- Descriptions :
  - Un par 70 de 5 817 m entre pins et garrigue, à 15 minutes d'Aix. Réservation en ligne.
  - Green fees 9 et 18 trous, voiturettes et practice. Choisissez votre départ en ligne.

**Cours**
- Titres : Cours de golf près d'Aix · Académie Château l'Arc · Apprenez le golf à Fuveau · Stages enfants et adultes · Préparez votre carte verte
- Descriptions :
  - Cours individuels, stages et école de golf avec des enseignants diplômés d'État.
  - Débutant ou confirmé, progressez face à la Sainte-Victoire. Contactez l'Académie.

**Abonnement**
- Titres : Abonnement golf près d'Aix · Devenez membre du club · Golf 7j/7 toute l'année · Château l'Arc Golf Club
- Descriptions :
  - Parcours 18 trous, compétitions et vie de club à 15 minutes d'Aix-en-Provence.
  - Formules individuel, duo, moins de 40 ans et juniors. Consultez les tarifs en ligne.

**Anglais**
- Titres : Golf near Aix-en-Provence · Château l'Arc Golf Club · 18-Hole Golf in Provence · Book Your Tee Time Online · Robert Trent Jones II Design
- Descriptions :
  - Par 70, 5,817 m, among pines and garrigue, 15 minutes from Aix. Book online.
  - 9 or 18 holes with views of the Sainte-Victoire. Buggies and driving range on site.

**Liens annexes :** Tarifs `/tarifs` · Le parcours `/le-parcours` · L'Académie `/academie` · Compétitions `/competitions` · Contact `/contact`. Ajouter l'extension d'appel et l'extension de lieu (fiche Google Business Profile reliée).

## Mesure

- **En place, sans cookie :** le back-office (Accueil → Sources de trafic) compte à part les visites « Annonces payantes », reconnues au `gclid` (ou `gbraid`, `wbraid`, `msclkid`) ou à `utm_medium=cpc`. Les réservations, appels et demandes sont comptés pour l'ensemble du site, sans lien avec la source.
- **Pas en place :** le suivi des conversions de Google Ads. Il dépose des cookies : il faudrait un bandeau de consentement (Consent Mode) et une mise à jour de la politique de confidentialité, qui indique aujourd'hui qu'aucun cookie publicitaire n'est utilisé.
- La réservation se fait sur un site externe : la vente elle-même n'est pas mesurable sans l'accord de ce prestataire.
