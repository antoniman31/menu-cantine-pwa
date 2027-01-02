# Journal

### Création de la PWA — 04/12/2026

Page unique qui lit le jeu `menus` de Toulouse Métropole : semaine en cours, sélecteur de public, midi et goûter, service worker réseau d'abord avec cache en secours, manifest et icônes provisoires. Hébergement GitHub Pages (dépôt passé en public). PR #1.

### Icône aux couleurs occitanes — 04/12/2026

Icône Material Symbols « restaurant » (arrondie) jaune `#FFD100` sur rouge `#D52B1E`, déclarée maskable ; barre et `theme-color` en rouge ; cache `v2`. Couleurs du drapeau occitan approximées, sans nuancier officiel vérifié. PR #2.

### Audit UI/UX — 04/12/2026

Audit selon m3.material.io, developer.android.com/design et web.dev. Corrigés : zones tactiles 48 px, contraste du rouge en mode sombre (`#FF8A80`), badge « Aujourd'hui » (plus seulement la couleur), annonces `role="status"`, seule la navigation de semaine reste fixe, bouton « Réessayer », focus visible, zones sûres latérales et basses, typographie des dates. PR #3.

### Allergènes, labels et détail par ingrédient — 04/12/2026

Liaison `menus` → `plats-extrait-de-datameal` → `denrees-extrait-de-datameal` (2 requêtes de plus par semaine). Pastilles labels et allergènes sous chaque plat, volet `<dialog>` avec le détail par ingrédient (fermeture par bouton, toucher hors volet, geste retour). Cas corrigé : lignes sans `code_denree` où la recette est l'ingrédient. Cache `v3`. PR #4.

Note : les PR #2 à #4 ont été fusionnées sans CI et hors brouillon, avant le passage sous les règles communes.

### Passage sous les règles communes — 04/12/2026

Antoni revient sur la demande de départ (« ne pas respecter les règles communes ») : le dépôt les suit désormais. Ajout de `CLAUDE.md` (bloc commun et règles propres), `JOURNAL.md`, `RESTE-A-FAIRE.md`, `README.md` réécrit en état actuel.

### Tests et CI — 04/12/2026

