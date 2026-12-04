# menu-cantine-pwa

PWA personnelle qui affiche le menu des cantines de la Ville de Toulouse, à partir des données ouvertes de Toulouse Métropole (même source que https://data.toulouse-metropole.fr/pages/menu-cantine/).

## État actuel

- Bande de jours lun.–ven. sous les flèches de semaine : un jour affiché à la fois (midi et goûter), point sous les jours qui ont un menu ; ouverture sur aujourd'hui (heure de Paris), le week-end sur le premier jour avec menu de la semaine suivante. Un jour sans menu affiche « Pas de cantine ce jour-là » et le prochain menu de la semaine.
- Glisser du doigt (ou flèches ← → du clavier sur la bande) : jour suivant ou précédent, avec passage à la semaine voisine après vendredi ou avant lundi. Les flèches de l'en-tête changent de semaine. Une seule requête par semaine et par public, gardée pendant la session.
- Public (Maternelle ou Primaire) dans une puce rectangulaire (coins arrondis de 8 px, comme les boutons) de la barre du haut. Aucune forme ronde dans l'appli : puce, badge, sélecteur de thème, compteur et point des jours sont tous à coins droits ou légèrement arrondis.
- Carte du jour : encadré « Plat · midi » avec le ou les plats en grand (empilés s'il y en a deux) et les légumes en « + … » ; entrée, laitage, dessert et pain en tuiles sur deux colonnes ; ligne « Allergènes du midi » une fois la composition chargée ; goûter en bas.
- Pastille « Végétarien » déduite du libellé (« veggie », « végé… ») : indicative, la source ne le dit pas ; le volet le précise.
- Public au choix (maternelle ou primaire), mémorisé sur l'appareil. Les menus « adultes » ne sont plus proposés : leur menu du midi est le même que celui des enfants (comparé sur les noms de plats du 23/11 au 31/12/2026, seuls 2 plats du midi diffèrent en primaire).
- Pastilles sous chaque plat : labels (Bio, Label Rouge, IGP, HVE, MSC…) et 14 allergènes réglementaires ; toucher un plat ouvre le détail par ingrédient.
- Réglages, en sections : **allergènes à surveiller** (les 14, en cases à cocher sur deux colonnes avec les exemples de l'annexe II du règlement 1169/2011, ou directement depuis le détail d'un plat avec Annuler ; pastilles marquées en rouge foncé et bandeau « Gluten dans 3 plats du jour » sur la carte, indicatif) ; **affichage** (goûter, pastilles bio et labels, en cases à cocher) ; **apparence** (Système, Clair ou Sombre, sur une ligne) ; **données** (heure du menu chargé, en heure de Paris, et Actualiser) ; **À propos** centré (logo, mention, version déployée en gris). Le volet se ferme aussi en glissant la poignée vers le bas.
- Hors ligne : les 4 dernières semaines consultées (menus et allergènes) restent lisibles, avec un bandeau qui dit de quand date la copie ; une semaine jamais vue affiche l'erreur et « Réessayer ».
- Allergènes indicatifs : la source a des trous, vérifier auprès de la cantine en cas de besoin médical.

## Installation

Ouvrir https://antoniman31.github.io/menu-cantine-pwa/ dans Chrome sur Android, menu ⋮ › « Ajouter à l'écran d'accueil ».

## Données

API Opendatasoft de Toulouse Métropole, jeux `menus`, `plats-extrait-de-datameal` et `denrees-extrait-de-datameal`, lus directement par la page (aucun serveur).
