# menu-cantine-pwa

PWA personnelle qui affiche le menu des cantines de la Ville de Toulouse, à partir des données ouvertes de Toulouse Métropole (même source que https://data.toulouse-metropole.fr/pages/menu-cantine/).

## État actuel

- Numéro de semaine ISO 8601 (« Semaine 49 ») au-dessus des dates. Bouton flottant « Aujourd'hui » (posé 4 px au-dessus du pied de la fiche, au plus bas sans le recouvrir ; au défilement le texte glisse vers la droite et il ne reste que l'icône, le texte revient en haut de page) dès qu'on s'éloigne de la vue d'ouverture (semaine ou jour) ; il y ramène. Le week-end, la vue d'ouverture est la semaine suivante.
- Vue « Semaine » (bouton « J/S » à droite du public, choix mémorisé ; glisser change de semaine) : une carte par jour, même contenu et même style que la fiche jour en plus petit (rail de date jaune à gauche, blocs Entrée / Plat · midi / Dessert / Goûter, pastilles, ⚠ des allergènes surveillés, « Allergènes du midi » en pied, mention permanente en bas) ; un appui sur un jour ouvre ce jour en vue Jour.
- Recherche d'un plat (loupe entre thème et Réglages, volet du bas) : dans les menus chargés et ceux gardés sur l'appareil, sans accent ni majuscule ; un appui sur un résultat ouvre ce jour.
- Bande de jours lun.–ven. sous les flèches de semaine : un jour affiché à la fois (midi et goûter), jours sans menu grisés et non cliquables (la flèche et le glisser sautent ces jours) ; ouverture sur aujourd'hui (heure de Paris), le week-end sur vendredi (dernier jour avec menu) de la semaine en cours, jusqu'à dimanche 14 h (Paris) ; à partir de dimanche 14 h, premier jour avec menu de la semaine suivante. Un jour sans menu affiche « Pas de cantine ce jour-là » et le prochain menu de la semaine.
- Glisser du doigt (ou flèches ← → du clavier sur la bande) : jour suivant ou précédent, avec passage à la semaine voisine après vendredi ou avant lundi. Les flèches de l'en-tête changent de semaine. Une seule requête par semaine et par public, gardée pendant la session.
- En-tête : icône de l'appli (icon-192.png, locale, décorative, jaune occitan #FFD800 sur rouge #C1000A, codes du drapeau de l’Occitanie) puis « Menu Cantine » avec le sous-titre « Toulouse » dans le même jaune. Public : deux boutons rectangulaires côte à côte (Maternelle | Primaire), le choix est en blanc ; sur téléphone ils ont leur propre ligne, dès 640 px ils passent entre le titre et les boutons. Bouton thème (icône Material : système, clair, sombre) à gauche de Réglages, un appui passe au suivant. Aucune forme ronde dans l'appli.
- Carte du jour, compacte pour tenir sur un téléphone (384×832 px) sans faire défiler : une ligne par service (titre à gauche, plats à droite), dans l'ordre entrée, plat (en vedette, plats en grand séparés par « ou » quand il y en a deux, légumes en « + … » répétés sous chaque plat, pain), dessert (avec le laitage), goûter (si l'option est active). En pied, collé en bas de l'écran : allergènes du midi, puis la mention permanente « Allergènes indicatifs : en cas de doute, demande à la cantine. »
- Pastille « Végétarien » déduite du libellé (« veggie », « végé… ») : indicative, la source ne le dit pas ; le volet le précise.
- Public au choix (maternelle ou primaire), mémorisé sur l'appareil. Les menus « adultes » ne sont plus proposés : leur menu du midi est le même que celui des enfants (comparé sur les noms de plats du 23/11 au 31/12/2026, seuls 2 plats du midi diffèrent en primaire).
- Pastilles sous chaque plat : labels (Bio, Label Rouge, IGP, HVE, MSC…) et 14 allergènes réglementaires ; toucher un plat ouvre le détail par ingrédient.
- Réglages, en sections : **allergènes à surveiller** (section repliable par un chevron, repliée par défaut, compteur visible, état gardé ; les 14, en cases à cocher sur deux colonnes avec les exemples de l'annexe II du règlement 1169/2011, ou directement depuis le détail d'un plat avec Annuler ; pastilles marquées en rouge foncé et bandeau « Gluten dans 3 plats du jour » sur la carte, indicatif) ; **affichage** (goûter, pastilles bio et labels, en cases à cocher) ; **apparence** (Système, Clair ou Sombre, sur une ligne) ; **données** (heure du menu chargé, en heure de Paris, et Actualiser) ; **À propos** centré (logo, mention, version déployée en gris). Le volet se ferme aussi en glissant la poignée vers le bas.
- Préchargement : à l'ouverture, les deux semaines à venir du public choisi sont chargées en silence (une erreur est ignorée) et entrent dans l'historique, sans que tu les ouvres.
- Hors ligne : les semaines consultées (menus et allergènes) restent lisibles, selon la durée choisie dans Réglages (jusqu’à 2 000 réponses en « Illimité »), avec un bandeau qui dit de quand date la copie ; une semaine jamais vue affiche l'erreur et « Réessayer ».
- Réglages › Données : heure du chargement, Actualiser, **Garder les anciens menus** (liste : 1, 2, 3 semaines, 1 ou 2 mois, ou **Illimité** = tout depuis la première connexion, plafonné à 2 000 réponses, les plus anciennes partant en premier ; 1 mois par défaut ; durée comptée depuis le dernier enregistrement de la semaine ; les plus vieux sont supprimés du cache), ligne « Enregistré : N semaines, taille » et « Vider l'historique » (deux appuis). Les menus passés ne sont plus publiés par la mairie : seul l'appareil les garde, et le navigateur peut vider ce stockage s'il manque de place.
- Pastilles d'allergènes colorées par famille (blé, œuf, lait, graines et noix, mer, légumineuses, céleri/moutarde, sulfites), texte toujours écrit.
- Allergènes indicatifs : la source a des trous, vérifier auprès de la cantine en cas de besoin médical.

## Installation

Ouvrir https://antoniman31.github.io/menu-cantine-pwa/ dans Chrome sur Android, menu ⋮ › « Ajouter à l'écran d'accueil ».

## Données

API Opendatasoft de Toulouse Métropole, jeux `menus`, `plats-extrait-de-datameal` et `denrees-extrait-de-datameal`, lus directement par la page (aucun serveur).