Lint `html-validate` (règles recommandées, sans exception) + `node --check` sur `sw.js` et le script embarqué ; 4 erreurs HTML corrigées (`type="button"`, titre du volet vide). Tests `@playwright/test` 1.65.2 avec fausse API et heure figée : affichage, pastilles, volet, semaines et public, erreur réseau, zones tactiles 48 px, contraste 4,5:1 (3:1 pour un glyphe d'icône) en clair et sombre, texte à 200 %. Vus échouer sur le code d'avant l'audit (cibles de 36-38 px, contraste sombre 3,29:1). CI : jobs `rapide` et `lourd` (sauté si seuls des `.md` changent).

### Conformité « Design » — 04/12/2026

Jetons CSS pour couleurs, tailles et espacements ; thème Système/Clair/Sombre choisi dans Réglages (appliqué avant l'affichage, mémorisé) ; Réglages › À propos « Fait par AntoniMan31/Claude Code » + version injectée au déploiement ; icônes Material Symbols arrondies en SVG embarqué (flèches, fermer, réglages) ; dates en heure de Paris quel que soit le fuseau de l'appareil, jours calculés à midi UTC ; messages d'erreur qui disent quoi faire ; échec du stockage signalé à l'écran ; animations coupées si le système le demande ; déploiement Pages par la CI après tests verts. 9 tests ajoutés, vus échouer sur le code d'avant. Cache `v5`.

### Déploiement par la CI vérifié — 04/12/2026

Premier run sur main après le lot C : lint, tests et déploiement verts ; le site en ligne affiche la version `2ca552c · 04/12/2026 17:52`. La source Pages accepte déjà le déploiement par Actions : aucun réglage à faire.

### Vues Aujourd'hui / Demain et glissement — 04/12/2026

Onglets « Aujourd'hui · Demain · Semaine » (motif ARIA tabs, flèches du clavier), ouverture sur Aujourd'hui. Les vues jour lisent 14 jours à partir d'aujourd'hui (heure de Paris) via `menus/exports/json` ; « Demain » montre le prochain jour avec menu, marqué « Demain » seulement si c'est le lendemain. Glissement horizontal d'au moins 60 px (et 1,5 fois plus horizontal que vertical) : change d'onglet, ou de semaine dans l'onglet Semaine ; `touch-action: pan-y` laisse le défilement vertical au navigateur. Variante A de la maquette, validée par Antoni. 9 tests ajoutés, vus échouer avant ; tests existants passés par l'onglet Semaine. Cache `v6`.

### Audit UI/UX : mise aux règles communes — 04/12/2026

Couleurs (rouge `#D52B1E`, jaune `#FFD100`) inchangées : elles sont celles de Toulouse. Ajouts : logo AM.31 dans Réglages › À propos (trois masques PNG teintés par `--acc`, bouton de 48 px, double appui sous 350 ms pour alterner avec le bleu d'origine) ; mention permanente « Allergènes indicatifs » sous les onglets ; en-tête borné et semaine sur deux colonnes dès 840 px ; service worker qui ne garde plus que la coque et la dernière réponse des menus ; manifeste avec icônes `any` et `maskable` séparées, `id`, `description` et fond sombre ; jetons `--hair`, `--ring`, `--gap-xs` à la place des 1 px / 2 px écrits en dur. Les media queries gardent 640 et 840 px écrits (elles ne lisent pas les variables). `CACHE` passe à `cantine-v7`. Qualité : 6 nouveaux tests, tous vus échouer sur l'ancien code, 33 tests verts, lint vert.

### Règles communes mises à jour — 04/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 654227d), par la propagation automatique.

### Bande de jours et puce du public — 04/12/2026

Piste 2 des maquettes UI, validée par Antoni. Les onglets « Aujourd'hui / Demain / Semaine » du lot D sont retirés, remplacés par une bande lun.–ven. sous les flèches de semaine (boutons `role=tab` de 48 px au moins, point sous les jours avec menu, nom accessible « jeudi 3 décembre, menu publié »). Un seul jour est affiché ; la vue « semaine sur deux colonnes » dès 840 px disparaît avec elle (le test « grand écran » vérifie désormais que l'en-tête et la carte du jour restent bornés). Glisser ou flèches du clavier : jour par jour, avec passage à la semaine voisine aux bords. Une requête par semaine et par public, gardée en mémoire ; la composition (allergènes, labels) se cumule et décore le jour affiché. Le public passe dans une puce (select natif conservé) à côté des réglages ; le titre devient « Cantine » pour laisser la place. `CACHE` passe à `cantine-v8`. Qualité : tests de `vues.spec.mjs` réécrits (12), tous vus échouer sur l'ancien code ; 35 tests verts, lint vert.

### Plat en vedette et pastille Végétarien — 04/12/2026

Piste 3 des maquettes UI, validée par Antoni (deux plats empilés). La carte du jour met le ou les plats (catégorie 02) dans un encadré « Plat · midi », les légumes (03) dessous en « + … » ; entrée, laitage, dessert et pain passent en tuiles sur deux colonnes ; une ligne « Allergènes du midi » n'apparaît qu'une fois la composition d'au moins un plat connue (sinon rien, pour ne pas laisser croire « aucun allergène ») ; le goûter reste en bas. Chaque plat reste un bouton de 48 px au moins qui ouvre le volet. Pastille « Végétarien » (icône eco) quand le libellé contient « veggie » ou « végé… », accents ignorés ; le volet affiche « Végétarien : déduit du libellé, indicatif ». Fausse API : un deuxième plat veggie et des légumes le jeudi. `CACHE` passe à `cantine-v9`. Qualité : 8 nouveaux tests (`vedette.spec.mjs`), tous vus échouer sur l'ancien code ; 43 tests verts, lint vert.

### Cache hors ligne réparé — 04/12/2026

Le service worker ne gardait que les réponses `menus/records`, alors que l'appli appelle `menus/exports/json` depuis le lot D : hors ligne, plus aucun menu. Il garde désormais les réponses `exports/json` de la mairie (menus, plats, denrées) dans un cache à part, `cantine-donnees`, qui survit aux mises à jour de l'appli et se limite à 12 réponses (les 4 dernières semaines vues). Chaque copie porte son heure d'enregistrement (en-tête `x-sauve-le`) : servie hors ligne, l'appli affiche « Hors ligne : menu enregistré le … à … » (heure de Paris). La coque est rangée sous une clé sans paramètres. `CACHE` passe à `cantine-v10`. Qualité : 3 tests avec le vrai service worker (`horsligne.spec.mjs`) ; les deux nouveaux vus échouer sur l'ancien code, le garde-fou « semaine jamais vue » vu échouer sur une version cassée exprès ; 46 tests verts, lint vert.

### Réglages réorganisés et nouveaux réglages — 04/12/2026

Maquette A validée par Antoni (sans « ouvrir sur demain »). Volet en sections : Allergènes à surveiller, Affichage, Apparence, Données, À propos, avec une poignée (glisser vers le bas de 60 px au moins ferme le volet, comme le volet de détail). Allergènes surveillés : 14 boutons `aria-pressed`, stockés en JSON sous `surveilles` (valeur relue comme non fiable : seules les clés connues sont gardées) ; pastilles marquées (fond foncé, icône Material « warning ») sur la carte et dans le volet, bandeau « … dans N plats du jour » seulement si un plat en contient d'après la composition, mention « l'absence d'alerte ne garantit rien ». Affichage : interrupteurs natifs (`role=switch`) pour le goûter et les pastilles de labels (les allergènes et Végétarien restent). Apparence : les trois boutons radio natifs côte à côte. Données : « Menu chargé le … à … » (heure de Paris, ou heure d'enregistrement hors ligne) et Actualiser, qui vide la mémoire de session et recharge. Pastilles en `nowrap`. `CACHE` passe à `cantine-v11`. Qualité : 10 tests (`reglages.spec.mjs`) ; vus échouer sur l'ancien code, les deux garde-fous (pas de bandeau sans plat concerné, poignée) sur une version cassée exprès ; 55 tests verts, lint vert.

### À propos centré — 04/12/2026

Demande d'Antoni (« tout centré »). Dans Réglages › À propos, le titre, le logo AM.31, la mention et la version sont centrés et empilés ; la version passe en gris, plus petite. Le texte et le bouton logo de 48 px ne changent pas. `CACHE` passe à `cantine-v12`. Qualité : 1 test (axe commun à 2 px près, logo de 48 px au moins), vu échouer sur l'ancien code (écart de 143 px) ; 56 tests verts, lint vert.

### Sélecteur d'allergènes revu — 04/12/2026

Maquettes A et C validées par Antoni. Dans Réglages, les 14 pastilles deviennent des cases à cocher natives sur deux colonnes (48 px au moins), dans un ordre fixe, les plus courants d'abord : cocher ne déplace rien. Un compteur suit le titre. Sous le gluten, le lait, les fruits à coque et les sulfites, un exemple repris de l'annexe II du règlement (UE) 1169/2011, vérifié sur justice.fr et sante.fr (EUR-Lex refuse les accès automatiques) ; les autres allergènes n'ont pas de précision dans le texte. Dans le détail d'un plat, un bouton par allergène du plat (48 px, `aria-pressed`) le met sous surveillance ou l'en retire, avec un message « Gluten surveillé · Annuler » de 6 s, rangé dans le volet (hors du volet, il serait inerte derrière la fenêtre modale). Écart avec la maquette C : les boutons sont regroupés en tête du volet au lieu d'être les petites pastilles des ingrédients, trop petites pour 48 px. `CACHE` passe à `cantine-v13`. Qualité : 2 tests ajoutés et 2 réécrits, vus échouer sur l'ancien code ; 58 tests verts, lint vert.

### Formes rectangulaires — 04/12/2026

Retour d'Antoni sur son S26 : la puce du public était une pilule alors que le reste est rectangulaire. Elle prend le rayon des boutons (`--r-m`, 8 px) ; le badge « Aujourd'hui » prend celui des pastilles du menu (`--r-s`, 4 px). Restent en pilule, sans avoir été demandés : le sélecteur de thème (Réglages) et le compteur d'allergènes. `CACHE` passe à `cantine-v14`. Qualité : 1 test (rayons comparés à ceux des boutons et des pastilles), vu échouer sur l'ancien code (999 au lieu de 8) ; 59 tests verts, lint vert.

### Toutes les formes en rectangle — 04/12/2026

Suite du retour d'Antoni (« tout en rectangle pour être harmonieux, boutons on/off compris »). Dans Réglages : le sélecteur de thème prend le rayon des boutons (8 px), le compteur d'allergènes et la poignée celui des pastilles (4 px), les interrupteurs goûter et labels sont remplacés, à la demande d'Antoni, par des cases à cocher natives comme celles des allergènes (rectangulaires par nature, plus de rond à dessiner). Sur l'écran principal, le point sous les jours avec menu devient un petit carré. Le jeton `--r-pill` n'est plus utilisé : retiré. `CACHE` passe à `cantine-v15`. Qualité : un test dans Réglages (aucun rayon ≥ 100 px, goûter et labels en cases natives de 48 px) et une assertion sur l'écran principal, vus échouer sur l'ancien code ; 60 tests verts, lint vert.

### Menus adultes retirés — 04/12/2026

Demande d'Antoni : « pas de différence entre adultes et enfants, supprime les adultes ». Vérifié sur l'API avant de supprimer (menus du 23/11 au 31/12/2026, comparés sur date, repas, catégorie et nom du plat, en ignorant les codes qui ne diffèrent que par le suffixe `.ADU`, `.ENF`, `.MAT`) : le menu du midi est le même ; il ne diffère que par 2 plats du midi en primaire (10/12 et 17/12) et par des goûters. Les options « Adultes maternelle » et « Adultes primaire » sont retirées du sélecteur ; un ancien choix mémorisé retombe sur Maternelle (la valeur inconnue est déjà ignorée). `CLAUDE.md` (règles propres : description du projet) et `README.md` suivent. `CACHE` passe à `cantine-v16`. Qualité : 2 tests (options, ancien choix mémorisé), tous deux vus échouer sur l'ancien code ; 62 tests verts, lint vert.

### En-tête, fiche en blocs, allergènes repliables — 04/12/2026

Demandes d'Antoni : titre « Menu Cantine » avec « Toulouse » en sous-titre ; public en deux boutons (choix D parmi cinq maquettes) ; section « Allergènes à surveiller » repliable (repliée par défaut, compteur, état gardé) ; mention « Allergènes indicatifs » déplacée de l'en-tête vers le pied de la fiche ; fiche en un bloc par service (entrée, plat avec pain, dessert avec laitage, goûter, choix B) sur toute la hauteur d'écran ; goûter et allergènes du midi harmonisés avec les autres blocs.

Cause du goûter noir : la classe `snack` du plat de goûter était la même que celle de la notification « Annuler » (fond sombre) ; le plat de goûter n'utilise plus que les classes des autres blocs.

Contrôle des icônes : les 8 tracés SVG de l'appli ont été comparés un à un aux Material Symbols Rounded officiels (`google/material-design-icons`) : tous identiques. Un test compare désormais chaque tracé de la page à `tests/icones-material.json`, vu échouer avec un tracé inventé. La flèche de l'ancienne liste déroulante, dessinée par le navigateur, disparaît avec elle.

Source collèges/lycées : aucune dans les données de Toulouse Métropole ; le jeu « Menus Occitanie Easilys » (Région) ne couvre qu'un lycée toulousain, sans menus à venir au moment de la vérification (dernier jour 04/12/2026) : abandonné sur décision d'Antoni.

Tests : chaque nouveau test a été vu échouer sur le code d'avant (sauf le contrôle des icônes, vu échouer avec un tracé modifié à la main).

### Pastilles d'allergènes en couleurs, « ou » entre deux plats — 04/12/2026

Pastilles d'allergènes : 8 familles de couleurs au lieu d'un gris unique (blé orange, œuf jaune, lait bleu, graines et noix brun, mer turquoise, légumineuses vert, céleri/moutarde lime, sulfites violet), en jetons `--f-*` clairs et sombres. Contraste texte/fond calculé avant écriture : minimum 6,8:1 (seuil 4,5:1) ; les tests de contraste clair et sombre passent. Le texte de l'allergène reste toujours écrit (la couleur n'est jamais seule) ; un allergène surveillé garde son style foncé avec icône.

