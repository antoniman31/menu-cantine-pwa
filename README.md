# menu-cantine-pwa

PWA personnelle qui affiche le menu des cantines de la Ville de Toulouse, à partir des données ouvertes de Toulouse Métropole (même source que https://data.toulouse-metropole.fr/pages/menu-cantine/).

## État actuel

- Onglets « Aujourd'hui », « Demain » (prochain jour avec menu) et « Semaine » ; ouverture sur Aujourd'hui (heure de Paris), « Pas de cantine aujourd'hui » suivi du prochain menu les jours sans cantine.
- Semaine jour par jour, midi et goûter ; flèches ou glissement du doigt pour changer de semaine (dans les autres onglets, le glissement change d'onglet).
- Public au choix (maternelle, primaire, adultes maternelle, adultes primaire), mémorisé sur l'appareil.
- Pastilles sous chaque plat : labels (Bio, Label Rouge, IGP, HVE, MSC…) et 14 allergènes réglementaires ; toucher un plat ouvre le détail par ingrédient.
- Réglages : thème Système, Clair ou Sombre ; À propos avec la version déployée ; dernier menu consulté lisible hors ligne.
- Allergènes indicatifs : la source a des trous, vérifier auprès de la cantine en cas de besoin médical.

## Installation

Ouvrir https://antoniman31.github.io/menu-cantine-pwa/ dans Chrome sur Android, menu ⋮ › « Ajouter à l'écran d'accueil ».

## Données

API Opendatasoft de Toulouse Métropole, jeux `menus`, `plats-extrait-de-datameal` et `denrees-extrait-de-datameal`, lus directement par la page (aucun serveur).