Deux plats : « ou » entre eux et légumes répétés sous chacun ; le bandeau « dans N plats » compte un plat répété une seule fois.

### Bouton thème, public sur écran large, check retiré — 04/12/2026

Bouton de thème à gauche de Réglages (brightness_auto, light_mode, dark_mode ; nom accessible « Thème : … », annoncé au changement ; d'accord avec les boutons radio de Réglages). Public : une ligne à lui sur 384 px (une ligne unique ne tient pas : titre, sélecteur et deux boutons de 48 px dépassent 352 px), entre le titre et les boutons dès 640 px. Demande d'Antoni : l'icône « check » du public est retirée, le choix est en blanc.

Défaut trouvé par le nouveau test : le choix du public n'était pas en blanc, la règle des boutons de thème l'emportait (même spécificité, écrite plus bas) ; il n'était distingué que par le gras et le check. Corrigé.

### Icône de l'appli dans l'en-tête — 04/12/2026

Demande d'Antoni : l'icône de l'appli à gauche de « Menu Cantine ». C'est `icon-192.png` (déjà dans le cache hors ligne), 48 px, décorative (`alt` vide : le titre dit le nom), aucune requête externe. Son fond rouge se confond avec celui de l'en-tête : seuls les couverts jaunes se voient.

### Jours sans menu grisés, points retirés — 04/12/2026

Demande d'Antoni : plus de points sous les jours ; les jours sans menu sont grisés et non cliquables. Le jour affiché reste actif même sans menu (cas d'aujourd'hui sans cantine), et tant que la semaine n'est pas chargée rien n'est grisé. Flèches du clavier et glisser sautent les jours sans menu ; au bord d'une semaine on arrive sur le premier (ou dernier) jour avec menu de la semaine voisine (avant : lundi ou vendredi même sans menu).

Contraste : l'assistant de test `contrastFailures` ignore désormais les contrôles désactivés (WCAG 1.4.3 exempte les composants inactifs) ; un test dédié impose quand même 3:1 aux jours grisés, pour qu'ils restent lisibles. C'est un assouplissement du contrôle, écrit ici et dans le code, compensé par ce test.

### « Toulouse » et icône en jaune clair — 04/12/2026

Demande d'Antoni : « Toulouse » du même jaune que les couverts de l'icône. Le jaune d'origine (#FFD100) ne fait que 3,4:1 sur le rouge de l'en-tête (calcul), sous le seuil de 4,5:1. Choix d'Antoni (option 2) : jaune plus clair, **et** l'icône change aussi. Premier essai #FFF3B0 : 4,46:1 calculé, refusé ; retenu #FFF7C4 (4,62:1 calculé), jeton `--jaune-app`. `icon-192.png` et `icon-512.png` sont recolorés (les pixels mélangés fond/jaune des bords gardent leur proportion). Un test vérifie que la couleur de « Toulouse » est celle des couverts lue dans l'image et que le contraste tient 4,5:1. Anciennes icônes : dans l'historique git.

### Garder les anciens menus — 04/12/2026

Demande d'Antoni : garder les anciens menus en local, 1 semaine à 2 mois. Choix : liste déroulante (flèche Material, pas celle du navigateur), 1 mois par défaut, pas de « rien ». Le plafond fixe de 12 réponses du service worker devient un plafond de sécurité de 200 ; la durée se règle dans Réglages › Données. L'élagage se fait dans la page (au démarrage et au changement de durée) sur l'en-tête `x-sauve-le` : la durée court depuis le dernier enregistrement de la semaine, donc une semaine ouverte pour la dernière fois un vendredi reste disponible la durée choisie après ce jour. « Vider l'historique » demande un second appui (destructif, et les semaines passées ne reviennent pas). Échecs du stockage : message à l'écran. Limite connue : seules les semaines affichées sont enregistrées (le week-end l'appli affiche la semaine suivante, donc la semaine qui vient de finir n'est pas ré-enregistrée).
Mesures : exports complets de la mairie 41 Ko (plats) et 282 Ko (denrées) non compressés ; le poids réel d'une semaine filtrée n'est pas mesuré, la ligne « Enregistré » le donnera sur l'appareil.
Au passage : la note sous la grille des allergènes ne colle plus aux cases.

### Fiche compacte pour téléphone, jaune occitan rétabli — 04/12/2026

Retour d'Antoni : la fiche dépassait l'écran (page de 1112 px mesurée à 384×832 avec le menu de test, 832 nécessaires) et les allergènes n'étaient pas visibles sans défiler. Mesures : prototype « compact » 961 px, puis 876, 848, 832 après réglages. Changements : une ligne par service (titre à gauche, plats à droite) séparée par un filet, titre du bloc plat « Plat » (au lieu de « Plat · midi »), marges et remplissages réduits, texte de la fiche réduit (0,9 rem, noms des plats 1,05 rem, jamais sous 14 px), pied (allergènes du midi + mention) collé en bas de l'écran, y compris texte agrandi à 200 %. Les cibles tactiles restent à 48 px, ce qui limite le gain.
Un test impose maintenant : page ≤ hauteur de l'écran à 384×832, allergènes et mention dans l'écran, pied collé à 200 %.

Jaune : retour au jaune occitan d'origine #FFD100 pour l'icône (restaurée depuis l'historique git) et pour « Toulouse », sur demande d'Antoni. « Toulouse » retombe à 3,4:1 (calcul) sous le seuil de 4,5:1 : **dérogation décidée par Antoni, seule de l'appli** ; elle est portée par `data-derogation="contraste"` sur ce seul élément, et un test vérifie qu'aucun autre n'en profite et que le contraste reste ≥ 3:1.

Correction après CI rouge (même lot) : le test « la fiche tient à 384×832 » a échoué en CI (page de 840 px, 832 en local) : les polices du serveur de CI ne sont pas celles de ma machine, la fiche n'avait aucune marge. Cause réelle, pas un test instable (échec identique au rejeu). Correction : marges réduites pour avoir de la réserve (contenu naturel mesuré 838 px avant, 814 px après, sans la hauteur minimale de la page) ; le test n'est pas assoupli. La police réelle du S26 peut encore différer : à vérifier sur l'appareil.

### Numéro de semaine et bouton « Aujourd'hui » — 04/12/2026

Demande d'Antoni : numéro de semaine à côté de la semaine, et un moyen de revenir à aujourd'hui. Choix après maquettes : « Semaine N » en petit au-dessus des dates (ISO 8601, vérifié : 30 nov.–4 déc. 2026 = 49, 28 déc. = 53, 4 janv. 2027 = 1), et bouton flottant (idée C) intitulé « Aujourd'hui » (nom accessible « Revenir à aujourd'hui », qui contient le texte visible), parmi quatre formulations proposées. Il n'apparaît que loin de la vue d'ouverture et se pose au-dessus du pied collé de la fiche (hauteur suivie par un ResizeObserver) pour ne pas recouvrir les allergènes ; au clic, le focus va sur le jour sélectionné. Le week-end, la vue d'ouverture (semaine suivante) compte comme « aujourd'hui ».

Ajustement du bouton « Aujourd'hui » (même lot) : demande d'Antoni, le plus bas possible sans cacher l'avertissement des allergènes, et réduit à l'icône au défilement avec un glissement vers la droite. La position se calcule sur le pied réellement affiché (4 px au-dessus, suivie au redimensionnement, au défilement et quand les allergènes arrivent). Le bouton est ancré à droite : son texte se replie (largeur, opacité, décalage) donc il glisse vers la droite ; il se réduit dès 8 px de défilement et se redéploie en haut de page (choix à confirmer : Antoni n'a pas dit s'il doit aussi revenir en remontant). Animations coupées si le système demande de les réduire. Le nom accessible reste « Revenir à aujourd'hui ». Le test « animations coupées » passait déjà avant le changement (aucune transition n'existait) : il ne protège que la suite.

Jours sur une seule ligne (même lot) : demande d'Antoni, « Lun. 30 » au lieu de deux lignes, variante C de la maquette. Le bouton est dessiné sur 40 px (jeton `--jour-h`) ; la zone tactile reste de 48 px grâce à un `::before` transparent de 4 px au-dessus et en dessous, pour ne pas enfreindre la règle des 48 px. Le test « bande de jours » ne mesure plus que la largeur ; un test dédié (`menu.spec.mjs`) vérifie la ligne unique et que viser 3,5 px hors du bouton l'atteint encore (vu échouer sur l'ancien code). `CACHE` passe à v28.

### Police de la fiche rétablie — 04/12/2026

Demande d'Antoni : revenir à l'ancienne taille de police, « tout l'ancien » (choix après avertissement : la fiche ne tient plus sur 384×832 sans défiler, 840 px mesurés dans le test contre 832). Retiré : jetons `--fs-fiche`, `--fs-fiche-l`, taille réduite des plats ; noms de plats à 1,4 rem, services et « ou » à 0,8 rem. La colonne des titres de service passe à 5 rem (elle était en `em` de la fiche : à 200 % le texte débordait). Le test « tient sans défiler » ne garde plus que l'exigence allergènes et mention visibles, par le pied collé (raison écrite dans le test). Marges et mise en page de #21 inchangées. `CACHE` passe à v29.

### Pastille « Suite ↓ » — 04/12/2026

Demande d'Antoni : une indication qu'il faut défiler pour voir toute la fiche (idée 3 de la maquette : pastille avec texte). Bouton « Suite » + chevron Material (`expand_more`), 48 px, en bas à gauche juste au-dessus du pied collé (« Aujourd'hui » reste à droite : pas de chevauchement). Visible seulement si la page dépasse l'écran et que le bas n'est pas atteint ; un appui défile jusqu'en bas (sans animation si le système demande de réduire les animations), puis elle disparaît. Pas de rebond (maquette) : rien ne bouge en continu. Tests : position, icône, appui, absence quand tout tient, contraste en clair et en sombre. `CACHE` passe à v30.

### Fiche remise comme en PR #20 — 04/12/2026

Demande d'Antoni (capture « fit-trio » : un bloc par service, titre au-dessus, « Pain » au-dessus de « Baguette », grands espaces), choix « la fiche seulement ». Retour aux règles CSS de la PR #20 pour `.svc`, `.svc-title`, `.feature`, `.dish.item`, `li.ou`, `.alg-sum`, `.day` (marges et rembourrage), et au titre « Plat · midi ». Gardés : jours sur une ligne, n° de semaine, « Aujourd'hui », pastille « Suite », pied collé, police d'origine. Tests : titres au-dessus (au lieu de « à gauche »), « Plat · midi » ; les tests « pied sous les blocs » se mesurent en bas de page (le pied collé est alors à sa place naturelle). `CACHE` passe à v31.

### Pastille « Suite » retirée, espace autour de la fiche — 04/12/2026

Demande d'Antoni : supprimer la pastille « Suite » (PR #23) et agrandir l'espace entre les jours et la fiche. Mesuré avant : 12 px entre le bas des jours et le haut de la fiche, 20 px en bas de page. Choix d'Antoni : 16 px en haut, et le même en bas. Fait : `main` passe à 8 px de rembourrage haut, `.day` à 8 px de marge basse (jetons `--sp-2`). Retiré : bouton, CSS, JS et tests de « Suite ». Nouveau test : 16 px haut et bas, vu échouer sur l'ancien code (12 px reçus). `CACHE` passe à v32.

Même lot, à la demande d'Antoni (réponses aux questions, PR commune malgré « une PR, un sujet » : choix explicite d'Antoni) : « Actualiser » : le bouton « Aujourd'hui » ne se redéploie toujours que tout en haut. Réglages › Données : « Menu chargé le jeudi 3 décembre à 10 h 00 » et « Enregistré : 0 semaine, 0 o » passaient sur 2 lignes (mesuré à 384 px) ; ils deviennent « Chargé : 3 déc., 10 h 00 » et « Gardé : 0 sem., 0 o ». La mention « Allergènes indicatifs » s'affiche aussi sous « Aucun menu publié pour cette semaine » (les jours isolés sans menu sont grisés et non cliquables, donc jamais affichés). Tests : une ligne, mention sans menu (vus échouer sur l'ancien code). `CACHE` passe à v33.

### Vue semaine — 04/12/2026

Demande d'Antoni (variante S1 choisie après maquettes) : vue « Semaine » à côté de la vue « Jour ». Bascule Jour / Semaine (deux boutons radio de 48 px) sous les flèches de semaine ; le choix est mémorisé (`vue` dans le stockage local), une valeur inconnue retombe sur « Jour ». En vue semaine : une carte-bouton par jour (entrée, plat(s) avec « ou », dessert + laitage, goûter si activé), pastilles d'allergènes et de labels une fois la composition chargée (les allergènes surveillés gardent leur pictogramme d'alerte), « Aujourd'hui » / « Demain », jour sans menu grisé et désactivé ; la bande des jours est masquée ; glisser horizontalement n'a pas d'effet (les flèches changent de semaine) ; le bouton flottant « Aujourd'hui » n'apparaît que si on a quitté la semaine en cours. Un appui sur un jour ouvre la vue Jour de ce jour. Aucune requête en plus : la composition est déjà chargée pour toute la semaine. Tests : `tests/vue-semaine.spec.mjs` (bascule, cartes, ouverture du jour, mémoire, contraste clair/sombre, 200 %, geste tactile vu échouer sans la garde). `CACHE` passe à v34.

### Recherche d'un plat — 04/12/2026

Demande d'Antoni : un bouton de recherche entre le thème et Réglages, qui ouvre la recherche dans un volet du bas (variante R1 des maquettes). Fait : loupe Material (`search`, 48 px) dans l'en-tête ; volet « Chercher un plat » (champ avec focus à l'ouverture, une consigne avant toute frappe, 2 lettres au moins). Elle cherche, pour le public choisi, dans les menus chargés pendant la session et dans ceux gardés par le service worker (cache `cantine-donnees`) ; sans accent ni majuscule ; chaque ligne dit la date, le plat, (goûter) et les pastilles d'allergènes quand la composition est connue ; 60 résultats au plus, avec la phrase qui le dit. Les données du cache sont contrôlées (entrée illisible ou ligne invalide ignorée). Un appui sur un résultat ferme le volet et ouvre ce jour en vue Jour, dans n'importe quelle semaine (passée comprise). Aucune requête réseau, aucun pistage. Tests : `tests/recherche.spec.mjs` (bouton, volet, accents, aucun résultat, autre semaine, cache, public, contraste clair/sombre et 200 %). `CACHE` passe à v35.

### Public et « J/S » sur une ligne, glisser en vue semaine — 04/12/2026

Demande d'Antoni : les quatre boutons (Maternelle / Primaire, Jour / Semaine) prenaient trop de place. Maquettes A (quatre boutons sur une ligne), B (liste déroulante), C, D ; choix : C avec un bouton « J/S ». Fait : le public (deux boutons radio, 16 px) et un bouton « J/S » de 48 px sont sur la même ligne ; un appui bascule Jour <-> Semaine et la lettre de la vue active est en blanc ; nom accessible « Vue semaine (J/S) » avec `aria-pressed`. La ligne Jour / Semaine sous les flèches disparaît (environ 52 px gagnés). À texte agrandi (200 %), le bouton passe sous le public au lieu de déborder. En vue semaine, glisser vers la gauche donne la semaine suivante et vers la droite la précédente (mêmes seuils que pour les jours : 60 px, geste surtout horizontal). Tests : ligne unique, 48 px, bascule, 200 %, glisser tactile (court ignoré, gauche, droite). `CACHE` passe à v36.

Correctif du même lot : la CI voyait un débordement horizontal à 200 % que le test local ne voyait pas (polices plus larges : 390 px contre 384). Cause : le conteneur `.ctrl` n'avait pas `min-width:0`, donc sa largeur minimale suivait le texte du public (avant, le cadre du public rognait son contenu). Corrigé ; le test « 200 % » imite désormais des polices plus larges (interlettrage) et échoue sans le correctif.

### « Illimité » et plafond du cache corrigé — 04/12/2026

Demande d'Antoni : une option « Illimité » dans « Garder les anciens menus » (tout garder depuis la première connexion). **Erreur trouvée en route** : `MAX_DONNEES` valait 12 dans `sw.js` depuis la PR #14 (et non 200, comme je l'avais cru et écrit en résumé) ; le cache ne gardait donc que ~4 semaines (3 réponses par semaine), quel que soit le choix 2 semaines, 1 mois ou 2 mois, et la recherche ne retrouvait que ça. Le test « plafond » vérifiait seulement « ≤ 200 » et ne pouvait pas le voir. Corrigé : plafond de sécurité à 2 000 réponses (environ 660 semaines pour un seul public : estimation à partir de 3 réponses par semaine). « Illimité » (valeur `0`) ne supprime plus rien par date, seul ce plafond s'applique (les plus anciennes partent en premier) ; une note dans Réglages le dit. Tests : 30 semaines gardées au-delà de l'ancien plafond, « Illimité » garde une entrée de 400 jours puis une durée choisie la supprime ; les deux vus échouer sur l'ancien code. `CACHE` passe à v37.

### Vue semaine : toutes les infos de la fiche jour — 04/12/2026

Demande d'Antoni : mettre dans chaque carte de la vue semaine tout ce que contient la fiche jour, en miniature. Maquette choisie : rail de date à gauche (jaune de l'appli, `--jaune-app` : je n'ai trouvé aucun code officiel du jaune de la Région Occitanie, à remplacer si Antoni en fournit un), contenu à droite dans le style de la vue jour (blocs encadrés par service, plat en vedette, « ou », légumes « + », pain, laitage, goûter, pastilles). Le ⚠ des allergènes surveillés, la ligne « Allergènes du midi » et la mention permanente sont repris ; `decorate()` sert maintenant aux deux vues. Le rail est décoratif (`aria-hidden`), le nom complet du jour est lu dans le contenu. Test : la carte reprend la fiche (vu échouer sur l'ancien code). `CACHE` passe à v38.

### Bascule du week-end : vendredi jusqu'à dimanche 14 h — 04/12/2026

Demande d'Antoni : en vues jour et semaine, passer de vendredi à lundi le dimanche après-midi. Avant, samedi et dimanche ouvraient déjà la semaine suivante. Maintenant : samedi et dimanche avant 14 h (heure de Paris), on reste sur la semaine qui vient de finir (vue jour sur vendredi, ou le dernier jour avec menu) ; dimanche à partir de 14 h, semaine suivante. Le bouton « Aujourd'hui » ramène sur cette vue d'ouverture. Le seuil est la constante `HEURE_BASCULE`. Tests : samedi 10 h, dimanche 13 h 59 et 14 h 00, et les deux week-ends de changement d'heure (25/10 et 29/03) ; vus échouer sur l'ancien code. L'ancien test du 28/03 (semaine suivante dès le samedi) a été réécrit pour la nouvelle règle. `CACHE` passe à v39.

### Correction du README (hors ligne) — 04/12/2026

La ligne « Hors ligne » disait « les 4 dernières semaines » : c'était le plafond de 12 réponses, relevé en #29. Elle renvoie maintenant à la durée choisie dans Réglages.

### Rouge et jaune du drapeau de l'Occitanie — 04/12/2026

Demande d'Antoni : utiliser les codes du drapeau de l'Occitanie (flagcolorcodes.com/occitania) : rouge `#C1000A`, jaune `#FFD800` (au lieu de `#D52B1E` et `#FFD100`). Appliqués à `--acc`, `--acc-txt`, `--jaune-app`, `theme-color` (page et manifeste) et aux icônes 192 et 512 px, recolorées par remappage des pixels (fond et jaune, anti-aliasing compris), sans redessin. Ce sont les couleurs du drapeau, pas forcément celles du logo de la Région. Effet : le jaune sur le rouge de l'en-tête passe de 3,4:1 à 4,6:1 (calcul), la dérogation de contraste sur « Toulouse » (`data-derogation`) est supprimée et le test impose zéro dérogation. Le mode sombre n'est pas touché. `CACHE` v40.

### Corrections de l'audit des écrans — 05/12/2026

Audit de tous les écrans (clair, sombre, 200 %, PC 1280 px) à la demande d'Antoni, quatre défauts corrigés dans une seule PR (choix d'Antoni, « corrections de l'audit » comme sujet) : sur PC, le public et « J/S » restent sur une ligne ; à 200 %, la bande des jours laisse la date passer sur deux lignes au lieu de déborder, le rail de date de la vue semaine est plafonné à 22 % de la carte ; la croix du champ de recherche est teintée à l'accent (masque de l'icône Material « close », embarquée). Un test par défaut (`tests/audit.spec.mjs`), tous vus échouer sur l'ancien code. Pied épinglé à 200 % (il recouvre ~25 % de l'écran sur la fausse API, mesuré) : correctif écrit puis retiré, car il contredit le choix de garder allergènes et mention toujours à l'écran (test « pied collé en bas » de `vedette.spec.mjs`) ; à retrancher par Antoni s'il veut un autre compromis. Non corrigé : le premier Échap vide le champ de recherche avant de fermer (comportement standard). `CACHE` v41.

### Préchargement des deux semaines à venir — 05/12/2026

Constat d'Antoni : avec « Illimité », la recherche ne couvrait que 4 semaines. Ce n'était pas un bug de la recherche : le cache n'avait que 4 semaines (l'ancien plafond de 12 réponses, corrigé en #29, avait coupé l'historique d'avant, et une semaine jamais ouverte n'est jamais gardée). Décision d'Antoni : charger aussi les deux semaines à venir. `precharger()` (`SEMAINES_A_VENIR = 2`) tourne après l'affichage de la semaine d'ouverture, une semaine après l'autre ; une erreur est ignorée, sans message. `chargerSemaine()` est séparée de `weekData()` pour ne pas écraser « Chargé : ». Coût : 3 réponses de plus par semaine préchargée, soit 6 par ouverture (nombre de réponses, pas d'octets : taille non mesurée). Le passé ne peut pas être récupéré : la mairie ne republie pas les anciens menus. Tests : requêtes des semaines +1 et +2 une seule fois, échec réseau sans effet sur l'affichage. Trois anciens tests adaptés au comportement voulu (« semaine jamais vue » = la 3e, décomptes de la recherche, texte). `CACHE` v42.

### Fiche jour sans titre de date — 05/12/2026

Demande d'Antoni : supprimer la date de la fiche (redondante avec le jour choisi dans la bande). Maquette validée : le titre `h2` devient `sr-only` (lu par TalkBack, absent à l'œil) et inclut « aujourd'hui » ou « demain » ; l'étiquette « Aujourd'hui / Demain » disparaît de la vue jour ; la bande marque aujourd'hui par un trait jaune sous la date (rouge sur le jour choisi, qui est blanc), et le nom accessible du jour ajoute « , aujourd'hui ». **Écart avec la maquette** : un point rond a été montré, mais l'appli n'a aucune forme ronde (un test le vérifie) : le repère est un petit trait aux coins arrondis, pas un rond. « Demain » n'a plus de marque visible en vue jour (décision implicite du choix d'Antoni, à confirmer). La vue semaine garde ses étiquettes. Tests : titre invisible mais présent, un seul jour marqué, couleur du trait selon le jour choisi, pas de rond ; trois anciens tests adaptés (étiquette retirée, test des formes passé en vue semaine). `CACHE` v43.

### Textes plus courts — 05/12/2026

Relecture de tous les textes du site à la demande d'Antoni (trop verbeux). Raccourcis, en gardant « ce qui s'est passé + comment corriger » : erreur de chargement, bandeau hors ligne, bandeau de stockage refusé, trois messages de la recherche (liste vide, consigne, aucun résultat), note « Illimité », note source de Réglages et du volet, deux messages d'échec de l'historique. Laissé tel quel volontairement : le message de semaine sans menu publié (n° 6), la note des allergènes à surveiller, la mention « Allergènes indicatifs ». « Pas de menu ce jour-là » est maintenant le même texte partout (la vue jour disait « Pas de cantine », l'étiquette de la bande « pas de menu »). Nouveau fichier `tests/textes.spec.mjs` (5 tests, vus échouer sur l'ancien `index.html`) ; tests existants adaptés au nouveau texte. `CACHE` passe à `cantine-v44`. Rien vérifié sur l'appareil réel.

### CI : construction et déploiement séparés — 05/12/2026

Le job `deploiement` envoyait l'artefact Pages et le publiait dans le même job : une relance renvoyait un second artefact « github-pages » et faisait échouer la publication (vu le 05/12/2026). Il est coupé en `construction` (assemble le site, injecte la version, envoie l'artefact) et `deploiement` (`needs: construction`, publie ; permissions, environnement et `concurrency` inchangés). Une relance du seul `deploiement` ne renvoie plus d'artefact. Vérifiable seulement sur le premier déploiement réel depuis main.

### Nouvelle barre du haut (panneau blanc) — 05/12/2026

Maquettes 1 + 4 validées par Antoni (6 variantes proposées, puis une combinaison). La bande rouge ne garde que le titre et les boutons (thème, recherche, Réglages). Public et « J/S » passent dans un panneau blanc qui chevauche le rouge ; la barre des semaines (collante) devient : libellé « Semaine 49 · 30 nov. – 4 déc. » sur une ligne, puis flèches de part et d'autre des cinq jours (en vue semaine, le libellé prend la place des jours). Jours sur deux lignes (jour abrégé, numéro), sans écart entre eux pour garder 48 px de large à 384 px (zone tactile) ; en dessous de 340 px de large, ou avec le texte très agrandi (requête de conteneur en rem), les flèches passent à côté du libellé et les jours prennent toute la largeur. Choix du public, J/S et jour sélectionné en rouge sur fond blanc ; trait d'aujourd'hui rouge (jaune sur le jour choisi, inversé par rapport à avant, le jaune ne se voyant pas sur blanc). Différence avec la maquette : le panneau a une grille interne (`.barre`) pour la requête de conteneur. Tests : `tests/barre.spec.mjs` (nouveau), plusieurs tests de mise en page adaptés (public dans le panneau, trait d'aujourd'hui, libellé sur une ligne). Trois nouveaux tests (200 %, 360 px, collé en haut) passent aussi sur l'ancien code : ils gardent des comportements à conserver. `CACHE` passe à `cantine-v45`. Rien vérifié sur l'appareil réel. Le repli au défilement vient dans une PR séparée.

### Barre du haut au défilement — 05/12/2026

Maquette B2 (bande rouge mince + jours au défilement). Réalisée sans JS de repli : la bande rouge (une rangée) devient collante en permanence, le rouge de chaque côté du haut du panneau est un dégradé du conteneur `.zone-ctrl`, et la barre des semaines se cale sous la bande en glissant son libellé de semaine derrière elle (`top` calculé par `calerBarre()` à partir de la hauteur réelle, via ResizeObserver). Aucune taille ne change au défilement, donc aucun saut ni risque de va-et-vient. Écart avec ce qui était annoncé : pas de redéploiement en remontant un peu (public et J/S reviennent seulement en haut de page), le repli « dès qu'on défile » étant obtenu par le défilement lui-même ; à reprendre si Antoni le veut. Texte très agrandi ou écran bas (paysage) : la bande ne colle plus quand elle dépasse 15 % de la hauteur de l'écran (mesuré en local : ~8 % à 100 %, ~16 % à 200 % sur 832 px). Un premier seuil en rem décollait la bande sur la CI (police plus large, titre sur deux lignes) : le rapport en rem ne distingue pas ces cas. `--sticky-gap` suit la hauteur réelle. Nouveau `tests/repli.spec.mjs` ; `tests/barre.spec.mjs` adapté. `CACHE` : `cantine-v46`. Rien vérifié sur l'appareil réel.

### Jour choisi en jaune, public et J/S en deux boutons — 05/12/2026

Demande d'Antoni (capture : carré du jour choisi) : le passer en jaune, et couper le sélecteur J/S en deux boutons collés par un trou à la place de la barre oblique. Maquettes (5 variantes) puis variante F choisie : public et J/S en deux boutons séparés par 2 px (contour rouge, coins extérieurs arrondis seulement), le choisi en jaune occitan #FFD800 avec texte #212121 ; jour choisi de la bande en jaune, texte foncé ; trait d'aujourd'hui rouge partout (il était jaune sur fond rouge). J/S reste un seul bouton (`aria-pressed`, même nom accessible) : la barre oblique est conservée dans le texte mais masquée. Réserve connue : le jaune se détache peu du blanc du panneau, il tient surtout par sa forme et son texte. `tests/jaune.spec.mjs` nouveau (vu échouer sur l'ancien code), deux tests existants adaptés. `CACHE` : `cantine-v47`. Rien vérifié sur l'appareil réel.

Correctif dans le même lot : à 200 % avec la police plus large de la CI, le second bouton du public dépassait de l'écran (13 px, reproduit en local avec DejaVu Sans). Le libellé des boutons du public peut maintenant passer à la ligne (coupe au pire au milieu d'un mot) au lieu de pousser le bouton dehors ; marges intérieures réduites de 12 à 8 px.

### Rouge et jaune du drapeau partout — 05/12/2026

Demande d'Antoni : vérifier que le rouge et le jaune du drapeau occitan sont les couleurs principales de tout le site, sauf les petites pastilles d'allergènes. Audit (pixels des icônes, jetons, manifeste) : icônes, jetons et `theme_color` déjà conformes ; écarts trouvés : thème sombre (textes et contours en saumon #FF8A80, car le rouge du drapeau fait environ 2,6:1 sur fond sombre, sous 4,5:1), alertes d'allergie en rose pâle et brique (#FDE7E5 / #8A1A12 ; #4A1410 / #FFDAD5 en sombre), écran de démarrage de la PWA noir (#141414). Choix d'Antoni : jaune du drapeau pour les textes et contours d'accent en sombre ; alertes d'allergie en rouge plein, texte blanc (bandeau ⚠, cases cochées de Réglages, boutons de la liste « à surveiller ») ; écran de démarrage au rouge. Jetons : `--warn-*` supprimés, `--alerte-*` ajoutés ; `--hit-*` gardés pour la pastille d'allergène surveillé (exemptée) ; `--acc-txt` pointe vers `--acc` en clair. Case cochée en blanc sur fond rouge (sinon rouge sur rouge). Nouveau `tests/couleurs.spec.mjs` : jetons, manifeste, pixels des icônes, aucune autre teinte de rouge ou de jaune hors pastilles et logo, alertes en rouge (clair et sombre), accent jaune en sombre ; vu échouer sur l'ancien code (5 échecs sur 8, les 3 autres gardent des points déjà conformes). Un test lisait un élément redessiné : lecture réessayée. `CACHE` : `cantine-v48`. Rien vérifié sur l'appareil réel.

### Couleurs identiques en clair et en sombre (plan Y) — 05/12/2026

Demande d'Antoni : incohérences de couleur entre thème clair et sombre (accent rouge en clair / jaune en sombre ; choix jaune dans la barre mais rouge dans Réglages › Apparence ; non choisi trop proche du choisi en sombre). Plan Y choisi après maquette sur la vraie page : le rouge n'est plus un texte (il ne fait que ≈ 2,6:1 sur fond sombre, calculé) mais un trait de 4 px (titres de section, liens Actualiser / Vider, contours de la fiche du jour et des cartes d'aujourd'hui) ; textes et contours des boutons non choisis neutres ; choix jaune partout, Réglages › Apparence compris. Jeton `--acc-txt` renommé `--anneau` (il ne sert plus qu'au focus : rouge en clair, jaune en sombre). Titre « À propos » centré : sans trait (il décalait le centre de 6 px, le test l'a vu). Croix de la recherche neutre : son test compte désormais les pixels qui tranchent sur le fond. Les tests de `couleurs.spec.mjs` « accent jaune en sombre / rouge en clair » sont remplacés par un test du plan Y (vu échouer sur l'ancien code) et un test sur `--anneau`. CACHE `cantine-v49`.

### Boutons de Réglages › Données — 05/12/2026

Antoni n'aimait pas « Actualiser » et « Vider l'historique » (texte nu avec un trait rouge à gauche, ajouté par le plan Y : ce n'était plus un bouton). Choix : variante A, vrai bouton à contour neutre (1 px, texte neutre, 48 px de haut, coins `--r-m`), sans trait rouge. Test ajouté (clair et sombre), vu échouer sur l'ancien code. CACHE `cantine-v50`. La mise à jour automatique de l'appli fait l'objet d'une PR séparée (un sujet par PR).

### Mise à jour automatique de l'appli + bouton — 05/12/2026

Demande d'Antoni : qu'une nouvelle version publiée sur GitHub force la mise à jour, et/ou un bouton dans Réglages. Constat dans le code : `skipWaiting` + `claim` étaient déjà là, mais la page ouverte gardait l'ancien code et « Actualiser » ne rechargeait que les menus. Choix : vérification au retour au premier plan (`visibilitychange` → `registration.update()`), rechargement unique sur `controllerchange` (ignoré à la première installation, différé si la recherche contient du texte), bouton « Mettre à jour l'appli » sous la version de Réglages › À propos. Tests (`tests/maj-appli.spec.mjs`) : service worker simulé (le vrai est bloqué en test) ; 6 sur 7 échouent sur l'ancien code, le test « première installation sans rechargement » passe aussi dessus (garde-fou). Correctif en route : le message d'état était compté par le test de centrage de À propos, il est dans un bloc à part (`.maj-app`). CACHE `cantine-v51`.

### Air autour des contrôles de Réglages — 05/12/2026

Antoni (capture S26) : les boutons « Actualiser » et « Vider l'historique » sont collés aux filets et à la liste voisine. Cause : bouton de 48 px (seuil tactile) dans une rangée de 48 px minimum. Maquette 8 px / 12 px sur la vraie page, choix : 8 px, appliqués à toutes les rangées de Réglages (`.row-data` et cases à cocher `.opt`), pas aux boutons segmentés. Test (clair et sombre) sur l'espace haut/bas des contrôles et entre boutons de rangées voisines, vu échouer sur l'ancien code. CACHE `cantine-v52`.

### Règles communes mises à jour — 27/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit ee8accc), par la propagation automatique.

### Deux tests « grand écran » liés à la date du jour — 27/12/2026

`main` était rouge : ces deux tests ne figeaient pas l'horloge, et les menus d'exemple (début décembre) ne donnaient plus de carte du jour. La date est figée à `NOW`, comme dans les autres tests. L'appli n'a pas changé.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e29dc6), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 6b69281), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit f2010d7), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 38eb022), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit a8da7ca), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit aa58eae), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 53cb549), par la propagation automatique.

### Essais à faire déplacés dans Notion — 31/12/2026

Les règles communes mises à jour le 31/12/2026 rangent les demandes d'Antoni dans la base Notion « Tâches » (fiche « Menu Cantine »), avec des cases à cocher « à essayer » dans chaque tâche « À tester ». Les 32 lignes « À vérifier » de `RESTE-A-FAIRE.md` en faisaient le doublon : elles sont reprises dans les tâches (une par PR, #1 à #46, créées après coup) et le fichier ne garde que les limites techniques. Contenu d'origine, tel qu'il était :

#### Ancien RESTE-A-FAIRE.md

- **À vérifier sur le S26** : bande de jours (taille des boutons, point lisible), glisser de jour en jour et d'une semaine à l'autre (sans conflit avec le geste retour du bord d'écran), puce du public (menu natif qui s'ouvre bien), plat en vedette et tuiles (lisibilité, plats empilés), pastille Végétarien sur les vrais libellés de la mairie, réglages (allergène surveillé sur un vrai menu, cases goûter et labels, sélecteur de thème, glisser la poignée vers le bas sans recharger la page, formes rectangulaires partout (puce, badge, thème, point des jours) et cases à cocher goûter et labels, À propos centré, cases d'allergènes sur deux colonnes, surveiller depuis le détail d'un plat puis Annuler), thème Sombre/Clair choisi dans Réglages, icônes, geste retour sur les volets, TalkBack, grande taille de police système, paysage.
- **À vérifier sur le S26 ou le PC** : logo AM.31 dans Réglages (couleur rouge, double appui vers le bleu), carte du jour centrée sur PC, installation de la PWA (icône, écran de démarrage sombre), menu hors ligne après une première visite (mode avion : menu, allergènes et bandeau « Hors ligne : menu enregistré le … »).
- **À vérifier sur le S26** (en-tête et fiche) : « Menu Cantine / Toulouse » lisible, deux boutons du public faciles à toucher, fiche qui descend jusqu'en bas de l'écran sans vide choquant, blocs bien espacés, goûter harmonisé, chevron des allergènes dans Réglages (replié, compteur, état gardé), mention « Allergènes indicatifs » en pied de fiche.
- **À vérifier sur le S26** : bouton thème (icône qui change aux 3 états, 48 px, bien à gauche de Réglages) ; public en blanc sur le choix, sur sa ligne.
- **À vérifier sur le S26** : l'icône de l'appli à gauche du titre (taille, lisibilité des couverts).
- **À vérifier sur le S26** : jours sans menu grisés (lisibles mais clairement inactifs), glisser qui saute les jours sans menu.
- **À vérifier sur le S26** : nouveau jaune clair de l'icône (écran d'accueil après réinstallation ou mise à jour de l'appli) et de « Toulouse » dans l'en-tête.
- **À vérifier sur le S26** : Réglages › Données (liste « Garder les anciens menus », ligne « Enregistré » avec une vraie taille, « Vider l'historique » en deux appuis), et qu'une semaine passée reste consultable hors ligne après la durée choisie.
- **À vérifier sur le S26** : « Semaine N » lisible au-dessus des dates ; bouton « Aujourd'hui » (apparaît en changeant de jour ou de semaine, ne recouvre pas les allergènes, ramène au bon jour).
- **À vérifier sur le S26** : jours « Lun. 30 » sur une ligne, lisibles ; un appui juste au-dessus ou en dessous d'un jour le sélectionne bien (zone tactile de 48 px).
- **À vérifier sur le S26** : police de la fiche d'origine : lisible, la fiche défile un peu, allergènes et mention restent visibles en bas.
- **À vérifier sur le S26** : espace de 16 px entre les jours et la fiche, et entre la fiche et le bas de l'écran.
- **À vérifier sur le S26** : Réglages › Données, « Chargé : … » et « Gardé : … » sur une seule ligne ; mention « Allergènes indicatifs » visible sur une semaine sans menu.
- **À vérifier sur le S26** : vue « Semaine » : bascule Jour / Semaine, cartes lisibles et pastilles, appui sur un jour ouvre ce jour, texte agrandi.
- **À vérifier sur le S26** : recherche : la loupe entre thème et Réglages, le volet s'ouvre en bas avec le clavier, un plat connu est trouvé sans accent, un appui ouvre le bon jour.
- **À vérifier sur le S26** : public et « J/S » sur une ligne (taille des boutons au pouce) ; en vue semaine, glisser change de semaine comme de jour.
- **À vérifier sur le S26** : Réglages › Données : « Illimité » dans la liste, note du plafond lisible ; après quelques jours d'usage, « Gardé : N sem. » dépasse 4 semaines (le plafond de 12 réponses est levé).
- **À vérifier sur le S26** : vue « Semaine » nouvelle carte : rail jaune lisible, plats et pastilles complets, ⚠ et « Allergènes du midi » visibles, texte agrandi sans débordement, appui sur la carte ouvre le jour.
- **À vérifier sur le S26** : le week-end avant dimanche 14 h, l'appli ouvre sur vendredi (semaine en cours) ; dimanche après 14 h, sur la semaine suivante ; « Aujourd'hui » ramène sur vendredi le week-end.
- **À vérifier sur le S26** : nouveau rouge et jaune (en-tête, boutons, rail de date), icône de l’écran d’accueil à réinstaller ou rafraîchir pour voir la nouvelle couleur, thème sombre toujours lisible.
- **À vérifier sur le S26 et le PC** : texte au maximum dans Réglages système (bande des jours lisible, rail de date étroit en vue semaine ; le pied reste épinglé et couvre ~25 % de l'écran) ; sur PC, « J/S » sur la même ligne que le public ; croix de la recherche rouge.
- **À vérifier sur le S26** : après une ouverture, Réglages › « Gardé : N sem. » augmente de 2 (la semaine suivante et celle d'après) ; hors ligne, les deux semaines à venir restent lisibles.
- **À vérifier sur le S26** : fiche jour sans titre ni étiquette (le plat remonte), trait jaune sous la date d'aujourd'hui dans la bande, visible aussi à 200 % ; TalkBack lit « jeudi 3 décembre, aujourd'hui » sur l'onglet et le titre.
- **À vérifier sur le S26** : textes raccourcis (erreur de chargement, bandeau hors ligne, stockage refusé, recherche, notes de Réglages et du volet source) : une phrase, lisible, sans coupure gênante ; « Pas de menu ce jour-là » identique en vue jour et en vue semaine.
- **À vérifier sur le S26** : nouvelle barre du haut : bande rouge d'une rangée, panneau blanc dessous (public et J/S sur une ligne), libellé « Semaine 49 · … », flèches de part et d'autre des jours (jours lisibles sur deux lignes, zone tactile correcte au pouce, trait rouge sous aujourd'hui), barre des semaines collée en haut au défilement, thème sombre, texte au maximum (flèches à côté du libellé, jours en dessous).
- **À vérifier sur le S26** : au défilement (fiche longue ou texte agrandi), bande rouge collée en haut et flèches + jours juste dessous, sans saut ; texte au maximum : la bande ne colle plus. Pas fait : la barre ne se redéplie pas en remontant un peu (public et J/S réapparaissent seulement en haut de page).
- **À vérifier sur le S26** : jour choisi en jaune (texte foncé lisible, trait rouge d'aujourd'hui visible dessus) ; public et J/S en deux boutons collés (trou de 2 px visible, choix jaune bien repérable sur le fond blanc du panneau), thème clair et sombre.
- **À vérifier sur le S26** : thème sombre (textes et contours en jaune, lisibles et pas trop voyants), alerte allergie en rouge plein (bandeau ⚠ sur un plat surveillé, cases cochées dans Réglages : case blanche visible sur le rouge), écran de démarrage rouge de la PWA (après réinstallation ou mise à jour de l'appli : le manifeste est relu à l'installation).
- **À vérifier sur le S26 et le PC** : mêmes couleurs en clair et en sombre : titres de section et liens de Réglages en texte neutre avec trait rouge, contour rouge de la fiche du jour (assez visible en sombre ?), public / J/S non choisis neutres et choisis en jaune, Réglages › Apparence choisi en jaune, anneau de focus visible au clavier sur PC, croix de la recherche lisible.
- **À vérifier sur le S26** : Réglages › Données : « Actualiser » et « Vider l'historique » ont l'air de vrais boutons (contour neutre, bonne taille au pouce), clair et sombre ; le second appui de confirmation tient dans le bouton.
- **À vérifier sur le S26** : mise à jour réelle : après la fusion de la PR suivante, rouvrir l'appli installée et voir qu'elle se recharge toute seule sur la nouvelle version (version dans Réglages › À propos) ; bouton « Mettre à jour l'appli » : « Appli à jour (…) » hors nouveauté, message d'erreur en mode avion.
- **À vérifier sur le S26** : Réglages : plus d'air autour des boutons Actualiser / Vider l'historique, de la liste de durée et des cases à cocher ; le volet reste confortable à défiler, texte agrandi compris.

### Règles communes mises à jour — 01/01/2027

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 34a7f45), par la propagation automatique.
