# Quai 07 — De cariste à patron

**Jeu et serveur · v0.9.16** · Windows x64 · `main` · LAN 37

**[Télécharger le jeu](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Client-v0.9.16-Windows-x64.exe)** · **[Télécharger le serveur dédié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Serveur-v0.9.16-Windows-x64.exe)** · [Révision et empreintes SHA-256](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest)

[Historique des versions](docs/VERSIONS.md) · [Jouer en réseau](docs/MULTI-4.md) · [Comparer les performances avec F10](docs/BENCH-SERVEUR.md)

## Série 0.9 · Multijoueur à quatre

| Version | Mise à jour | Protocole LAN |
|---|---|---|
| 0.9.1 | Quatre places, un engin personnel par joueur et un parc partagé | 35 |
| 0.9.2 | Salon, tenue, pseudo et reconnexion | 36 |
| 0.9.3 | Serveur dédié et comparaison F10 | 36 |
| 0.9.4 | Pointage quotidien et commandes du jour, avec préparation de J+1 | 37 |
| 0.9.5 | Badge personnel, geste de pointage et portrait sur la borne | 37 |
| 0.9.6 | Intégration sur main et détail des paiements à la livraison | 37 |
| 0.9.7 | Pictogrammes des 16 marchandises sur la tablette et les colis | 37 |
| 0.9.8 | Filtres et tri en boutique, retour depuis les conteneurs | 37 |
| 0.9.9 | Tablette plein écran et panier modifiable | 37 |
| 0.9.10 | Interface de conduite, pause et Manuel du Manutentionnaire | 37 |
| 0.9.11 | Menu principal allégé et tutoriels du mode libre | 37 |
| 0.9.12 | Raccords des quatre angles du pavillon d’accueil | 37 |
| 0.9.13 | Pointage de sortie et appel du patron à 18 h | 37 |
| 0.9.14 | Doublage français du patron | 37 |
| 0.9.15 | Démarrage en plein écran et raccourci F11 | 37 |
| **0.9.16** | **Accès à la cour par la tablette en campagne et nettoyage du code** | **37** |

### 0.9.16 · Cour en campagne · 2 janvier 2027

- [x] Retirer le bouton central et désactiver **Y** en campagne solo et LAN, y compris pour fermer un dialogue de cour.
- [x] Après le pointage, ouvrir les missions via **Tab → Contrats → Contrats de cour** et les importations via **Tab → Boutique → Conteneurs**. Conserver les raccourcis des paliers et les repères au sol.
- [x] Rétablir le bouton et **Y** en repassant en mode libre. Vérifier le retour à l’onglet de départ et les commandes d’un invité en LAN.
- [x] Retirer les styles écrasés, les paramètres sans effet et les données inutilisées du client et du serveur. Conserver les fonctions utilisées par les essais et les mesures.

### 0.9.15 · Noms des portables du 2 janvier 2027

- [x] Inscrire dans `AGENTS.md` la version obligatoire dans les noms des deux exécutables, y compris sur `main`.
- [x] Conserver les noms versionnés pendant la compilation, les essais Windows et la publication. Vérifier les deux liens de la révision publiée.

### 0.9.15 · Publication Windows du 1er janvier 2027

- [x] Compiler le client et le serveur dédié depuis le même commit de `main` et les publier ensemble sur GitHub Releases.
- [x] Fournir deux [liens directs](CONCEPT.md#télécharger-lexécutable) et indiquer les empreintes SHA-256 dans les notes de publication.
- [x] Éliminer la double copie de l’icône du serveur et contrôler sa présence dans les ressources des deux applications.

### 0.9.15 · Affichage du jeu de bureau

- [x] Ouvrir le jeu en plein écran à chaque lancement, y compris si la session précédente s’est terminée en mode fenêtré.
- [x] Permettre le passage en fenêtre et le retour au plein écran avec **F11**. Conserver la console du serveur dédié en fenêtre.
- [x] Vérifier les deux portables Windows issus de `4de0107`, les versions, les icônes et les contenus extraits.
- [ ] Confirmer sur Windows le retour au plein écran après avoir fermé le jeu en mode fenêtré.

### 0.9.14 · Voix du patron

- [x] Donner au patron une voix grave et bougonne en français. Conserver la bulle de texte pendant tout l’appel.
- [x] Régler la voix avec les bruitages sur chaque poste et arrêter la lecture dès la validation du joueur.
- [x] Vérifier le [doublage](tests/doublage.py) à volume nul, la validation avant et pendant la lecture et le retour de la musique en fin de phrase.
- [x] Vérifier les deux portables Windows issus de `e92e66b`, les versions, les icônes et les contenus extraits.
- [ ] Confirmer sur Windows que seul le joueur sans pointage de sortie entend la réplique et que le bilan reste accessible avec les bruitages à 0 %.

### 0.9.13 · Fin de service

- [x] Proposer une sortie individuelle sur la pointeuse existante dès 17 h 30. Afficher la confirmation au contact du badge et conserver le départ à la reconnexion.
- [x] Afficher [le patron animé](docs/Quai-07-Patron-0.9.13.png) sur la tablette des joueurs qui ont oublié de pointer. Ouvrir le bilan à la validation, sans pénalité.
- [x] Vérifier la dernière image à 18 h, les sept formats d’écran, la sauvegarde du bilan et la remise à zéro le lendemain dans [le scénario de fermeture](tests/patron.py).
- [x] Tester les validations indépendantes en LAN et, sur serveur dédié, la sortie d’un seul joueur, la reconnexion et le passage au lendemain sans blocage.
- [x] Vérifier les portables Windows issus de `fc595d6`, leurs versions, les icônes et les contenus extraits.
- [ ] Confirmer le rappel du patron sur les postes Windows en fin de journée, avec un joueur sorti et un retardataire.

### 0.9.12 · Façades de l’accueil

- [x] Intégrer `Opti-Interface` sur `main` à la révision `0e3fd52`.
- [x] Séparer la plinthe, le mur et les bandeaux sur leur hauteur. Raccorder les traverses à chaque profil et fermer les vitrages par un seul montant d’angle.
- [x] Vérifier les quatre angles avec [252 rayons](tests/angles_accueil.py). Les 108 anomalies de la 0.9.11 ont disparu, dont 96 superpositions.
- [x] Vérifier les deux portables Windows issus de `df0161f`, les versions, les icônes et les contenus extraits.
- [x] [Comparer les rendus](docs/Quai-07-Angles-Accueil-0.9.12.png) avec le profil Ultra et vérifier le départ à pied, le vestiaire, le garage, la cour, les portes et les collisions. Huit scénarios réussis.
- [ ] Confirmer le rendu sur le poste du joueur en longeant les façades de biais.

### 0.9.11 · Tutoriels du mode libre

- [x] Retirer les quatre boutons de test à droite du menu principal. Conserver les accès clavier **F10** et **G** à l’accueil.
- [x] Regrouper **Marchandises spéciales** et **Missions et travail à pied** sous **Tutoriels** dans la pause du mode libre. Conserver les raccourcis directs **F1** et **F2** en mode libre.
- [x] Réserver le lancement en réseau à l’hôte du service libre classique. Conserver les commandes de carrière sur la tablette et les exercices véhicules du mode libre solo dans **Y**.
- [x] Actualiser les indications dans **Touches du jeu** et le **Manuel du Manutentionnaire**.
- [x] Vérifier le retour avec Échap, la navigation au clavier et à la souris, le lancement réservé à l’hôte en LAN et l’affichage du menu sur quatorze formats.
- [x] Sur deux clients Electron connectés en boucle locale, lancer la palette double puis l’inventaire et vérifier leur synchronisation. Confirmer que l’invité ne peut pas relancer le service.
- [x] Vérifier les deux portables Windows issus de `77edb4d`, les versions, les icônes et les contenus extraits.
- [ ] Vérifier les tutoriels sur les postes Windows, au clavier et à la souris, en solo puis avec un hôte LAN.

### 0.9.10 · Interface de conduite et aide en jeu

- [x] Fusionner `UP-Tablette` sur GitHub dans `main` jusqu’à `be6cc5a` (0.9.9), puis créer `Opti-Interface`.
- [x] Retirer les compteurs du haut au centre. Déplacer **Recommencer** du coin inférieur droit vers la pause solo, avec confirmation d’archivage en carrière.
- [x] Organiser le menu de pause à la verticale et les **Touches du jeu** par catégorie.
- [x] Ajouter une recherche et des conseils sur les outils dans la FAQ du **Manuel du Manutentionnaire**.
- [x] Accompagner la pause solo et le mode AFK en LAN d’une boucle originale de musique d’ascenseur. Respecter le volume et la sourdine du joueur. Maintenir la simulation en LAN.
- [x] Vérifier les deux guides sur six formats, les fondus et la lecture hors ligne, le pointage et les achats avec deux clients pendant le mode AFK.
- [x] Vérifier les deux portables Windows issus de `7ebd71c`, les versions, les icônes et les contenus extraits.
- [ ] Vérifier la lisibilité du manuel et écouter la boucle sur les postes Windows.

### 0.9.9 · Tablette et commandes de marchandises

- [x] Garder la tablette en plein écran avec les mêmes dimensions dans tous les onglets.
- [x] Séparer **Cartons** et **Marchandises spéciales** dans la boutique. Conserver le filtre par produit, le tri de A à Z et de Z à A et l’accès au manifeste des conteneurs.
- [x] Rassembler les deux familles dans **Panier**, avec quantités modifiables, montants par ligne et total de la commande.
- [x] Afficher le jour et l’heure d’arrivée estimés dans le jeu, y compris en cas de report au lendemain. Confirmer l’achat depuis le panier.
- [x] Vérifier les deux portables Windows issus de `2199e02`, les versions, les icônes et les contenus extraits.
- [ ] Vérifier la tablette sur les postes Windows avec un panier vide puis rempli.

### 0.9.8 · Boutique et menu de la cour

- [x] Filtrer le catalogue par famille ou par produit et proposer le tri par type de A à Z ou de Z à A, avec retour à l’ordre du catalogue.
- [x] Conserver les quantités et le total de tout le panier pendant le filtrage. Réserver le bloc de fonte aux propriétaires du D50.
- [x] Depuis **Boutique → Conteneurs**, retrouver le panier et la vue de départ avec **Retour boutique** ou **Échap**. En service libre, fermer la cour avec **Y** pour reprendre le jeu.
- [x] Masquer et bloquer les exercices véhicules en carrière. Conserver l’atelier de conduite en mode libre solo.
- [x] Vérifier les deux portables Windows issus de `6e40ee8`, les versions, les icônes et les contenus extraits.
- [ ] Vérifier le retour à la boutique sur les postes Windows, au clavier et à la souris.

### 0.9.7 · Pictogrammes des marchandises

- [x] Remplacer les initiales des 16 produits par des pictogrammes vectoriels dans les commandes, les contrats, le stock et la boutique.
- [x] Reprendre chaque dessin dans le budget du lendemain, le rappel en conduite et le manifeste des conteneurs.
- [x] Imprimer le même pictogramme sur le bandeau coloré de chaque étiquette 3D, à côté de la destination et de la masse. Conserver les références des colis et les codes internes.
- [x] Séparer le bas de la référence du code-barres et contrôler les 16 dessins sur les textures des cartons et des charges spéciales.
- [x] Vérifier les deux portables Windows issus de `3a7b7f4`, les versions, les icônes et les contenus extraits.
- [ ] Vérifier la lisibilité des pictogrammes sur les postes Windows, de la tablette aux colis en rayon.

### 0.9.6 · Prix de livraison dans la tablette

- [x] Intégrer les 12 commits de `multi-3-4-joueurs` sur `main` en avance rapide de `c1ada9a` à `de26177`.
- [x] Afficher le tarif initial et le net hors primes une seule fois par commande avec retenue. Détailler les dégâts et le retard sur le colis concerné.
- [x] Distinguer les versements partiels du total final dans les deux présentations du journal.
- [x] Couvrir les 180 € de la commande 0045, les 9 € de décote et le versement de 171 € après reprise dans [le test du jour](tests/commandes_jour.py). Vérifier les [commandes groupées et les retards](tests/etat_prix.py).
- [x] Actualiser le [scénario LAN](tests/lan.cjs) pour le pointage quotidien, les primes de rangement et les alertes sur les commandes du jour.
- [x] Vérifier les deux portables Windows issus de `4f212cf`, les versions, les icônes et les contenus extraits.
- [x] Actualiser les 17 scénarios de publication concernés par le pointage, le calendrier, le stock et la représentation des collègues en LAN. Conserver les vérifications de prix, de sauvegarde et de rendu.
- [ ] Vérifier la lisibilité des montants en conditions réelles sur les postes Windows.

### 0.9.5 · Le badge du cariste

- [x] Présenter et ranger le badge en vues subjective et extérieure. Le pseudo se règle au vestiaire en solo et dans le salon en réseau.
- [x] Enregistrer le pointage au contact, avec un portrait en tenue, une coche verte et « Au boulot Feignasse !!! » pendant quatre secondes.
- [x] Laisser chaque collègue pointer immédiatement et remplacer la confirmation précédente. Générer les photos du côté des clients.
- [x] Vérifier les quatre identités successives sur les quatre postes du [salon LAN](tests/multi4.cjs), puis la [carrière sur serveur dédié](tests/serveur.cjs) sur deux jours avec reconnexion et changement de place.
- [x] Vérifier les deux portables Windows issus de `b07e81e`, les versions, les icônes et les contenus extraits.
- [ ] En conditions réelles sur Windows, vérifier la lisibilité du badge et de la borne en passant à quatre à la suite.

### 0.9.4 · Numérotation et organisation du service

- [x] Aligner les versions du jeu, du serveur, de la page web et des exports. Contrôler leur cohérence avant compilation.
- [x] Relier les séries 0.3 à 0.9 aux étapes de la feuille de route et aux révisions d’origine dans [l’historique](docs/VERSIONS.md).

En carrière, suivez le chemin violet jusqu’à la porte du personnel du garage sud. Appuyez sur **E** devant la pointeuse à gauche de la porte. Au dernier pointage des joueurs présents, l’horloge démarre à 8 h et **Tab** ouvre la tablette.

Dans **Commandes**, choisissez **Aujourd’hui** pour livrer dans l’ordre voulu, au quai et selon le mode demandés. **Demain** indique les colis à préparer et les achats à prévoir, déduction faite du stock et des arrivages. Les colis de demain restent en réserve jusqu’au prochain service. La journée se termine à 18 h. Le bouton d’avance et le raccourci T ont été retirés.

### Carrière · Organisation du service

- [x] Ouvrir les demandes du jour ensemble. Respecter les quais, les modes de transport et la fermeture. Conserver les paiements des anciennes sauvegardes.
- [x] Distinguer les départs de la journée et la préparation de J+1 sur la tablette, la fiche de stock et la scanette. Protéger les réserves du lendemain contre un envoi anticipé.
- [x] Remplacer l’avance rapide par le pointage quotidien au garage sud, avec flèche de guidage et témoin d’équipe. Conserver le vestiaire accessible.
- [x] Synchroniser les badges par profil, fermer la tablette avant la prise de service et gérer les retours sur le serveur et chez un joueur hôte.
- [x] Contrôler le [parcours à pied](tests/accueil.py), [trois journées](tests/pointage.py), les [départs et les reprises](tests/commandes_jour.py) et la [carrière sur serveur dédié](tests/serveur.cjs). Le [salon avec quatre postes](tests/multi4.cjs) refuse un badge à distance et attend les quatre pointages.
- [x] Reconstituer les sauvegardes historiques sans champs de pointage dans les tests des [étiquettes](tests/colis.py) et de la [comptabilité](tests/economie.py).

**Contrôle de la 0.9.4 · `9df5987`** — Version Windows des deux lanceurs et des deux applications, icônes, révision, sources extraites, pointage et commandes, console et liaisons LAN vérifiés.

**Contrôle du premier essai `6ed8e16`** — Contenu extrait comparé aux sources, lanceurs, icônes et protocoles vérifiés.

- [ ] **Essai sur les postes Windows** · Tester la portée de la borne à quatre et la lisibilité du tableau J+1 à la résolution de chaque joueur.

<details>
<summary>Archives des essais Windows et correspondance des versions</summary>

Les fichiers ci-dessous portent le numéro affiché à leur publication. Le [tableau des versions](docs/VERSIONS.md) rattache chaque essai à sa série et à sa révision. Pour la version actuelle, utilisez les deux téléchargements en haut de page.

**0.9.10 · Interface de conduite, pause et manuel · LAN 37**

**[Client Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Client-7ebd71c-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.10](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/Opti-Interface/windows/Quai-07-v0.9.10-Serveur-7ebd71c-Windows-x64.exe)** · [Sources `7ebd71c`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/7ebd71c601bc0eb09ba2dde18428509524f01dda)

**0.9.9 · Tablette plein écran et panier modifiable · LAN 37**

**[Client Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Client-2199e02-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.9-Serveur-2199e02-Windows-x64.exe)** · [Sources `2199e02`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/2199e02c6baeb527464bb08416c36c132dd3485f)

**0.9.8 · Boutique et menu de la cour · LAN 37**

**[Client Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Client-6e40ee8-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.8-Serveur-6e40ee8-Windows-x64.exe)** · [Sources `6e40ee8`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6e40ee88e55c0435b04dd708d7c8c78990a31dff)

**0.9.7 · Pictogrammes des marchandises · LAN 37**

**[Client Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Client-3a7b7f4-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.7](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/UP-Tablette/windows/Quai-07-v0.9.7-Serveur-3a7b7f4-Windows-x64.exe)** · [Sources `3a7b7f4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/3a7b7f45935c5a5ef6d2da5480b7eefe1a11f2ad)

**0.9.6 · Journal des commandes · LAN 37**

**[Client Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Client-4f212cf-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.9.6-Serveur-4f212cf-Windows-x64.exe)** · [Sources `4f212cf`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/4f212cf1870f76dcbc38180804490e22904d9416)

**0.9.5 · Badge personnel · LAN 37**

**[Client Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Client-b07e81e-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.5](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.5-Serveur-b07e81e-Windows-x64.exe)** · [Sources `b07e81e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b07e81e1c34ef78ff28f44491a093fc87d5efff4)

**0.9.4 · Pointage quotidien · LAN 37**

**[Client Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Client-9df5987-Windows-x64.exe)** · **[Serveur Windows x64 · 0.9.4](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.9.4-Serveur-9df5987-Windows-x64.exe)** · [Sources `9df5987`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/9df59871c8e4163535b184f86e6a1170290b1748)

**0.9.4 · Premier essai du pointage · LAN 37**

**[Client Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-6ed8e16-Windows-x64.exe)** · **[Serveur Windows x64 · 6ed8e16](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-6ed8e16-Windows-x64.exe)** · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/6ed8e168b4d85cdaad990bbc0ce7b398f8298244)

**0.9.3 · Premier serveur dédié · LAN 36**

**[Client Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Client-25d4270-Windows-x64.exe)** · **[Serveur Windows x64 · 25d4270](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Serveur-25d4270-Windows-x64.exe)** · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/25d4270bf4ffd082e34d57b8a55ec6697d4df614)

**Serveur dédié LAN** · `multi-3-4-joueurs` · [Installation](docs/MULTI-4.md) · [Comparatif F10 et mesures](docs/BENCH-SERVEUR.md)

Lancez **Quai 07 Serveur** sur un seul PC, choisissez **Carrière** ou **Libre**, puis **Démarrer le serveur**. Chaque joueur lance le **Client**. Sur le PC du serveur, utilisez **Multijoueur LAN → Rejoindre le serveur de ce PC**. Les autres saisissent l’IPv4 affichée dans la console. L’hébergement classique et le solo restent accessibles depuis le client.

**0.9.2 · Salon LAN**

**[Télécharger le portable Windows x64 · Salon LAN · f02bf28](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe)** · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Salon-f02bf28-Windows-x64.exe) · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/f02bf28ece130bf7f899d8b89149f2c01114a38e)

**Salon LAN** · `multi-3-4-joueurs` · protocole 36 · [Mode d’emploi et essais](docs/MULTI-4.md)

Choisissez votre pseudo et votre tenue dans **Mon personnage**. Quand deux à quatre joueurs ont tous cliqué sur **Prêt**, l’hôte peut lancer la partie. Les invités déconnectés peuvent revenir pendant que les autres continuent.

**0.9.1 · LAN à quatre**

**[Télécharger le portable Windows x64 · Multi 4 · a294639](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe)** · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/multi-3-4-joueurs/windows/Quai-07-v0.2.11-Multi-4-a294639-Windows-x64.exe) · [Sources](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/a294639c04ec7c04fb55c4c832716949e021c834)

**LAN à quatre** · `multi-3-4-joueurs` · protocole 35 · [Mode d’emploi et performances](docs/MULTI-4.md)

L’hôte peut accueillir trois invités. Chacun dispose de son véhicule de départ. Tous les autres modèles sont disponibles à un exemplaire pour toute l’équipe une fois acquis. Utilisez la même révision sur chaque poste.

**0.8.10 · Tenues PBR · LAN 34**

**[Télécharger le portable Windows x64 · Tenues PBR 17.7.41 · 16c2a36](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe)** · [Dépôt](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) · [Taille et empreinte](CONCEPT.md#télécharger-lexécutable)

</details>

**Essai précédent · [Tenues PBR 17.7.41](#tenues-pbr-17741)** · `correction-visuelle-personnage` · LAN 34

**17.7 intégrée à `main` · v0.2.11** · [Gag et essoufflement](#voix-du-cariste-17731) · LAN 33

**[Publication Windows de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest)** · Vérifier que le tag correspond au [dernier commit de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commits/main/) après les [contrôles LAN et Windows](#publication-windows-et-test-lan).

**[Archive d’essai Windows x64 · 53e4f26](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe)** · 153,3 Mo · non signé · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe)

| Repère | État vérifié |
|---|---|
| Archive d’essai | `essai-17.7` · [code `53e4f26`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/53e4f267a61be10254fdb22b3b5272f258d0fa01) · [exécutable archivé par `b8cc4bc`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/b8cc4bca94574506b885d6ce4a385ad40b672605) |
| Menu en LAN | Client et serveur v0.9.16 de même révision · LAN 37 · extension dédiée 1 |
| Prochaine validation | Essai sur quatre PC Windows en réseau local avec stock plein |
| Intégration sur `main` | 1er janvier 2027 · multijoueur à quatre, salon, serveur dédié et badge jusqu’à `de26177` |
| Intégration de la cour | 31 décembre 2026 · avance rapide de `8e67411` à [`12cc596`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/12cc596828dd2cd7dec9910d0bcde4d99cd68846) |
| Archive précédente | [Garage sud 17.6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/main/windows/Quai-07-v0.2.11-Garage-sud-17.6-0509992-Windows-x64.exe) · code `0509992` · archive `8e67411` · LAN 24 |

Les étapes **01 à 17.7** sont intégrées à `main`. La [17.7](#étape-177--cour-extérieure) regroupe les huit parties de la cour et les améliorations jusqu’aux voix du cariste. La [feuille de route d’origine](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/48a69e8e05a250b43e19b616e1e9f0440a3c338c/ROADMAP.md) couvre les treize premières étapes.

[Guide du jeu](CONCEPT.md) · [Publication Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest) · [Feuille de route graphique](ROADMAP-GRAPHIQUE.md)

**Publication historique** · [Windows x64 650c756](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-650c756/Quai-07-v0.2.11-Windows-x64.exe) · [65 scénarios réussis et tests Windows solo, LAN et démarrage](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52612121402).

## Serveur dédié LAN · sept étapes

**Première publication · 0.9.3** · [Versions et protocoles](docs/VERSIONS.md)

1. [x] Séparer l’horloge du jeu de l’affichage. Conserver les règles de conduite, les collisions et les commandes du mode classique.
2. [x] Exécuter le dépôt dans un processus sans rendu WebGL ni sortie audio. Garder les matrices nécessaires aux contacts et limiter les tests aux colis proches.
3. [x] Ouvrir les quatre places réseau, dont J1. Reprendre le salon, le vestiaire, les pseudos et le contrôle de préparation. Transférer le rôle de chef si nécessaire.
4. [x] Isoler trois carrières et leurs copies de secours. Conserver le service après une coupure, arrêter l’horloge à vide et retrouver le profil au retour.
5. [x] Administrer les sessions depuis la console Windows. Afficher l’adresse, la latence, les joueurs, la charge processeur, la mémoire et le journal. Prévoir mot de passe, exclusion, réduction et arrêt avec sauvegarde.
6. [x] Intégrer le [comparatif F10 et le scénario automatisé](docs/BENCH-SERVEUR.md) avec quatre conducteurs et 144 palettes. Mesurer séparément la simulation, les états reçus et le rendu sur le PC de jeu.
7. [x] Préparer deux cibles Windows x64 autonomes, une icône commune et des profils de données distincts.

**Contrôle des deux portables `25d4270`** — Contenu extrait comparé aux sources, lanceurs, icônes et protocoles vérifiés.

**Validation matérielle à faire** — Reprendre le même parcours sur quatre PC Windows, d’abord en hébergement classique puis en dédié. Vérifier la réduction de la console, le pare-feu privé, une coupure Wi-Fi et le passage au jour suivant.

## Salon LAN · protocole 36

**Première publication · 0.9.2** · [Versions et protocoles](docs/VERSIONS.md)

- [x] Préparer deux à quatre fiches avant toute simulation. Partager les pseudos uniques, les tenues du vestiaire solo et les portraits.
- [x] Réserver le lancement à l’hôte une fois tous les joueurs prêts. Accepter une annulation avant le départ.
- [x] Laisser le service en marche si un invité perd le réseau. Réessayer automatiquement et proposer la dernière adresse.
- [x] Accepter une arrivée en cours de service après validation individuelle. Refuser un cinquième poste.
- [x] Suivre chaque tête en vue subjective et en cabine, avec atténuation selon la distance et prise en compte des obstacles.
- [x] Vérifier la coupure TCP d’un invité et son retour dans un groupe de quatre instances Electron. [Mode d’emploi et contrôles](docs/MULTI-4.md).
- [x] Compiler le portable Windows `f02bf28`, contrôler son contenu et son icône puis exécuter les huit contrôles sur les fichiers extraits.
- [ ] Essayer le salon sur quatre PC Windows, couper le Wi-Fi d’un invité puis contrôler sa tenue, son pseudo et la continuité du service.

## LAN à quatre · protocole 35

**Première publication · 0.9.1** · [Versions et protocoles](docs/VERSIONS.md)

- [x] Accueillir trois invités, refuser le cinquième joueur et les doublons, réattribuer une place libérée.
- [x] Réserver le véhicule initial de chacun et partager un exemplaire de chaque autre modèle. Conserver énergie, usure et progression.
- [x] Synchroniser six paires de véhicules, les piétons, les outils, les tenues, les commandes et les déconnexions.
- [x] Vérifier les accès concurrents, les profils reconnectés en ordre inverse et la reprise d’un poste ralenti.
- [x] Mesurer le transport avec un à trois invités, la simulation de l’hôte et quatre processus de jeu. [Résultats et protocole](docs/MULTI-4.md).
- [x] Compiler le portable Windows `a294639`, contrôler son contenu et son icône puis exécuter les neuf contrôles sur les fichiers extraits.
- [ ] Valider le confort de conduite et le rendu sur quatre PC Windows physiques en réseau local.

## Étape 17 · Diversifier la carrière

L’ordre de travail est validé. Les nouveautés entrent en jeu avant le rachat et restent disponibles ensuite. Chaque activité doit pouvoir remplacer une partie du travail habituel. On garde le service de douze minutes, le choix du joueur et la possibilité de progresser seul.

| Ordre | Étape | Ce que fera le joueur |
|---|---|---|
| **17.1** | **Journées variées · validée** | Préparer une journée calme ou chargée, absorber un arrivage groupé, choisir ses missions et s’adapter à des imprévus espacés. |
| **17.2** | **Marchandises spéciales · validée** | Adapter les prises aux tuyaux longs, bobines de câble qui roulent, fûts, citernes avec ballottement, vitrages verticaux, machines décentrées, palettes doubles et sacs. Prévoir un levage coordonné à deux et une solution solo. |
| **17.3** | **Missions de manutention · validée** | Libérer une rangée, réorganiser le dépôt, récupérer un chargement accidenté, reconstituer une palette, déplacer une machine, faire un inventaire et préparer des commandes mixtes. |
| **17.4** | **Semi-remorques · validée** | Envoyer les commandes E01 et E02 au traitement. Charger et décharger les camions à E03 et E04 au chariot ou par tapis embarqué. Préparer deux tournées en respectant les arrêts et la répartition des masses. |
| **17.5** | **[Travail à pied](#étape-175--travail-à-pied) · validée jusqu’à 17.5.8** | Descendre du chariot pour inspecter, scanner, sangler, filmer les palettes, manœuvrer une porte, utiliser un transpalette et intervenir sur une panne. |
| **17.6** | **Parc de véhicules · intégré** | Choisir entre transpalette électrique, gerbeur, chariot à mât rétractable, gros thermique, engins à pinces et tracteur de remorques selon le travail. |
| **17.7** | **Cour extérieure · sept paliers, accueil et voix du cariste 17.7.31 sur `main`** | Gérer le trafic, les conteneurs, les chargements latéraux et les transferts entre bâtiments, y compris de nuit et sous la pluie avec une adhérence réduite. |

### Étape 17.1 · Journées variées

Les volumes ci-dessous décrivent le calendrier historique. Pour les nouvelles parties avec les sept paliers activés, voir le [programme de 28 étapes](CONCEPT.md#carrière-en-sept-paliers--17717).

**[Portable Windows x64 · v0.2.11 · 2a284b2](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Journees-17-1-2a284b2-Windows-x64.exe)** · [Règles et primes](CONCEPT.md#journées-variées--essai-171). Les deux joueurs doivent lancer cette même révision pour tester les missions en LAN.

- [x] Conserver les jours 1 à 4 et les quatre dates déjà annoncées lors de la reprise d’une ancienne carrière. Varier ensuite les produits, quantités, créneaux et échéances. Afficher les profils dans **Tab → Commandes** et le lendemain au bilan.
- [x] Alterner les services calmes, réguliers, soutenus et les groupages. Le client fournit six palettes en une fois. Tenir compte des tapis occupés, de la réserve, de la file et du budget.
- [x] Proposer six clients ponctuels et trois conditions de prime. Accepter remplace une demande pour le même lot. Refuser ou laisser expirer conserve la demande habituelle sans frais.
- [x] Espacer les sept imprévus, conserver les prévisions au rechargement et partager le premier choix accepté par l’hôte en LAN.
- [x] [Tester le calendrier](tests/planning.py) sur 1 008 journées et contrôler les achats, les primes, les décisions et la reprise avec quatre palettes en file.
- [x] Rééquilibrer la part des commandes informatiques sans modifier les prix. Avec le tirage 171, la [simulation](tests/rythme.py) sans missions facultatives atteint le rachat au jour 43 après 745 expéditions en solo comme en LAN. La date de rachat dépend du tirage et des choix de conduite.
- [x] Compiler le portable Windows de `2a284b2`, comparer son contenu aux sources, puis contrôler le jeu extrait sous Electron en solo et en LAN sur un même poste. L’offre de J5 acceptée par l’invité est conservée après redémarrage.
- [x] Validation de l’étape 17.1 par le créateur.

### Étape 17.2 · Marchandises spéciales

**[Télécharger le portable Windows x64 · v0.2.11 · baa5ef6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Marchandises-17-2-baa5ef6-Windows-x64.exe)** · Utiliser la même révision sur les deux PC en LAN.

[Guide des huit marchandises](CONCEPT.md#marchandises-spéciales--essai-172) · **F1** en mode libre. La carrière se joue aussi avec les seules commandes habituelles.

- [x] Créer huit charges reconnaissables en 3D, avec leurs étiquettes, masses, consignes, dimensions et réactions aux manœuvres. Ajuster les collisions, le guide des lames, les impacts et les prises.
- [x] Ajouter les huit produits à la boutique, à la réserve et aux livraisons. Proposer une substitution facultative chaque jour de la série 17.1. Conserver les missions, groupages, contrats et horaires existants.
- [x] Permettre le transport de la palette double en solo au centre ou à deux, côte à côte, en position basse. Synchroniser la décision et la charge unique avec le protocole LAN 12. Sécuriser la dépose en cas de coupure.
- [x] [Tester les huit prises et les expéditions](tests/marchandises.py), les efforts de conduite, la reprise, les deux commandes de dépose et la déconnexion. [Contrôler la substitution](tests/planning.py) sur 1 008 journées et le paiement avec une mission en parallèle.
- [x] Compiler le portable Windows x64 `baa5ef6` et comparer les fichiers extraits aux sources. Contrôler sous Electron Linux la reprise solo, le levage en tandem et la conservation du lot et de la mission après reconnexion LAN.
- [x] Validation de l’étape 17.2 par le créateur.

### Étape 17.3 · Missions de manutention

**[Télécharger le portable Windows x64 · v0.2.11 · 5773bd6](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Sauvetage-17-3-5773bd6-Windows-x64.exe)** · Utiliser la même révision sur les deux PC en LAN.

[Guide des sept activités](CONCEPT.md#missions-de-manutention--essai-173) · **F2** en mode libre · **Tab → Commandes** en carrière.

- [x] Libérer la rangée A, réorganiser deux emplacements, récupérer la verrerie accidentée, regrouper deux demi-lots, déplacer la machine, faire un inventaire et préparer un lot mixte.
- [x] Proposer une mission le matin dès le premier jour du calendrier varié. Conserver la commande habituelle sans intervention. Le premier choix entre manutention et marchandise spéciale remplace une seule commande.
- [x] Séparer les charges du client du stock acheté. Contrôler les positions, les étages, les retraits des lames, les relevés et le paiement unique. Permettre le remplacement après casse et la reprise le lendemain.
- [x] Afficher un plan dans le sélecteur F2, des repères colorés en 3D, la distance et l’étape en cours. Partager la mission en LAN avec le protocole 13.
- [x] Contrôler les [sept scénarios libres](tests/manutention.py), le [calendrier et la reprise en carrière](tests/planning.py).
- [x] Séparer le raccourci des missions (**F2**) de celui de l’occlusion (**Maj + F2**) et [tester les deux en conduite](tests/effets.py).
- [x] Compiler le portable Windows x64 de `07e1040` et comparer les fichiers extraits aux sources. Contrôler sous Electron Linux la carrière solo, l’inventaire partagé, le regroupement et la validation par l’invité après reconnexion.
- [x] Assouplir les virages de **Sauver un chargement** en conservant la casse sur choc violent. [Tester le trajet complet, les corrections de direction, la marche arrière et le pilotage par l’invité](tests/manutention.py).
- [x] Compiler la révision `5773bd6`, vérifier son contenu et terminer le sauvetage dans le jeu extrait sous Electron Linux en solo et en LAN local.
- [x] Validation de l’étape 17.3 par le créateur après le correctif du sauvetage.

### Étape 17.4 · Semi-remorques

**[Télécharger le portable Windows x64 · v0.2.11 · 318b926](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Fond-tapis-17-4-318b926-Windows-x64.exe)** · Portable non signé · 158,0 Mo

**[Premier essai des gags · Windows x64 · v0.2.11 · 37c9471](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Gags-17-4-37c9471-Windows-x64.exe)** · Portable non signé · 158,0 Mo

**[Essai précédent des quatre quais · Windows x64 · v0.2.11 · 28c3b13](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Quais-E01-E04-17-4-28c3b13-Windows-x64.exe)** · Portable non signé · 157,9 Mo

**[Essai précédent à un seul quai · Windows x64 · v0.2.11 · db8873a](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Porte-S01-17-4-db8873a-Windows-x64.exe)** · Portable non signé · 157,9 Mo

[Guide des deux quais et tarifs](CONCEPT.md#semi-remorques--essai-174) · **F2 → 08, 09 ou 10 → E03 ou E04 → Équipement du camion** · **F2 → 11 · Deux tournées** · **Tab → Commandes** en carrière.

- [x] Ouvrir le premier quai de semi à l’est (S01 dans le premier essai, désormais E03). Modéliser la semi de 13,5 m, le pont mobile, les volets, la signalisation et le départ du tracteur diesel.
- [x] Décharger deux palettes, charger une tournée à deux arrêts et échanger des lots. Montrer le plan du chargement, l’arrêt sur les étiquettes et le centre de gravité des charges embarquées.
- [x] Bloquer le passage pendant la manœuvre du pont et avec les fourches hautes. Vérifier les positions, l’accès au premier arrêt, la répartition des masses, les deux chariots et les lames avant le départ.
- [x] Conserver la rotation des sept missions internes et le choix exclusif du matin. Enregistrer les travaux en cours et les rémunérations. Partager le quai en LAN avec le protocole 14.
- [x] [Conduire les trois parcours](tests/remorques.py) et [reprendre une carrière](tests/planning.py) sur le pont et pendant sa fermeture. Vérifier que la prime reste unique.
- [x] Compiler le portable Windows x64 de `6f9c811`, comparer son contenu aux sources, puis contrôler les trois parcours en solo, le pont partagé et la tournée en carrière sous Electron Linux.
- [x] Conserver la porte et les équipements du quai est après le départ de la semi. Vérifier le pont relevé, le passage bloqué et la réouverture au prochain chargement dans les [essais F2](tests/remorques.py), la [carrière](tests/planning.py) et le [jeu en réseau](tests/lan.cjs).
- [x] Compiler le correctif `db8873a` et vérifier le portable et le maintien de la porte sur les deux postes de la session LAN locale.
- [x] Transférer les commandes E01 et E02 sur deux convoyeurs indépendants vers le traitement. Retirer les camions et leurs diesels des couloirs de 19 m.
- [x] Réserver les deux quais latéraux aux semi-remorques. E03 à l’est partage sa porte avec les collectes sous contrat de L’expansion. E04 ouvre à l’ouest entre A et B.
- [x] Afficher l’équipement du camion sur la tablette avant la réservation et sur la fiche du colis de mission. Proposer le choix dans F2. Le tapis embarqué avance les palettes une à une après dégagement des fourches.
- [x] Conserver la rotation des trois offres sur le quai choisi et proposer deux tournées simultanées dans un seul créneau. Synchroniser les ponts et les tapis en LAN avec le protocole 15.
- [x] Tester les douze manœuvres, les refus de départ et les deux départs séparés. Reprendre une carrière pendant un transfert et entre les départs. Contrôler le forfait unique de 480 € et 10 XP.
- [x] Vérifier sous Electron les deux ordres de départ en réseau local. En carrière, l’invité suit les transferts automatiques de M03 et M04 et valide le départ à E04 avant celui d’E03, même après l’arrêt des deux chariots.
- [x] Archiver le portable `28c3b13` sur la branche d’essai. Comparer les sources extraites et contrôler les quatre quais en solo et en LAN sous Electron Linux.
- [x] Animer le fond des couloirs E01 et E02 pendant quatre secondes à partir de 8,30 s du cycle. Réserver les neuf [gags et leurs bruitages](CONCEPT.md#gags-des-tapis) au pilote qui regarde dans l’axe depuis la cabine. Texturer les modèles 3D en PBR.
- [x] Remplacer les deux tirages par **Pierre, feuille, café** quand les arrivées coïncident à un pas de physique près (1/120 s). Conserver le choix en sauvegarde et en LAN, avec une seule livraison comptée par palette.
- [x] Proposer les dix scènes hors partie avec **G à l’accueil**, lecture, pause, reprise au curseur et redémarrage. Mémoriser **Options → Gags des tapis** sur chaque PC. Ajouter le [scénario de tirage et de reprise](tests/gags.py).
- [x] Archiver le portable `37c9471` des gags. Contrôler les sources extraites, le tirage simultané des deux tapis et les essais à deux joueurs sous Electron Linux.
- [x] Remplacer l’ouverture noire d’E01 et E02 par le fond PBR permanent des animations. Vérifier la continuité du décor à vide, pendant le gag, après livraison et lorsque les gags sont désactivés.
- [x] Archiver le portable `318b926` du fond permanent et vérifier son contenu par rapport aux sources de la branche d’essai.
- [x] Validation de l’étape 17.4 par le créateur après le correctif du fond des tapis.

**Contrôles à conserver sous Windows**

- [ ] Sur le portable Windows, examiner les dix scènes avec **G**, puis suivre un colis dans chaque couloir en cabine. Détourner le regard, changer de vue et désactiver les gags sur un seul poste en LAN. Vérifier la discrétion des bruitages et le décompte des deux livraisons.
- [ ] En LAN sur deux PC Windows, charger chacun une semi. Essayer une tournée mixte, inverser les équipements, puis vérifier les deux portes après les départs.
- [ ] Contrôler le gabarit, les manœuvres, l’équilibre et la rémunération des deux tournées en coopération sur deux PC Windows.

### Étape 17.5 · Travail à pied

Le créateur a validé les huit parties de la 17.5, y compris les ajouts de gameplay à pied. Les vérifications en conditions réelles ci-dessous restent utiles pour les futures régressions.

| Ordre | Contenu |
|---|---|
| **17.5.1** | **Personnage, déplacements, entrée et sortie du chariot · validée** |
| **17.5.2** | **Animations corporelles et synchronisation multijoueur · validée** |
| 17.5.3 | Interactions avec l’environnement |
| 17.5.4 | Scanner et inspection des marchandises |
| 17.5.5 | Sanglage et filmage des palettes |
| 17.5.6 | Transpalette manuel et physique |
| 17.5.7 | Maintenance et dépannage |
| 17.5.8 | Intégration dans les missions et équilibrage |

#### 17.5.1 · Personnage et déplacements en solo

**[Télécharger le portable Windows x64 · v0.2.11 · 903269e](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Cariste-17-5-1-903269e-Windows-x64.exe)** · Portable non signé · 158,0 Mo

[Commandes et conditions de sortie](CONCEPT.md#travail-à-pied--essai-1751) · **X** pour descendre et remonter · **V** pour changer de vue à pied.

- [x] Permettre de quitter le chariot depuis les trois vues en mode libre et en carrière solo. Exiger l’arrêt complet, les lames vides posées au sol en mode Déposer, une place libre à côté de la cabine et un stationnement hors de la semi.
- [x] Garder le chariot immobile. Permettre au personnage de marcher, de presser le pas et de regarder autour de lui en vue de suivi ou à hauteur des yeux. Reprendre le volant depuis un côté de la cabine.
- [x] Conserver la tablette en carrière et la reprise à pied en solo. Réserver la marche au solo dans le premier essai.
- [x] [Tester la marche sous Chromium](tests/pieton.py), notamment la sortie côté opposé, le refus si la cabine est bloquée, les obstacles, la sauvegarde et le retour au volant.
- [x] Adapter la liste des commandes en pause aux petits écrans en portrait et en paysage.
- [x] Compiler le portable Windows x64 de `903269e` et vérifier les fichiers extraits. Tester la remontée en solo et le maintien des deux joueurs en cabine en LAN sous Electron.
- [ ] Sur le portable Windows, essayer les deux vues à pied et la remontée de chaque côté. Vérifier les refus de sortie en mouvement, en charge et en espace étroit, puis reprendre une carrière sauvegardée dans une allée.
- [x] Validation de la 17.5.1 par le créateur.

#### 17.5.2 · Animations corporelles et synchronisation multijoueur

**[Télécharger le portable Windows x64 · v0.2.11 · e2967f0](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Duo-17-5-2-e2967f0-Windows-x64.exe)** · Portable non signé · 158,0 Mo

[Guide de la marche en LAN](CONCEPT.md#marche-en-lan--essai-1752) · **Protocole LAN 16** · Mettre les deux PC à jour avec la même révision.

- [x] Distinguer visuellement les deux caristes et montrer le partenaire en mouvement dans l’allée et assis au volant.
- [x] Conserver les commandes et les conditions de descente du solo en service libre et en carrière LAN. Permettre aux deux joueurs de marcher en même temps. Permettre à chaque joueur de remonter uniquement dans son propre chariot.
- [x] Confier à l’hôte les déplacements et les collisions de sécurité entre les personnes et les chariots. Lisser les animations sur chaque poste.
- [x] Vérifier les contacts et les accès aux cabines [sous Chromium](tests/pieton.py). Tester la marche simultanée, les commandes indépendantes, la tablette et la reprise de carrière après reconnexion [avec deux instances Electron sur le même poste](tests/lan.cjs).
- [x] Compiler le portable Windows x64 de `e2967f0` et vérifier les fichiers extraits. Contrôler la marche à deux en service libre et en carrière sous Electron Linux à partir de ces fichiers.
- [ ] Sur deux PC Windows, sortir ensemble, se croiser dans une allée et vérifier la fluidité des mouvements. Essayer de monter dans le chariot du partenaire, puis reprendre chacun son véhicule.
- [ ] Alterner les rôles entre le conducteur et le piéton. Contrôler les contacts et la visibilité du partenaire en service libre puis en carrière LAN.

#### 17.5.8 · Corrections sur `main`

- [x] Séparer la fiche colis du guide des fourches en cabine et adapter les jauges aux petites fenêtres. Vérifier les six panneaux et le contenu de la fiche sur huit formats dans [Fiabilité](tests/fiabilite.py).
- [x] Contrôler le retour aux matériaux et géométries d’origine dès la première bascule, puis la stabilité des compteurs WebGL après le premier reflet dans [Matières](tests/matieres.py).

#### 17.5.8 · Recharge manuelle

**[Télécharger le portable Windows x64 · v0.2.11 · a8df184](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Recharge-17-5-8-a8df184-Windows-x64.exe)** · Portable non signé · 158,2 Mo

[Guide de la recharge](CONCEPT.md#brancher-le-chariot) · **F2 → Travail à pied → 08 · Recharger le chariot** · LAN 22

- [x] Prendre la fiche sur le côté de la borne et la brancher sur le flanc gauche du chariot, au-dessus de la roue arrière. Animer les mains, le câble et la trappe.
- [x] Afficher la disponibilité, le chariot connecté, la charge et les secondes restantes. Suspendre la recharge pendant une coupure.
- [x] Déclencher le bruit électrique et les étincelles au départ si la fiche reste engagée. Conserver la fiche coincée et la borne en erreur jusqu’au lendemain.
- [x] [Tester les quatre gestes](tests/recharge.py), les deux capacités, la sauvegarde et le passage au lendemain. [Vérifier en LAN](tests/lan.cjs) la borne partagée, l’arrachement, la déconnexion et le changement de profil invité.
- [x] Vérifier le portable Windows x64 de `a8df184` et tester les fichiers extraits sous Chromium et Electron, en solo et en LAN.
- [ ] Sur deux PC Windows, vérifier la lisibilité et le volume du claquement depuis les deux chariots. Comparer un départ débranché et un départ branché.

#### 17.5.8 · Visibilité des renforts

**[Télécharger le portable Windows x64 · v0.2.11 · b3a3c33](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Renforts-17-5-8-b3a3c33-Windows-x64.exe)** · Portable non signé · 158,2 Mo

- [x] Conserver les sangles orange et le film noir à distance sur les cartons et les marchandises spéciales compatibles, avec les étiquettes visibles.
- [x] Regrouper les protections à distance sans interrompre une pose en multijoueur ni les oscillations des marchandises. Corriger le passage des cerclages à travers le film des fûts.
- [x] [Tester les changements de détail](tests/renforts.py) de 4 à 30 m, les palettes regroupées, le recyclage et la stabilité des lots sur 144 cartons.
- [x] Comparer à chaud une vue générale Ultra avec et sans les deux protections sur les 144 cartons. Sous Chromium en 896 × 504, les 144 restent regroupés. Le compteur passe de 2 439 à 2 443 appels de rendu par image, reflet compris. Cette mesure porte sur le nombre d’appels, sans estimation des FPS sur PC.
- [x] Vérifier le portable Windows x64 de `b3a3c33` et tester les fichiers extraits sous Chromium et Electron, y compris la reprise en LAN.
- [ ] Sur Windows, tester **F2 → Travail à pied → 02 · Sangler et filmer**. Vérifier la lisibilité en reculant puis depuis la cabine et la vue générale.

#### 17.5.8 · État des colis

**[Télécharger le portable Windows x64 · v0.2.11 · cf45e2e](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Etat-17-5-8-cf45e2e-Windows-x64.exe)** · Portable non signé · 158,2 Mo

- [x] Donner aux sangles un seuil commun d’environ 17° et limiter l’influence du poids à ±8 %. Garder les particularités d’équilibre et les renforts.
- [x] Attribuer 100, 140 ou 180 points au contenu selon sa fragilité. Mesurer les chocs contre les charges, le décor, les chariots et les piétons. Ignorer les petits contacts et regrouper les impacts simultanés.
- [x] Afficher les jauges en jeu, distinguer le contenu des sangles sur la fiche et retrouver l’état depuis la scanette et le stock. Déclencher une seule casse à zéro.
- [x] Conserver le plein tarif jusqu’à 30 % de dégâts. Appliquer la décote au colis livré et conserver son montant après recyclage de la palette ou reprise de la carrière.
- [x] Vérifier les [chocs](tests/etat_chocs.py), les [jauges](tests/etat_ui.py), la [facturation](tests/etat_prix.py), les [sauvegardes](tests/etat_reprise.py) et la [reconnexion LAN](tests/lan.cjs) avec le protocole 21.
- [x] Compiler le portable Windows x64 de `cf45e2e` et vérifier les fichiers extraits. Contrôler les chocs, les jauges, les comptes et la reprise sous Chromium puis la reconnexion avec deux instances Electron sous Linux à partir de ces fichiers.
- [ ] Vérifier sur deux PC Windows le niveau de tolérance des chocs et la lecture des jauges en cabine et à pied. Contrôler le prix net après une livraison de l’invité.

#### 17.5.8 · Chutes sur les quais

**[Télécharger le portable Windows x64 · v0.2.11 · 5707478](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Chutes-17-5-8-5707478-Windows-x64.exe)** · Portable non signé · 158,2 Mo

[Guide des chutes](CONCEPT.md#chutes-sur-les-quais) · **F2 → Travail à pied → 07 · Chute au quai D01** · Protocole LAN 20 sur les deux postes.

- [x] Ouvrir à pied les zones de réception D01 et D02, les départs E01 et E02 et les ponts abaissés des semi-remorques E03 et E04. Attendre la sortie des caristes avant de fermer les accès.
- [x] Détecter les contacts réels avec les palettes et les chariots. Adapter la projection à la direction et à la vitesse du choc, jouer un seul cri et animer les membres jusqu’au relevage automatique.
- [x] Suspendre les commandes pendant la chute et retrouver la caméra initiale après 4,2 secondes. Dégager le cariste si son point de chute est occupé.
- [x] Ajouter un exercice indépendant pour essayer le choc et l’esquive sans toucher à la carrière ou au parcours complet.
- [x] Vérifier les [passages](tests/zones.py), les [six transferts](tests/chutes.py), les [animations](tests/cariste.cjs) et les [chocs entre joueurs](tests/lan.cjs) dans les deux sens.
- [x] Compiler le portable Windows x64 de `5707478` et vérifier les fichiers extraits. Contrôler les chutes sur les six quais sous Chromium et la coopération avec deux instances Electron sous Linux à partir de ces fichiers.
- [ ] Vérifier sur deux PC Windows le cri à distance, la fluidité de la projection et le retour en vue subjective et en vue de suivi.

#### 17.5.8 · Transpalette de poche

**[Télécharger le portable Windows x64 · v0.2.11 · 3d77795](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Timon-17-5-8-3d77795-Windows-x64.exe)** · Portable non signé · 158,1 Mo

[Commandes et parcours](CONCEPT.md#atelier-à-pied--essai-groupé-175) · **F2 → Travail à pied → 03** · Protocole LAN 19 sur les deux postes.

- [x] Utiliser le clic droit pour les gestes à pied et conserver les commandes au volant.
- [x] Montrer à la ceinture la scanette et le rouleau inutilisés. Ajouter le transpalette à la molette et son voyant de disponibilité.
- [x] Animer la sortie et le rangement avec **E**. Caler le gémissement et le prout sur le geste dans les deux sens.
- [x] Garder le levage et la descente sur **Espace**. Vérifier le dégagement, empêcher le rangement en charge et préserver les anciennes sauvegardes.
- [x] Attribuer à chaque joueur un transpalette et suivre les deux charges indépendamment.
- [x] Contrôler les mains sur les poignées et les outils à la ceinture [sur les deux modèles](tests/cariste.cjs). Vérifier [les commandes et les sons en LAN](tests/lan.cjs) avec deux instances Electron.
- [x] Compiler le portable Windows x64 de `3d77795` et vérifier les fichiers extraits. Contrôler le parcours complet sous Chromium et la coopération avec deux instances Electron sous Linux à partir de ces fichiers.
- [ ] Vérifier sur deux PC Windows le geste, le volume à distance, le maniement simultané en allée et la reprise de carrière.

#### 17.5.8 · Correctif des outils à pied

**[Télécharger le portable Windows x64 · v0.2.11 · a7da5b9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Outils-17-5-8-a7da5b9-Windows-x64.exe)** · Portable non signé · 158,0 Mo

[Commandes et parcours](CONCEPT.md#atelier-à-pied--essai-groupé-175) · **F2 → Travail à pied** · Protocole LAN 18 sur les deux postes.

- [x] Conserver la première personne à la sortie de cabine et la vue de suivi à la sortie des deux vues extérieures.
- [x] Sélectionner à la molette les mains libres, la scanette et le rouleau noir. Séparer les livraisons des icônes et des voyants de disponibilité.
- [x] Animer le serrage à deux mains et poser le film au rythme de deux tours autour de la même palette. Vérifier les retours en arrière, l’annulation et les deux sens de marche.
- [x] Séparer la prise et le lâcher du timon (**E**) du levage et de la dépose (**Espace**) à vide et en charge.
- [x] Contrôler le parcours des 17 gestes et la synchronisation des outils, du film et du transpalette dans deux instances Electron sous Linux.
- [x] Compiler le portable Windows x64 de `a7da5b9` et vérifier les fichiers extraits. Contrôler le parcours complet sous Chromium et la coopération avec deux instances Electron sous Linux à partir de ces fichiers.
- [ ] Vérifier sur deux PC la lisibilité des outils en FPS et TPS, la visibilité du timon en charge et le filmage dans un espace étroit.

#### 17.5.3 à 17.5.8 · Essai groupé

**[Télécharger le portable Windows x64 · v0.2.11 · 9d71f00](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-journees-17-1/windows/Quai-07-v0.2.11-Atelier-17-5-8-9d71f00-Windows-x64.exe)** · Portable non signé · 158,0 Mo

[Parcours à pied et objectifs de carrière](CONCEPT.md#atelier-à-pied--essai-groupé-175) · **F2 → Travail à pied** · Archive du premier essai, protocole LAN 17.

- [x] **17.5.3** · Proposer les gestes accessibles à proximité. Ouvrir et fermer l’armoire Énergie 07 et le rideau E04 hors réservation. Maintenir le seuil protégé.
- [x] **17.5.4** · Lire l’étiquette, inspecter l’état au sol et relever les références de la mission d’inventaire depuis l’allée.
- [x] **17.5.5** · Adapter les renforts au type de colis, représenter les sangles et le film et intégrer leurs effets aux efforts de manutention.
- [x] **17.5.6** · Saisir le transpalette, lever une charge accessible, pousser, tirer, pivoter, déposer et libérer le timon. Conserver la référence et la masse.
- [x] **17.5.7** · Diagnostiquer les pannes de courant et de levage, intervenir avant le rétablissement automatique et entretenir les pompes indépendamment.
- [x] **17.5.8** · Intégrer trois missions facultatives en rotation, une prime par service et une progression commune. Proposer le [parcours des 17 gestes](tests/atelier.py) et six exercices séparés.
- [x] Vérifier sous Chromium les 17 gestes et les trois primes sur trois jours de carrière. Vérifier avec deux instances Electron sous Linux le relevé privé, les protections partagées et le transfert au transpalette par l’invité.
- [x] Compiler le portable Windows x64 de `9d71f00` et vérifier les fichiers extraits. Contrôler le parcours complet sous Chromium et la coopération avec deux instances Electron sous Linux à partir de ces fichiers.
- [ ] Tester sur deux PC Windows le parcours complet, les rôles inversés, les deux transpalettes, la déconnexion en charge et les commandes de quai.
- [ ] Vérifier sur trois jours de carrière le temps consacré aux gestes, les protections et les primes.

### Étape 17.6 · Parc de véhicules

**[Télécharger le portable Windows x64 · Garage sud 17.6 · 0509992](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.6/windows/Quai-07-v0.2.11-Garage-sud-17.6-0509992-Windows-x64.exe)** · Les deux postes doivent utiliser cette révision avec le protocole LAN 24.

**Intégrée à `main` · essai archivé sur `essai-17.6`** — Ouvrir le garage avec **P** en service libre ou en carrière. [Guide des engins et des défis](CONCEPT.md#parc-de-véhicules--progression-17715).

| Étape | Fonction intégrée | Contrôle en jeu |
|---|---|---|
| 17.6.1 | Garage, achat et stationnement | Livrer un engin, le rejoindre à pied, monter avec X puis reprendre l’ancien au même endroit. |
| 17.6.2 | Transpalette électrique | Déplacer une charge de plain-pied et essayer la limite de masse. |
| 17.6.3 | Gerbeur | Ranger au premier étage et contrôler la butée. |
| 17.6.4 | Mât rétractable | Approcher d’un rayon, avancer le mât avec M, déposer et rentrer le mât. |
| 17.6.5 | Gros diesel | Comparer le couple en charge, le ralenti, le plein et la consommation. |
| 17.6.6 | Pinces | Centrer un colis simple, vérifier le refus d’une palette trop large et le maintien en virage. |
| 17.6.7 | Tracteur de remorques | Atteler, virer, reculer puis dételer la remorque de parc dans la zone marquée. |
| 17.6.8 | Défis, économie et LAN | Vérifier les primes, les frais, le retour de sauvegarde, l’attribution unique et le changement de partenaire. |

- [x] Construire le garage sud de **296 m²** avec un passage de 6,40 m, sept places latérales, la zone piétonne et le tracteur avec sa remorque dans l’axe.
- [x] Garder le garage, la borne, la réception et les deux quais latéraux fixes. Prolonger le hall de 12 m vers le nord à chaque achat de C puis D. Déplacer les tapis E01 et E02 avec le mur nord et reprendre les carrières de l’ancienne annexe.
- [x] Préparer la porte est **Accès cour** de 6,40 × 4,50 m entre A et B. Les feux sont rouges et le seuil reste fermé dans cet essai. [Contrôles du plan et des accès](tests/garage.py).
- [x] Réunir les six nouveaux engins avec le chariot d’origine, les deux modes de jeu et le retour aux anciennes carrières.
- [x] Ajouter les contrôles [de conduite et d’économie](tests/parc.py), [du garage](tests/parc_ui.py) et [du parc partagé](tests/lan.cjs) avec `--parc`.
- [ ] Sur deux PC Windows, comparer la conduite et la visibilité, les arrêts sous charge et le placement de l’attelage dans les deux sens.
- [ ] Sur plusieurs services, ajuster les tarifs, l’entretien et les primes selon les retours du créateur.

### Étape 17.7 · Cour extérieure

**[Télécharger le portable Windows x64 · Voix du cariste 17.7.31 · 53e4f26](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe)** · v0.2.11 · non signé · 153,3 Mo · Dans le menu, vérifier la révision `53e4f26`.

**[Portable précédent · Transpalette manuel 17.7.30 · c9095b9](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Transpalette-17.7.30-c9095b9-Windows-x64.exe)** · v0.2.11 · non signé · 152,6 Mo · Dans le menu, vérifier la révision `c9095b9`.

**[Portable précédent · À pied 17.7.29 · 7d3b828](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Pieton-17.7.29-7d3b828-Windows-x64.exe)** · v0.2.11 · non signé · 152,1 Mo · Dans le menu, vérifier la révision `7d3b828`.

**[Portable précédent · Vitesses 17.7.28 · 019958c](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Vitesses-17.7.28-019958c-Windows-x64.exe)** · v0.2.11 · non signé · 150,9 Mo · Dans le menu, vérifier la révision `019958c`.

**[Portable précédent · Pompe 17.7.26 · 014f38b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Pompe-17.7.26-014f38b-Windows-x64.exe)** · v0.2.11 · non signé · 158,9 Mo · Dans le menu, vérifier la révision `014f38b`.

**[Portable précédent · Icône 17.7.25 · 21c4df8](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Icone-17.7.25-21c4df8-Windows-x64.exe)** · v0.2.11 · non signé · 158,9 Mo · Dans le menu, vérifier la révision `21c4df8`.

**[Portable précédent · Portes 17.7.24 · 9d35874](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Portes-17.7.24-9d35874-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `9d35874`.

**[Portable précédent · Silhouettes 17.7.23 · 457b168](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Silhouettes-17.7.23-457b168-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `457b168`.

**[Portable précédent · Plage 17.7.22 · d04064b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Plage-17.7.22-d04064b-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `d04064b`.

**[Portable précédent · Silhouette 17.7.21 · d4ea095](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Silhouette-17.7.21-d4ea095-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `d4ea095`.

**[Portable précédent · Accueil 17.7.20 · 3e48633](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Accueil-17.7.20-3e48633-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `3e48633`.

**[Portable précédent · Vestiaire 17.7.19 · 11abc51](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Vestiaire-17.7.19-11abc51-Windows-x64.exe)** · v0.2.11 · non signé · 158,4 Mo · Dans le menu, vérifier la révision `11abc51`.

**[Portable précédent · Gants 17.7.18 · 1ccabfd](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Gants-17.7.18-1ccabfd-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Dans le menu, vérifier la révision `1ccabfd`.

**[Portable précédent · Paliers 17.7.17 · 693de04](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Paliers-17.7.17-693de04-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Dans le menu, vérifier la révision `693de04`.

**[Portable précédent · Conteneurs 17.7.16 · 1999f86](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Conteneurs-17.7.16-1999f86-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Dans le menu, vérifier la révision `1999f86`.

**[Portable précédent · Progression 17.7.15 · bb62b8d](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Parc-17.7.15-bb62b8d-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Dans le menu, vérifier la révision `bb62b8d`.

**[Portable précédent · Atelier de conduite 17.7.14 · 0b91edb](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Atelier-17.7.14-0b91edb-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Dans le menu, vérifier la révision `0b91edb`.

**[Portable précédent · Porte mobile 17.7.13 · b5549a2](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Porte-mobile-17.7.13-b5549a2-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `b5549a2`.

**[Portable précédent · Manutention 17.7.12 · b675ba1](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Manutention-17.7.12-b675ba1-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `b675ba1`.

**[Portable précédent · Porte 17.7.11 · f26f97f](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Porte-17.7.11-f26f97f-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `f26f97f`.

**[Portable précédent · Fluidité 17.7.10 · 1194543](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7.10-1194543-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `1194543`.

**[Portable précédent · Fourches 17.7.9 · 8315772](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fourches-17.7.9-8315772-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `8315772`.

**[Portable précédent · 17.7.8 · 1e0bc9a](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Fluidite-17.7-1e0bc9a-Windows-x64.exe)** · v0.2.11 · non signé · 133,5 Mo · Sur les deux postes, vérifier la révision `1e0bc9a`.

**[Portable initial de la cour · avant correctifs · cf6011b](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Cour-17.7-cf6011b-Windows-x64.exe)** · v0.2.11 · non signé · 158,3 Mo · Sur les deux postes, vérifier la révision `cf6011b`.

**Fonctions intégrées à `main`** · [Plan validé du site de 160 × 120 m](docs/Quai-07-Site-17.7.pdf) · [Guide des contrats et commandes](CONCEPT.md#cour-extérieure--essai-177)

| Étape | Fonction intégrée | Contrôle en jeu |
|---|---|---|
| 17.7.1 | Porte sectionnelle est | Longer E02, se présenter de face, contrôler les feux, le mât levé et le secours à pied avec E. |
| 17.7.2 | Cour et circulations | Parcourir les 60,85 m entre les halls, repérer la glissière d’E03 et rejoindre le parking à pied depuis le garage. |
| 17.7.3 | Trafic des semi-remorques | Observer les deux itinéraires, les barrières, le freinage et le contournement de L1. |
| 17.7.4 | Conteneurs | Extraire la bobine en marche arrière, puis la déposer au hall 02. |
| 17.7.5 | Chargement latéral | Déposer les tuyaux dans la semi débâchée et reculer pour la laisser repartir. |
| 17.7.6 | Navette inter-halls | Charger la remorque, changer de véhicule, atteler et dételer sur la cible du hall 02. |
| 17.7.7 | Pluie et nuit | Avec Y en service libre, comparer le freinage à sec et sous la pluie, le seuil ouvert et les zones abritées. |
| 17.7.8 | Carrière, LAN et F10 | Vérifier le paiement commun, reprendre un contrat en cours, tester les deux sens et exporter la paire jour et nuit. |

- [x] Conserver les quais E03 et E04 indépendants, les extensions au nord, le garage, les anciennes parties et les outils d’essai.
- [x] Ajouter les contrôles de [franchissement](tests/cour.py), de [trafic](tests/trafic.cjs), des [contrats](tests/contrats_cour.py), du [LAN](tests/lan.cjs) avec `--cour` et du [CSV F10](tests/benchmark_cour.py).
- [ ] Sur deux PC Windows, valider le croisement avec l’attelage, la lisibilité de nuit et les manœuvres en charge. Recueillir le CSV F10 et l’avis du créateur.

#### Correctifs 17.7.1 à 17.7.8 · Fluidité de la cour

Le créateur a validé le plan de correction après l’audit de `cf6011b`. La numérotation ci-dessous désigne la passe de performance sur les huit fonctionnalités déjà livrées. Elle reste sur `essai-17.7` pour les essais.

| Correctif | Travail intégré | Contrôle |
|---|---|---|
| 17.7.1 | F10 · Cour · Transitions et saccades, 45 s hors préparation, 15 actions et CSV dédié. | Comparer la première ouverture et la réouverture, puis la prise de TU1 et la reprise. Vérifier la pire image et les dépassements de 33, 50 et 100 ms. |
| 17.7.2 | Brouillard neutre dans le hall, préchargement progressif des textures et des programmes, préparation hors écran de la cour. | Sur un lancement neuf, contrôler la préparation séparément et la première ouverture. Tourner vers le dépôt sous la pluie. |
| 17.7.3 | Carte d’ombre réservée au gyrophare en Ultra, actualisée en charge pour chaque pilote. | À L1, prendre, poser, reprendre et lever au premier étage. En duo, charger un seul chariot puis les deux. |
| 17.7.4 | Filtre d’occlusion normalisé et rejet des voisins trop éloignés en profondeur. | Comparer le bassin, la pelouse, les bords des conteneurs et le mât en GTAO et SSAO, en 720p et 1080p. |
| 17.7.5 | Reflet du béton suspendu quand toutes les dalles sont hors champ. | Regarder vers le dépôt, y compris le garage et les extensions, et vérifier le retour du reflet. |
| 17.7.6 | Décor simplifié dans les rétros et masquage de l’intérieur derrière la façade fermée. | Comparer les rétros porte fermée, entrouverte et au-delà du bâtiment. Contrôler le trafic et les ombres. |
| 17.7.7 | Niveaux de détail des palettes ordinaires immobiles au sol. | Garder les sangles et le film lisibles, récupérer les détails en approche et lors d’une manipulation. |
| 17.7.8 | Une mise à jour des poses et de l’interface après rattrapage, physique à 120 Hz et suivi du record de remplissage. | Vérifier les horloges, la progression, les états reçus et la reprise LAN. |

- [x] Conserver Ultra au premier lancement, les préférences locales, les outils de test et les parcours F10 antérieurs.
- [x] Contrôler la [préparation et le rattrapage](tests/preparation_cour.py), les [transitions F10](tests/transitions.py), les [reflets et l’occlusion](tests/effets_cour.py) et les [rétros et palettes au sol](tests/retros_cour.py).
- [x] Comparer les compteurs WebGL en Ultra 1080p avec `cf6011b` sur un parcours instrumenté sans rasterisation finale. Après préparation, l’ouverture passe de 41 à 0 nouveaux programmes et de 11 à 0 nouvelles textures. Les deux premières images de prise de TU1 passent de 32 à 0 nouveaux programmes. À x = 34 m, les rétros passent de 1 996 à 1 265 appels. Ces compteurs ne mesurent pas la durée d’une image.
- [x] Analyser le relevé Windows de `1e0bc9a` en Ultra 1080p, jour sec, 2 palettes, LED et solo. Sur 2 679 images, première ouverture à 33,3 ms au pire, prise et levée à 16,9 ms au pire. Une seule image dépasse 50 ms, la première de la caméra des fourches à 350,4 ms.

#### Correctif 17.7.9 · Première activation de la caméra des fourches

- [x] Préparer le matériau laqué du châssis malgré la présence des doublures de profondeur. Inclure le halo du gyrophare et les lots des travées occupées avant le panorama.
- [x] Utiliser le format HDR et le MSAA du profil actif pour préparer le seuil et L1. Conserver les cibles légères des rétroviseurs.
- [x] Conserver les 45 s de F10 et comparer deux activations en charge à l’arrêt, séparées par une seconde de coupure. Afficher aussi les pics d’ouverture et de réouverture et exporter les 17 actions.
- [x] Contrôler les créations de ressources WebGL pendant les transitions en Ultra, de jour en solo avec 2 palettes et de nuit en duo simulé avec 144 palettes. Les deux ouvertures, les deux activations de la caméra et le panorama ne créent aucun programme ni texture sur ces parcours instrumentés sans rasterisation finale. Les durées Windows restent à mesurer.
- [x] Relevé Windows `8315772` en Ultra 1080p de jour, 2 palettes, LED et solo. Sur 2 700 images, les deux activations sont à 16,6 ms et le maximum est de 16,9 ms.
- [x] Relevé Windows de nuit sous la pluie, 144 palettes, LED et duo simulé. Les deux activations sont à 16,7 ms. Deux images dépassent 50 ms sur 2 669, dans le hall à 0 s (183,4 ms) et en vue générale à 35,072 s (66,8 ms).

#### Correctif 17.7.10 · Hall, panorama et passage de la porte en charge

- [x] Préparer hors écran les silhouettes instanciées utilisées pour les ombres du hall. Conserver la première image dans les mesures.
- [x] Initialiser les tampons et les configurations de sommets des travées occupées et de leur reflet. Réutiliser les planches d’étiquettes et les pièces identiques entre deux niveaux de détail.
- [x] Au seuil, mutualiser les matrices entre le reflet et la vue principale, avec une mise à jour complète pendant un gag de convoyeur.
- [x] Regrouper les décors fixes des rétroviseurs, conserver les poses et halos distincts et retirer les doublures locales du modèle distant.
- [x] Limiter les lots extérieurs aux secteurs utiles pour chaque vue et chaque carte d’ombre. Écarter les gouttes entièrement invisibles et dessiner le ciel après les surfaces opaques.
- [x] Enrichir le détail F10 par action, avec durées JS, créations WebGL et compteurs de la première image et du pic. Conserver le trajet de 45 s et les anciennes colonnes.
- [x] Comparer les [compteurs WebGL](tests/ressources_cour.py) à `8315772` sur des images repères du trajet Ultra 1080p de nuit en duo simulé, avec 144 palettes et LED. Au hall, les nouveaux programmes passent de 1 à 0. À l’ouverture, les rétros passent de 1 286 à 868 appels. Au panorama, les créations de tampons passent de 220 à 0, les configurations de sommets de 64 à 4. Ce contrôle sans rasterisation finale ne mesure pas les durées sur le PC Windows.
- [ ] Relancer **F10 → Cour · Transitions et saccades · 45 s** en Ultra 1080p, nuit pluvieuse, 144 palettes, LED et duo simulé. Surveiller le hall, le seuil, les deux activations et le panorama. À 60 Hz, viser P95 ≤ 17 ms, P99 ≤ 33,3 ms et aucune image au-dessus de 50 ms.
- [ ] Vérifier les lignes à distance, la conduite réelle et le LAN sur deux PC.

#### Correctif 17.7.11 · Montants de la porte est

- [x] Encastrer le bardage et les bandeaux du hall dans les deux montants pour éliminer le scintillement en vue oblique.
- [x] Prolonger les montants jusqu’aux feux côté hall et côté cour. Ajuster les boîtiers et les plaques sans réduire le passage.
- [x] [Contrôler la géométrie de l’ouverture](tests/garage.py) en 40 points. Chaque rayon doit rencontrer une seule face à 3,20 m de l’axe.
- [x] Contrôle visuel de la porte validé par le créateur sur la 17.7.11.

#### Correctif 17.7.12 · Dépose, collisions et convoyeurs

- [x] 1. Limiter la course des fourches à vide et en charge sur L1, y compris sans contrat. Dégager les anciennes sauvegardes coincées sous le plateau.
- [x] 2. Sur E03 et E04, vérifier le manifeste de chaque camion avant le départ et rouvrir si une palette étrangère se trouve à bord.
- [x] 3. Arrêter le tapis embarqué devant un engin stationné ou une remorque. Repartir de la position atteinte après dégagement.
- [x] 4. Sur L1, permettre une dépose temporaire avec **Espace**, signaler la référence à reprendre et retenir la semi. Réserver la prime à TU1 dans la zone de livraison.
- [x] 5. Conserver les volumes de TU1 et IN1 après arrimage. Laisser ressortir les lames sans permettre une deuxième prise.
- [x] 6. Aligner la cible, la surface de dépose et les collisions sur le plateau articulé de L1.
- [x] 7. Recentrer les palettes larges sur E01 et E02 avant de les engager dans le tunnel.
- [x] [Contrôle des rayonnages](tests/rayonnages.py) · En B06, afficher la consigne de retrait avant l’avertissement de hauteur de la porte est.

Les essais automatisés couvrent [les plateaux et les reprises](tests/plateaux_cour.py), [les accès et les gabarits](tests/hitbox_cour.py), [le trafic](tests/trafic.cjs), [les deux semi-remorques](tests/remorques.py), [les tunnels](tests/convoyeurs.py) et [la synchronisation de la cour](tests/lan.cjs) avec `--cour`.

- [ ] Confirmer la prise en main sur Windows et le scénario en réseau sur deux postes avec la même révision. Garder **Ultra** par défaut.

#### Correctif 17.7.13 · Porte est en mouvement

- [x] Calculer la hauteur libre à partir du bord inférieur du joint, y compris dans le coude du rail, à la montée et à la descente.
- [x] Distinguer les lames, le mât, la charge, le piéton, le transpalette, le chariot porté et la remorque. Maintenir les limites des montants et du linteau.
- [x] Accorder les feux et la consigne au gabarit du convoi prioritaire. Conserver la détection de présence et la commande de secours.
- [x] [Tester la porte mobile](tests/porte_mobile.py) sur vingt positions aller-retour du tablier, huit traversées à ouverture partielle, deux passages en conduite, les charges hautes et la priorité LAN.
- [ ] Confirmer sur Windows le passage dans les deux sens pendant la course, à pied et en chariot. En duo, vérifier le feu du sens opposé avec la même révision sur les deux postes.

#### Atelier de conduite 17.7.14 · Menu Y

- [x] Proposer les [six exercices du parc](CONCEPT.md#atelier-de-conduite--17715) en mode libre solo, à la carte et en relais. Reprendre la palette de 740 kg de D01 jusqu’à A04.
- [x] Contrôler les butées, le serrage, le déport, les dépôts, la remorque, le refus de surcharge et le changement à pied vers le diesel.
- [x] Ajouter les deux allers-retours de la porte est en bonus, les cibles, les consignes, le bilan et la relance de l’étape.
- [x] Tester [la navigation au clavier et à la souris](tests/exercices_ui.py) et [le déroulement du relais](tests/exercices_vehicules.py). Protéger la carrière et le service partagé.
- [ ] Valider sur Windows la lisibilité en cabine et le confort des manœuvres au clavier, notamment la remise dans l’axe de la remorque et la dépose en hauteur.

#### Progression 17.7.15 · Sept véhicules

- [x] Démarrer chaque nouvelle carrière sur le T18, y compris pour le second joueur. Débloquer dans **P** le gerbeur, l’électrique classique, le mât rétractable, le gros diesel, le chariot à pinces puis le tracteur. Préserver les anciennes carrières et l’accès immédiat en mode libre.
- [x] Distinguer les [capacités, vitesses, châssis, hauteurs et rayons](CONCEPT.md#parc-de-véhicules--progression-17715). Adapter les collisions, les roues et les prises de recharge.
- [x] Rendre les 24 places du troisième étage de A accessibles au R20. Déployer le tablier jusqu’à 1,60 m avec **M**. Indiquer l’avant et le fond dans l’inventaire.
- [x] Proposer une commande facultative de fonte de 1 850 kg avec le D50. Écarter les missions exigeant une levée indisponible.
- [x] Refaire [le relais et les sept exercices Y](CONCEPT.md#atelier-de-conduite--17715). Transmettre L001 du sol au fond du troisième étage. Vérifier la surcharge, les pinces et l’attelage. Conserver le bonus de la porte est.
- [x] Tester les commandes de départ, les achats en séquence, la migration et le partage sur deux instances Electron avec le protocole LAN 26.
- [x] Vérifier le [stock pendant la levée courte du T18](tests/stock.py), la [double profondeur](tests/stockage_parc.py) et le [bloc de fonte](tests/fonte.py). Contrôler le contenu du portable et le relais après extraction.
- [ ] Faire valider le rythme des acquisitions, la lecture de la profondeur en cabine et les manœuvres en charge sur Windows, puis à deux sur le réseau local.

#### Conteneurs 17.7.16 · Approvisionnement et retour à vide

[Plan interactif à l’échelle des trois manœuvres](docs/Quai-07-17.7.16-Manoeuvres.html) · Téléchargez le fichier HTML et ouvrez-le dans un navigateur. Sélectionnez une place et lancez la lecture pour suivre le camion depuis le portail. Le bouton **Dépose** montre les appuis déployés.

- [x] Vérifier la [trajectoire du Side Loader](tests/side_route.cjs) sur le site validé sans déplacer les quais, les halls ni les lampadaires. Les 12 scénarios couvrent les trois emplacements, les portails, la circulation, la marche arrière et la pluie. Au pas de 2 cm, rétroviseurs inclus, les marges en mouvement atteignent au minimum 45 cm en C01 et 52 cm en C02 et C03. Les appuis déployés conservent au moins 14 cm.
- [x] Ajouter les lots C01, C02 et C03, les remises et les prérequis T18, P24 et D50 dans la boutique et, en mode libre, dans **Y → Conteneurs**. [Guide des importations](CONCEPT.md#importations-par-conteneur--17716).
- [x] Partager la file de livraison et d’enlèvement avec le contrat BC1. Animer la semi articulée, les appuis, les bras de levage, les verrous et les deux battants avec leurs collisions. Arrêter la manœuvre en cas d’obstacle.
- [x] [Réceptionner les lots](tests/import_stock.py) à la dépose, conserver les arrivages D01 et D02, affecter les articles aux commandes et limiter les frais à 45 € par conteneur.
- [x] [Extraire les six charges de C01](tests/importations.py), [les cinq charges de C02 et les trois blocs de C03](tests/import_engins.py). Tester la reprise du vide et la sauvegarde en cours de levage. Contrôler les anciennes cours à trois conteneurs ouverts.
- [x] Tester les commandes de l’invité et la reprise de carrière sur deux instances Electron avec `node tests/lan.cjs --cour`, protocole 27.
- [ ] Valider sur Windows la lisibilité des manœuvres, l’ouverture des battants et le rythme des rotations en carrière, puis décharger à deux sur le réseau local.

#### Carrière 17.7.17 · Sept paliers de progression

**Courbe validée, intégration en essai.** Le [programme des sept engins](CONCEPT.md#carrière-en-sept-paliers--17717) couvre 28 étapes. Un achat différé, un geste à reprendre ou une mission reportée peut décaler les dates. Les cinq chapitres économiques continuent en parallèle.

**Contrôles du portable 693de04**

- [x] Proposer les sept paliers dès la création, conserver les sauvegardes et laisser le calendrier historique accessible.
- [x] Relier les objectifs au T18, au G16, à l’E25, au R20, au D50, au P24 puis au TR7. Exiger l’engin suivant avant de changer de palier.
- [x] Prévoir 9 minutes de travail sur 12, déduire les reports et les contrats, préserver une journée sans tournée récurrente et reporter les opérations incompatibles.
- [x] Alterner livraisons directes, stockage en hauteur, groupages, semi manuelles et motorisées, C01 à C03, L1 et navette. Rémunérer le stockage et les importations livrées à temps.
- [x] Afficher dans [la tablette](tests/paliers_ui.py) les estimations et les objectifs. Relier les [missions et raccourcis](tests/paliers_activites.py) à la journée.
- [x] Vérifier les [28 journées aux dix rythmes](tests/paliers.py), les achats du parc, les reports et la progression économique accélérée jusqu’au rachat.
- [x] Contrôler le rythme partagé, le refus d’un calendrier invalide et la reprise après redémarrage avec deux instances Electron, protocole LAN 28.
- [x] Comparer les sources du portable aux répertoires `public` et `desktop`. Récupérer le binaire depuis GitHub par Git LFS et vérifier son identité octet par octet. [Empreinte et méthode de contrôle](CONCEPT.md#télécharger-lexécutable).
- [x] Vérifier le calendrier historique, l’achat du gerbeur avant une mission en hauteur et la reprise d’une ancienne carrière sur le plancher d’une remorque.

La simulation couvre **280 combinaisons** de programme et de rythme. À 45 s, elle atteint l’étape 28 au jour 28 sans contrats. Avec les contrats signés dès que possible, elle atteint l’étape 26 au jour 28 et le rachat au jour 98. Ces résultats proviennent du [scénario accéléré](tests/paliers.py), avec des gestes simulés et des livraisons accélérées. Les durées de conduite restent à mesurer.

**Essais restant à faire sur Windows**

- [ ] Démarrer à 45 s et comparer avec une autre partie à 60 s. Pour chaque trajet, relever le temps réel et la marge à 18 h. La cible est de garder 3 minutes sur les 12 du service.
- [ ] Au G16, ranger et reprendre une palette au premier étage. À l’E25, décharger E04 puis charger E03 lors de la mission suivante. Vérifier le passage de palier après l’achat et le geste requis.
- [ ] Au R20, contrôler la double profondeur puis C01. Au D50, vérifier la fonte de C03 et le chargement latéral à L1. Au P24, décharger C02.
- [ ] Au TR7, réaliser la navette et vérifier les deux tournées. Contrôler que les reports et les contrats réduisent le nouveau travail du lendemain.
- [ ] Sur deux PC, régler l’hôte à 60 s. Après une seule livraison de J1, vérifier au redémarrage les quatre reports et les deux nouveaux colis du jour 2 sur chaque poste.

#### Gants de travail 17.7.18

- [x] Remodeler les doigts, le pouce et le poignet. Habiller les deux caristes de [gants PBR](public/gants.js) en vue subjective et extérieure.
- [x] Adapter la prise à la scanette, au rouleau, à la sangle, au timon et à la fiche de recharge. Garder les mains libres visibles en vue subjective.
- [x] Vérifier les [prises](tests/cariste.cjs), le [contact de la bande avec les doigts](tests/atelier.py) et le [changement de caméra](tests/pieton.py).
- [x] Vérifier les sources extraites du [portable `1ccabfd`](CONCEPT.md#télécharger-lexécutable), les gestes et le jeu à pied avec deux sessions Electron sur une seule machine.
- [ ] Dans **F2 → Travail à pied**, vérifier sur Windows la lisibilité de L001 et le rendu des gants au repos puis en mouvement. Observer le second cariste pendant le sanglage et le branchement sur deux PC.

#### Vestiaire 17.7.19

- [x] Rendre le pavillon d’accueil accessible à pied depuis le garage sud. Aménager le casier, les cintres, le mobilier, l’éclairage, la signalétique et les collisions.
- [x] Ouvrir le [studio d’essayage](public/vestiaire.js) avec **E** ou un **clic droit** devant les trois vestes. Laisser tourner le service en LAN et le suspendre en solo.
- [x] Proposer 18 ensembles et 108 pièces combinables. Ajouter le visage, les teintes et finitions indépendantes, les couleurs sur mesure, le tirage aléatoire et 18 favoris locaux.
- [x] Conserver les gestes et les prises des deux caméras. Vérifier les 324 associations pantalon et chaussures et les contacts au sol pendant les chutes.
- [x] Vérifier les tenues indépendantes, la reconnexion et la reprise de carrière sur deux instances Electron. Passer au protocole LAN 29 en raison des nouveaux passages et collisions du pavillon.
- [x] Vérifier le [portable `11abc51`](CONCEPT.md#télécharger-lexécutable), la correspondance avec les sources, les 18 ensembles et la synchronisation des deux caristes sur le contenu extrait.
- [ ] Sur deux PC Windows, [rejoindre le casier](README.md#vestiaire--essai-17719), assortir une tenue, l’ajouter aux favoris, la porter puis scanner un colis. Comparer les gants et la scanette de chacun en vue subjective et extérieure. Contrôler le retour après fermeture du jeu.

#### Accueil et caristes 17.7.20

- [x] Proposer les modèles **Masculin** et **Féminin** dans le [vestiaire](public/vestiaire.js). Ajuster les visages, les coiffures et les vêtements en gardant les 18 ensembles et les favoris antérieurs.
- [x] Assouplir les épaules et les hanches. Vérifier la continuité des coudes et des genoux en mouvement et le contact au sol sur les deux silhouettes.
- [x] Commencer à pied à l’accueil en carrière et en service libre. Adapter le briefing aux petits écrans. Guider le joueur jusqu’au garage sud et laisser les reprises et les exercices à leur emplacement.
- [x] Garer les T18 en 03 et 03B, les E25 en 01 et 02. Vérifier le dégagement de la 03B et du tracteur 08, la montée en cabine et la synchronisation à deux sous le protocole LAN 30.
- [x] Vérifier le [portable `3e48633`](CONCEPT.md#télécharger-lexécutable), la correspondance avec les sources, les raccords des 36 combinaisons et la synchronisation des deux caristes sur le contenu extrait.
- [ ] Sur deux PC Windows, [choisir deux modèles](README.md#accueil-et-caristes--essai-17720), rejoindre les deux T18, contrôler les tenues en mouvement puis reprendre la carrière après fermeture du jeu.

#### Silhouette 17.7.21

- [x] Redessiner le buste et les hanches de la cariste sous les vêtements de travail. Adapter les épaules, les manches, les bandes réfléchissantes et les poches.
- [x] Affiner le visage de face et de profil. Contrôler les 18 couvre-chefs et les quatre finitions de chaque modèle.
- [x] Comparer les dimensions des silhouettes dans la même tenue et vérifier les prises, les coudes, les genoux et les appuis au sol. Conserver la géométrie des 18 ensembles masculins.
- [x] Vérifier le [portable `d4ea095`](CONCEPT.md#télécharger-lexécutable), la correspondance avec les sources, les raccords des 36 combinaisons et le parcours à deux sur le contenu extrait.
- [ ] Sur Windows, [comparer les modèles au vestiaire](README.md#silhouette--essai-17721), reprendre un favori féminin, puis contrôler la marche, la conduite et la vue du partenaire.

#### Plage 17.7.22

- [x] Reporter les proportions validées sur la cariste et ajuster les vêtements, les bras et les porte-outils.
- [x] Proposer 19 ensembles et 114 choix de pièces. Décliner [Plage](README.md#plage--essai-17722) avec slip de bain ou bikini, casquette ou chapeau de paille, tongs et scanette-seau.
- [x] Ajouter les mains nues pour toutes les tenues, l’aperçu main ouverte et le vernis facultatif de la cariste. Garder la couleur indépendante des vêtements.
- [x] Vérifier les 38 combinaisons, les six teints, les prises d’outils, le retour aux gants, les favoris et la persistance dans le vestiaire. Adapter la synchronisation au protocole LAN 31.
- [x] Vérifier le [portable `d04064b`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, ses sources et la synchronisation des tenues dans deux sessions Electron sous Linux.
- [ ] Sur deux PC Windows, comparer les deux modèles en marche et en cabine. Scanner avec le seau, le ranger puis vérifier le vernis chez le partenaire.

#### Silhouettes 17.7.23

- [x] Redessiner le bassin et le haut des cuisses sur les deux modèles. Raccorder le maillot sous le bassin et adoucir le devant du pantalon.
- [x] Revoir les volumes du buste, des épaules, des hanches et des jambes à partir des trois vues. Conserver les tenues, les prises et les favoris.
- [x] Comparer les silhouettes à échelle égale dans le moteur 3D. Contrôler les articulations des 38 combinaisons de base et mesurer les raccords du maillot dans six poses.
- [x] Vérifier la continuité des raccords sur 200 positions, y compris les petites variations des coudes en fin de chute. Contrôler le vestiaire, l’accueil, les chutes, les interventions, les outils et la marche.
- [x] Vérifier le [portable `457b168`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, ses sources et la synchronisation des tenues dans deux sessions Electron sous Linux.
- [ ] Sur Windows, [essayer les deux silhouettes](README.md#silhouettes--essai-17723) avec Plage et Quai 07. Vérifier la course, la montée en cabine et le rendu chez le partenaire.

#### Portes 17.7.24

- [x] Reproduire les hachures en vue subjective au seuil du personnel et près de la place 05. Encastrer les chants du bardage et des plinthes dans les quatre montants.
- [x] Raccorder le garde-corps aux protections jaunes et loger le vantail et ses poignées dans la cloison. Conserver les passages de 1,41 m et de 6,40 m.
- [x] [Contrôler les encadrements](tests/garage.py). Sur la 17.7.23, 132 des 182 nouveaux points signalaient une superposition ou un écart de largeur. Sur la 17.7.24, les 182 points et les 40 de la porte est sont conformes.
- [x] Vérifier le [portable `9d35874`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, ses sources et le passage de l’accueil au garage.
- [ ] Sur Windows, [refaire le trajet à pied](README.md#portes--essai-17724) en regardant chaque montant de biais, depuis le garage puis dans l’autre sens.

#### Icône 17.7.25

- [x] Dessiner l’E25 électrique jaune de trois quarts, avec ses deux fourches, son gyrophare et son numéro 07.
- [x] Décliner l’icône en dix tailles et vérifier sa lisibilité sur fonds clair et sombre.
- [x] Utiliser [la même icône](CONCEPT.md#icône-windows-du-chariot-électrique) pour le lanceur, le jeu et la fenêtre Windows. Rattacher l’épingle au fichier portable.
- [x] Vérifier le [portable `21c4df8`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, ses sources et le lancement de l’application extraite.
- [x] Comparer les dix tailles dans les ressources des deux exécutables. Vérifier le retour à pied devant le casier et la position de l’E25 après redémarrage en service libre.
- [ ] Sur Windows, comparer le fichier et la barre des tâches, réduire la fenêtre et relancer le jeu depuis une nouvelle épingle.

#### Pompe 17.7.26

- [x] Reproduire sur le T18 le boîtier suspendu et les ombres derrière les pneus. Comparer les sept engins de trois quarts et de profil.
- [x] Utiliser le pare-chocs de chaque engin de levage pour le manomètre, les actions à pied et la flèche de l’exercice. Supprimer le boîtier et l’action sur le TR7 sans levage.
- [x] Vérifier [la fixation et les ombres](tests/pompe.py) sur les sept modèles, y compris les petites roues du R20. Contrôler les deux rôles LAN avec un T18 et un D50.
- [x] Vérifier [le dépannage](tests/interventions.py) au clic droit et [la prime de l’atelier](tests/atelier.py) en carrière.
- [x] Rejouer les douze [scénarios de non-régression](CONCEPT.md#vérifier-une-modification). Sur un parcours simulé de 32 orientations par engin avec un partenaire, vérifier les 1 792 empreintes et le braquage des roues.
- [x] Vérifier le [portable `014f38b`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, ses sources et les tests du parc en solo et en LAN sur les fichiers extraits.
- [ ] Confirmer sur Windows le résultat du [tour du véhicule](README.md#pompe--essai-17726), puis l’entretien à deux avec des engins de longueurs différentes.

#### Énergie 17.7.27

- [x] Porter le niveau de réserve sur [les sept écrans de conduite](tests/energie.py) et retirer la jauge du bandeau supérieur. Conserver la vitesse, le rapport, les commandes du mât et l’attelage du TR7.
- [x] Placer la pompe B7 à droite de la borne, avec marquage au sol, obstacles, flexible, pistolet et trappes du D50 et du TR7.
- [x] Vérifier [les deux pleins à pied](tests/gazole.py), les interruptions, la reprise de carrière et la séparation des frais de carburant et de révision.
- [x] Distinguer le propriétaire du pistolet de celui de la fiche en LAN et transmettre les gestes au second poste. Passer au protocole 32.
- [ ] Confirmer sous Windows la lisibilité des sept écrans et le [ravitaillement](README.md#énergie--essai-17727) à pied, seul et en duo.

#### Vitesses 17.7.28

- [x] Conserver les sept vitesses actuelles en première et ajouter [une deuxième propre à chaque engin](README.md#vitesses--essai-17728). Afficher les deux valeurs dans le garage.
- [x] Au volant, choisir la deuxième à la molette vers le haut et la première vers le bas. Conserver le recul automatique avec S, le mode précision et le choix d’outil à pied.
- [x] Animer le sélecteur noir et la grille verticale 2, 1, R. Lier le levier de gauche au mouvement des fourches. Prévoir un poussoir rouge fixe sur le T18 et le TR7.
- [x] Regrouper les raccourcis de conduite dans le menu Pause. Vérifier les dix formats, y compris 1 024 × 600, avec les commandes du mât.
- [x] Enregistrer le rapport avant de chaque pilote et reprendre les anciens profils en première. Distinguer les deux commandes en LAN 33.
- [x] Mesurer [les sept vitesses en 1re et en 2e](tests/vitesses.py), le recul et la précision. Sur le T18 avec la palette de 740 kg de l’exercice Y, vérifier le passage de 6,19 à 9,28 km/h et le retour à vitesse lente sur batterie vide.
- [x] Vérifier le [portable `019958c`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, les fichiers extraits, les tests des vitesses et des écrans, puis le parc en LAN.
- [ ] Valider sous Windows le confort du passage en deuxième sur un trajet du T18 chargé et la lisibilité des leviers sur les sept engins.

#### À pied 17.7.29

- [x] Caler les sons de marche et de course sur les appuis des deux joueurs. Déclencher le souffle après dix secondes de course effective et le laisser retomber en ralentissant.
- [x] Synchroniser le cliquet avec les quatre tractions et l’étirement du plastique avec les deux tours. Vérifier [les interruptions, le mixage et les 48 kHz](tests/sons_pieton.py).
- [x] Afficher [le mode, la progression et le colis validé](tests/scanette.py) sur la scanette. Conserver la lecture finale de l’inventaire et éviter une ancienne confirmation lors du remplacement d’un colis.
- [x] Vérifier dans deux sessions Electron la lecture personnelle de l’invité, les bips, les crans et la fin du filmage sur les deux postes.
- [x] Vérifier le [portable `7d3b828`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, les icônes et les fichiers extraits. Tester les sons et la scanette depuis cette extraction.
- [ ] Confirmer l’écoute et la lisibilité sous Windows avec les [exercices à pied](README.md#à-pied--essai-17729).

#### Transpalette manuel 17.7.30

- [x] Sonoriser le contact des roues au déploiement et conserver le gag à la sortie et au rangement.
- [x] Faire varier le roulement avec la vitesse, le braquage et la charge. [Contrôler le recul, le blocage des bras et les interruptions](tests/sons_transpalette.py).
- [x] Caler les trois coups de pompe sur le timon et le souffle de la soupape sur la descente. Garder un seul contact avec le sol lors de la dépose d’une palette.
- [x] Comparer les sons, leur provenance et les roulements des deux transpalettes dans [deux sessions Electron en LAN](tests/lan.cjs).
- [x] Vérifier le [portable `c9095b9`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, les icônes et les fichiers extraits. Tester les sons du transpalette manuel et du cariste à pied depuis cette extraction.
- [ ] Confirmer l’écoute sous Windows avec [l’exercice 03](README.md#transpalette-manuel--essai-17730).

#### Voix du cariste 17.7.31

- [x] Associer au modèle enregistré trois sons à 48 kHz pour le gémissement, le prout et le souffle. Conserver les gestes et le seuil de dix secondes de course.
- [x] Tester [le choix au vestiaire, l’annulation et les anciennes tenues](tests/sons_voix.py). Changer la boucle de souffle si le modèle change pendant la récupération.
- [x] Conserver la tenue de l’invité au lancement d’un exercice F2. Vérifier [les deux voix en LAN](tests/lan.cjs) à la sortie et au rangement du transpalette.
- [x] Vérifier le [portable `53e4f26`](CONCEPT.md#télécharger-lexécutable), son empreinte SHA-256 dans Git LFS, les icônes et les fichiers extraits. Tester les voix masculine et féminine pour le gag et le souffle, les sons du transpalette et les bruitages à pied depuis cette extraction.
- [ ] Comparer [les deux versions du gag et de l’essoufflement](README.md#voix-du-cariste--essai-17731) sous Windows.

#### Publication Windows et test LAN

- [x] Intégrer la 17.7 sur `main` par avance rapide le 31 décembre 2026 (`12cc596`). Conserver l’archive d’essai `53e4f26`.
- [x] Préparer les deux E25 du [test LAN classique](tests/lan.cjs), faire remonter les pilotes revenus à l’accueil et contrôler séparément [le choc entre deux T18](tests/chariots.py). Conserver le départ en T18 et les déblocages dans `--parc`.
- [x] Vérifier le [transport en tandem](tests/marchandises.py), les [21 600 paquets du trajet simulé](tests/synchro.py) et le [nombre de vérins actifs du Side Loader](tests/effets_cour.py) après les passes de rendu et d’ombres.
- [x] Aligner les contrôles de carrière sur les [16 produits](tests/produits.py), les [commandes avec retrait en hauteur](tests/commandes.py), le [calendrier classique](tests/reprise.py) et la [migration de l’ancienne annexe](tests/progression.py).
- [ ] Confirmer les tests de jeu, les essais Electron solo et LAN et le démarrage du portable sous Windows dans [Quai 07 Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/workflows/windows.yml?query=branch%3Amain).
- [ ] Appliquer les [contrôles de publication](CONCEPT.md#télécharger-lexécutable) au dernier commit de `main`. Vérifier le tag, le téléchargement, la taille, l’empreinte SHA-256 et la révision affichée.

#### Corps en vue subjective 17.7.32

- [x] Montrer la tenue choisie à pied et au volant, avec une seule paire de mains et un seul outil à l’écran. Garder le personnage complet pour le partenaire et les vues extérieures.
- [x] Abaisser le plancher des sept engins, dégager les genoux et placer les mains sur le volant ou le timon. Conserver les volumes de collision.
- [x] Contrôler les [38 combinaisons](tests/cariste.cjs), les [lignes de vue des deux modèles](tests/corps.py), les [changements de caméra](tests/pieton.py) et les [tenues des deux joueurs](tests/lan.cjs).
- [x] Compiler et contrôler le [portable `0a175d4`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Personnages-17.7.32-0a175d4-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [le cadrage en jeu sous Windows](README.md#corps-en-vue-subjective--essai-17732) avec une tenue personnalisée.

#### Descente des véhicules 17.7.33

- [x] Montrer le geste pendant 1,05 seconde dès la sortie avec **X**, puis passer en vue subjective ou en suivi selon la vue de conduite.
- [x] Adapter les appuis au côté libre, aux marchepieds et aux deux types de poste. Conserver la montée et la tenue du vestiaire.
- [x] Vérifier les [42 configurations et le recul en allée](tests/descente.py) ainsi que la [descente de chaque joueur sur les deux postes LAN](tests/lan.cjs).
- [x] Compiler et contrôler le [portable `9a02560`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Descente-17.7.33-9a02560-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [la descente en jeu sous Windows](README.md#descente-des-véhicules--essai-17733), en cabine puis en vue extérieure.

#### Guidons du T18 et du G16 17.7.34

- [x] Orienter les deux guidons et les mains du conducteur selon la commande de direction en solo et en LAN.
- [x] Contrôler le centrage, les demi-braquages et les butées dans les deux vues, ainsi que les roues arrière et les cinq volants.
- [x] Vérifier sur deux instances LAN les braquages opposés Q/D puis D/Q, le retour au centre et les quatre mains sur les poignées, avec l’hôte sur le T18 et l’invité sur le G16.
- [x] Compiler et contrôler le [portable `951922f`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Guidons-17.7.34-951922f-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [les guidons sous Windows](README.md#guidons-du-t18-et-du-g16--essai-17734) sur le transpalette électrique et le gerbeur.

#### Mains au volant et aux leviers 17.7.35

- [x] Suivre la boule et la jante des cinq volants et conserver les prises sur les deux guidons.
- [x] Animer le passage de la main droite au sélecteur, à la commande des fourches ou au poussoir et son retour à la direction.
- [x] Contrôler les deux modèles de cariste sur les sept véhicules, puis essayer les braquages et les commandes simultanées sur deux instances LAN.
- [x] Compiler et contrôler le [portable `6fd0cc7`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Mains-17.7.35-6fd0cc7-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [les gestes sous Windows](README.md#mains-au-volant-et-aux-leviers--essai-17735) en cabine et en vue extérieure.

#### Mains nues 17.7.36

- [x] Relier les pouces aux paumes des deux caristes, adapter leur ouverture selon la prise et arrondir les ongles.
- [x] Vérifier la jonction et la symétrie des mains dans neuf positions, y compris au volant, au guidon et aux leviers.
- [x] Conserver les teints, le vernis, les gants et le budget de moins de 2 000 triangles par main.
- [x] Compiler et contrôler le [portable `401faa5`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Pouces-17.7.36-401faa5-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [les mains nues sous Windows](README.md#mains-nues--essai-17736), à pied puis en cabine.

#### Gants de travail 17.7.37

- [x] Reprendre les pouces, les paumes et les doigts des mains nues sur les 18 paires de gants, avec deux coupes adaptées aux caristes.
- [x] Préserver les manchettes, la maille, les renforts et les couleurs personnalisées.
- [x] Contrôler les neuf prises des deux mains, les deux morphologies et le retour aux mains nues. Comparer les vues à pied et en cabine.
- [x] Compiler et contrôler le [portable `947caa2`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Gants-17.7.37-947caa2-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [les gants sous Windows](README.md#gants-de-travail--essai-17737) au vestiaire, au volant et aux leviers.

#### Maillot masculin 17.7.38

- [x] Arrondir légèrement le devant du slip de bain masculin. Garder la ceinture, les liserés, les cuisses et le reste du vestiaire inchangés.
- [x] Comparer les trois angles à échelle égale et contrôler les coutures sur 202 poses, y compris en course et en cabine.
- [x] Compiler et contrôler le [portable `c9acbc5`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Plage-17.7.38-c9acbc5-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [le maillot sous Windows](README.md#maillot-masculin--essai-17738) dans le vestiaire et en mouvement.

#### Cariste masculin 17.7.39

- [x] Reprendre le visage, les épaules, les bras, le torse, le dos et les cuisses à partir des trois vues de référence.
- [x] Texturer la peau, la barbe et la pilosité et ajuster la lumière de l’aperçu masculin au vestiaire.
- [x] Garder le maillot Plage personnalisable et ses coutures. Comparer les 38 tenues et les 918 poses à la 17.7.38.
- [x] Compiler et contrôler le [portable `5d23a6e`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.39-5d23a6e-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [le cariste sous Windows](README.md#cariste-masculin--essai-17739) au vestiaire, à pied et en cabine.

#### Cariste féminine 17.7.40

- [x] Reprendre le visage et les volumes féminins dans les trois vues, ajuster le bikini du jeu et distinguer peau, cheveux et tissu en PBR.
- [x] Ajouter les cheveux longs ondulés sous onze coiffes et garder le choix sous les autres. Proposer le blond initial et une couleur libre.
- [x] Tester les raccords du corps, les mouvements des mèches, la lecture des anciens favoris et le partage des tenues en LAN 34.
- [x] Compiler et contrôler le [portable `c466f33`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Cariste-17.7.40-c466f33-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [la cariste sous Windows](README.md#cariste-féminine--essai-17740) en tenue Plage, en tenue de travail et en cabine.

#### Tenues PBR 17.7.41

- [x] Différencier les tissus par pièce et conserver les couleurs, favoris et codes LAN 34 des deux modèles.
- [x] Ajuster les coutures et fermetures à la coupe. Détailler les coiffes, semelles, gants, outils et 19 scanettes dans leurs maillages existants.
- [x] Contrôler les coordonnées de texture, les réponses des matériaux, les articulations et les prises sur les 38 combinaisons.
- [x] Compiler et contrôler le [portable `16c2a36`](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe) et lancer les tests sur les fichiers extraits.
- [ ] Valider [les tenues sous Windows](README.md#tenues-pbr--essai-17741) dans le vestiaire, en extérieur et à bord.

## Étape 16 · Carrière partagée et synchronisation LAN

**Intégrée à `main` en v0.2.10.** La synchronisation de `86cb357` et le correctif de portage de `1a223b3` utilisent le protocole LAN 10. Les deux pilotes doivent passer à la même version. Les sauvegardes restent compatibles. Le contrôle sur deux PC distincts reste à réaliser.

- [x] Transmettre les commandes dès leur changement, y compris au relâchement et à la perte de focus. Libérer les commandes après 500 ms sans nouvelles du partenaire.
- [x] Conserver la physique commune à 120 Hz. Viser 30 envois par seconde pendant les manœuvres, continuer la simulation si une image tarde et lisser les véhicules et leurs charges chez l’invité.
- [x] Envoyer uniquement le stock modifié après la synchronisation initiale. Limiter les états en attente et reconstruire le dépôt si une mise à jour manque.
- [x] Contrôler deux achats concurrents de 140 € avec 200 € en caisse, le rejet des répétitions et le solde commun à 60 €. Vérifier les équipements individuels et la reprise avec un autre invité.
- [x] Vérifier la déconnexion des deux côtés pendant la manutention au-dessus d’E02, la conservation de la référence et la reprise sans départ involontaire.
- [x] Corriger le portage d’un chariot chargé. Vérifier la prise latérale des deux côtés, le maintien à l’arrêt, le trajet, le mouvement du mât et le retour sur les roues avec le colis. Conserver la chute séparée si les lames sont trop peu engagées.
- [ ] Confirmer sur deux PC Windows la fluidité en cabine et pendant une journée de carrière. Rouler ensemble, soulever le partenaire avec sa palette, inverser les rôles, se pousser, ouvrir la tablette pendant que l’autre pilote circule et observer les sauvegardes. Contrôler la caisse et une expédition au retour de l’invité.

**Correctif du portage chargé.** Sur `86cb357`, dans le même essai de prise latérale à l’arrêt avec le colis à 1,79 m du centre du chariot, le basculement se déclenchait après 1,48 s avec 940 kg et 0,86 s avec 1 300 kg. Le [scénario des chariots](tests/chariots.py) vérifie désormais six secondes de maintien avant de rouler avec le partenaire et son colis. Le [scénario LAN](tests/lan.cjs) contrôle la même référence de 940 kg sur les deux postes jusqu’à la dépose.

Le [test de synchronisation](tests/synchro.py) compare 180 envois par taille de stock pendant le déplacement des deux chariots. Les palettes sont immobiles. Les tailles incluent le message JSON et le saut de ligne, hors premier état complet et en-têtes TCP/IP. La baisse mesure le trafic réseau, indépendamment des performances du GPU.

| Palettes | v0.2.9, octets par envoi | Étape 16, octets par envoi | Réduction approximative |
|---:|---:|---:|---:|
| 2 | 2 634 | 1 140 | 57 % |
| 72 | 20 024 | 1 140 | 94 % |
| 144 | 38 804 | 1 140 | 97 % |

Le [test à deux instances](tests/lan.cjs) utilise une connexion TCP locale. Avec `npm run test:lan -- --cadence`, chaque série comprend cinq accélérations simultanées. Les mesures suivantes proviennent de deux séries par version sous Linux, en inversant l’ordre des versions. La 3D est désactivée pour isoler la synchronisation. Les valeurs sont mesurées chez l’invité au moment de fournir les positions au rendu.

| Mesure | v0.2.9 | Étape 16 |
|---|---:|---:|
| Délai médian avant le premier mouvement | 78,6 et 91,4 ms | 53,9 et 28,3 ms |
| Intervalle médian entre positions différentes | 34,8 et 40,6 ms | 16,8 et 16,7 ms |
| 95ᵉ percentile des intervalles | 68,8 et 80,9 ms | 30,1 et 31,2 ms |
| Intervalle maximal | 152,4 et 145,2 ms | 82,9 et 165,1 ms |

Les intervalles habituels diminuent dans les deux séries. Le pic à 165,1 ms justifie de contrôler les saccades en conditions réelles. Un autre scénario rejoue 21 600 messages sur douze minutes simulées avec 144 emplacements et un retard variable. Le [guide LAN](CONCEPT.md#multijoueur-lan) décrit les conditions de reprise et les commandes.

**Publication Windows.** La [v0.2.10 · 4247569](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/tag/windows-4247569) a passé les [45 scénarios, les tests Electron solo et LAN et le démarrage du portable](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52354105412). Le [fichier archivé sur `main`](windows/Quai-07-v0.2.10-Windows-x64.exe) a la même empreinte SHA-256 que le [téléchargement officiel](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-4247569/Quai-07-v0.2.10-Windows-x64.exe).

## v0.2.9 · Poussée et portage des chariots en LAN

Martin a validé l’essai `74231a9`. La v0.2.9 intègre cette physique en service libre et en carrière LAN. Les deux joueurs doivent utiliser la même version. Le [guide de manœuvre](CONCEPT.md#pousser-et-soulever-un-autre-chariot) détaille les commandes et la dépose.

- [x] Transmettre une impulsion selon la vitesse de rapprochement, la masse et le point de contact. Permettre aussi une poussée continue et le dégagement contre un mur.
- [x] Distinguer les roues, la caisse, les montants, le tablier et les deux lames. Autoriser les croisements à des hauteurs différentes et les passages libres sous le châssis.
- [x] Permettre à chaque pilote de porter l’autre et de le reposer. Laisser le pilote soulevé accélérer, braquer et manœuvrer ses fourches.
- [x] Calculer le basculement selon les surfaces d’appui, la charge et la conduite. Simuler la chute dans le monde physique des palettes puis redresser le véhicule à un emplacement dégagé.
- [x] Synchroniser la hauteur et l’orientation des chariots par le protocole 9. Sécuriser la sauvegarde, la reprise et la déconnexion en cours de manœuvre.
- [x] Valider l’essai des chariots et intégrer les changements dans `main` en conservant la branche d’essai.

Le [scénario des chariots](tests/chariots.py) mesure le déplacement à 56 pas de simulation, soit environ 0,47 s après le début du choc. À vide, face à un partenaire à l’arrêt, le déplacement obtenu est de 3,9 cm à 0,75 m/s, de 34,6 cm à 2 m/s et de 1,16 m à 5 m/s. Le [test LAN](tests/lan.cjs) utilise deux instances Electron reliées en TCP sur un même poste.

**Publication Windows.** La [v0.2.9 · 0b6bd25](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/tag/windows-0b6bd25) a passé les [44 scénarios du jeu, les tests Electron solo et LAN et le démarrage du portable](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52332850058). Le [fichier archivé sur `main`](windows/Quai-07-v0.2.9-Windows-x64.exe) a la même empreinte SHA-256 que le [téléchargement officiel](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/download/windows-0b6bd25/Quai-07-v0.2.9-Windows-x64.exe).

## v0.2.8 · Sons du chariot, des palettes et des camions

Les [bruitages](CONCEPT.md#bruitages) de `cb7543e` et les moteurs diesel de `b2da172` sont intégrés dans `main`. Les 20 échantillons sont embarqués dans le portable Windows. Les tarifs, la progression, les sauvegardes et le protocole LAN restent inchangés.

- [x] Adoucir le moteur électrique. À 5 m/s, la fréquence dominante passe de 894 à 235 Hz et la traction baisse d’environ 11 dB, à réglage identique.
- [x] Séparer le roulement de la traction et adapter la pompe à la montée en charge et à la descente.
- [x] Distinguer le bois des pieds et des planches, le carton des colis et l’acier des rayonnages. Prévoir deux prises par intensité pour les chocs légers, moyens et forts sur le bois et le métal.
- [x] Reproduire le matériau et la force du contact à distance, même si l’hôte coupe ses particules. Garder la musique et le réglage de volume indépendants.
- [x] Sonoriser les poids lourds (E01 et E02 à la sortie de la 0.2.8, E03 et E04 depuis l’essai 17.4) avec un diesel qui ralentit à la mise à quai et reprend des tours au départ. Faire varier le son selon la distance et la vitesse relative des véhicules. Conserver la motorisation électrique du chariot.
- [x] Vérifier les [bruitages en jeu](tests/bruitages.py), y compris le ralenti de deux camions simultanés, l’attente des fourches, la coupure de courant et la reprise au départ. Sur le trajet d’essai de 14 m, le niveau du ralenti baisse d’environ 8 dB et revient à son niveau initial au retour.

**Publication Windows.** La [v0.2.8 · 986295d](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/tag/windows-986295d) a passé les [43 scénarios, les tests Electron solo et LAN et le démarrage du portable](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52318177784). Le [fichier archivé sur `main`](windows/Quai-07-v0.2.8-Windows-x64.exe) a la même empreinte SHA-256 que le téléchargement officiel. Les tests LAN automatisés utilisent deux instances sur le même PC.

### Contrôles d’écoute en situation

Ces contrôles complètent les mesures automatiques. Ils servent à évaluer le confort sonore sur le matériel du joueur.

- [ ] En mode libre, décocher **Gags des tapis**, déposer une palette à E01 puis E02 et vérifier le son du tapis seul. Dans F2 → 11, se rapprocher des camions à E03 et E04 puis s’éloigner. Écouter chaque ralenti et chaque départ.
- [ ] Écouter en cabine sous Windows, d’abord sans musique à 65 % de bruitages. Accélérer, relâcher, lever et abaisser une charge. En mode libre, comparer une approche lente avec Maj et deux approches plus rapides sur un montant. Toucher ensuite le pied de palette puis le colis. Vérifier le confort avec la musique habituelle.

## Étape 14 · Préparer la journée suivante

Dans **Bilan de 18 h → Boutique → Acheter**, le joueur voit le coût de son équipement et celui des palettes qui manqueront demain. La carte montre la part finançable dès 8 h, le détail par produit et le solde ou le manque à financer. Le joueur peut toujours confirmer son investissement.

### Cas de référence de la v0.2.7 vérifié en v0.2.11

Une nouvelle carrière démarre avec 200 €. Les cinq palettes du premier jour coûtent 180 €. En livrant à temps, sans casse, le solde à 18 h dépend des primes de rangement. Les pneus renforcés coûtent 500 €. Si le joueur les achète, voici les conséquences au jour 2, sans stock restant ni livraison reportée.

| Premier jour | Solde à 18 h | Après les pneus | Coût des 11 palettes du jour 2 | Montant manquant pour tout acheter à 8 h |
|---|---:|---:|---:|---:|
| Cinq primes de rangement | 745 € | 245 € | 340 € | 95 € |
| Aucune prime de rangement | 620 € | 120 € | 340 € | 220 € |

Les achats échelonnés permettent de livrer les onze palettes dans les deux cas.

- **Avec 245 €**, acheter d’abord les deux palettes d’imprimés de Studio Rivage pour 50 €. La commande 0046 ouvre à 8 h 23. Après les deux départs à temps, les 100 € de recettes portent le solde à 295 €. Les neuf palettes restantes coûtent 290 €.
- **Avec 120 €**, le même départ laisse 170 €. Acheter ensuite les deux palettes informatiques de Technova pour 120 €. Après les deux départs à temps et la prime de commande, le solde atteint 510 €. Les sept palettes restantes coûtent 170 €.

### Vérifications de l’étape 14

- [x] Partager le calcul entre le bilan et la boutique de marchandises. Inclure les reports, les contrats signés, les réservations, le stock libre et les arrivages sans compter deux fois une palette.
- [x] Suggérer le premier lot abordable et préciser le client, le numéro et l’ouverture de la commande. Laisser le choix du panier et de l’ordre des départs.
- [x] Charger les scripts de la page réelle dans les onze scénarios autonomes pour inclure la carrière et ses futures dépendances.
- [x] [Rejouer les deux budgets](tests/investissements.py) jusqu’à 45 livraisons au soir du jour 4. Contrôler aussi les seuils de 14, 15, 25 et 340 €.
- [x] Après une casse, une réservation, des reports et une signature, reprendre au soir du jour 2. Les six palettes libres ou en route laissent 17 palettes à acheter pour 610 €. La boutique du jour 3 retrouve le même détail.
- [x] [Contrôler sur deux instances LAN](tests/lan.cjs) la prévision des deux pilotes, l’achat de l’invité et le retrait de la confirmation devenue trop chère chez l’hôte.
- [ ] En conduite réelle, vérifier que le joueur retrouve facilement le premier lot le lendemain et parvient à financer le reste des commandes.

## Étape 15 · Mesurer la progression de la carrière

- [x] Dans **Tab → Campagne**, au bilan et après le rachat, afficher le jour, l’heure et le temps de service pour la première amélioration, les 10 000 € en caisse, l’ouverture d’E03 et le paiement final du dépôt.
- [x] Comparer la carrière en cours à l’autre sauvegarde locale. L’hôte mesure une seule durée pour l’entreprise et distingue le temps avec un partenaire. Écarter les sauts avec T, la pause solo et les bilans. Conserver les jalons à la reprise.
- [x] Proposer **Exporter en CSV** à tout moment. Une ancienne carrière sans chronomètre garde ses acquis avec un suivi partiel, sans reconstituer les durées passées.
- [x] [Simuler deux carrières](tests/rythme.py) sur le même calendrier. Dans la v0.2.11 publiée, le rachat intervenait au jour 42 après 736 expéditions chacune. Les manœuvres et le temps sont simulés. Un saut volontaire de 108 secondes en LAN donne l’écart attendu aux quatre jalons. Ce contrôle vérifie le chronomètre.
- [ ] Comparer des parties jouées en solo et à deux depuis le jour 1 avant de décider d’un éventuel ajustement. Les prix, primes, salaires et récompenses restent inchangés.

## Essais en conduite et suite après l’étape 17

| Étape | Sujet | Ce qu’il faut établir |
|---|---|---|
| 14 | Premiers investissements · v0.2.11 | Essayer l’achat des pneus au jour 1 et vérifier l’utilité de la suggestion au jour 2. |
| 15 | Progression de la carrière · v0.2.11 | Exporter les quatre temps en solo et en LAN. Repérer les étapes où l’attente est excessive. |
| 16 | Carrière partagée · publiée | Sur deux PC Windows, effectuer deux achats au même moment, interrompre la connexion pendant une manœuvre au quai puis reprendre. Vérifier la caisse, les palettes, les équipements de chacun et l’absence de départ involontaire. |
| 17.7.17 | [Carrière progressive](#carrière-17717--sept-paliers-de-progression) | Vérifier la marge réelle en solo et la reprise sur deux PC. |
| 17.7.18 | [Gants de travail](#gants-de-travail-17718) | Vérifier les prises en vue subjective et extérieure dans l’atelier à pied. |
| 17.7.19 | [Vestiaire](#vestiaire-17719) | Vérifier les couleurs, les favoris et les apparences des deux joueurs sur Windows. |
| 17.7.20 | [Accueil et caristes](#accueil-et-caristes-17720) | Vérifier les deux modèles, le départ à pied et les places des deux joueurs. |
| 17.7.21 | [Silhouette](#silhouette-17721) | Comparer le visage et la coupe de la tenue de quai de face, de dos et de profil. |
| 17.7.22 | [Plage](#plage-17722) | Essayer les maillots, les tongs, le seau et les mains nues avec ou sans vernis. |
| 17.7.23 | [Silhouettes](#silhouettes-17723) | Vérifier le profil du bassin et les raccords des deux modèles au vestiaire et en mouvement. |
| Après 17.7 | Vie du propriétaire · à définir | Décider de la suite après le rachat à partir des activités introduites en carrière. Les marchandises de luxe restent une piste. |

Les essais LAN automatisés utilisent jusqu’à quatre clients sur le même poste. Les essais sur deux PC et la stabilité d’une partie prolongée restent ouverts et peuvent se faire en jouant.

## Étapes déjà publiées

| Étape | Fonctionnalités reprises dans la v0.9.16 |
|---|---|
| 01 à 03 | Menu, mode libre, carrière, sauvegarde automatique, reprise, service de 8 h à 18 h après pointage. |
| 04 et 05 | Identification des colis, commandes du jour, préparation du lendemain et signalement des incidents. |
| 06 à 08 | Trésorerie, réputation, expérience, primes, frais, bilan et première boutique. |
| 09.1 à 09.4 | Réserve, achats, sept familles de produits, contraintes de manutention et cinq contrats récurrents. |
| 10 | Chariot H30, accessoires, quais motorisés et agrandissements successifs de 72 à 108 puis 144 places. |
| 11 | Recherche dans le stock, autonomie, recharge et batterie haute capacité. |
| 12 | Sept imprévus à partir du jour 7, de la commande urgente au contrôle de sécurité. |
| 13 | Cinq chapitres, sept succès, rappel des livraisons, rachat et poursuite de l’activité. |
| 14 | Prévision des marchandises du lendemain et suggestion du premier lot abordable avant un investissement. |
| 15 | Quatre jalons de carrière, comparaison solo et LAN, temps à deux et export CSV. |
| 16 | Synchronisation LAN des chariots, des charges et du stock, reprise de la carrière partagée. |
| 17.1 à 17.4 | Séries 0.3 et 0.4 · Journées, marchandises, missions, semi-remorques et convoyeurs. |
| 17.5 et 17.6 | Séries 0.5 et 0.6 · Travail à pied, parc de véhicules et garage sud. |
| 17.7 à 17.7.31 | Série 0.7 · Cour, conteneurs, carrière progressive, vestiaire et sons. |
| 17.7.32 à 17.7.41 | Série 0.8 · Silhouettes, mains, commandes animées et tenues PBR. |
| Multijoueur à quatre | Série 0.9 · Parc partagé, salon, serveur dédié et pointage. |

Le [multijoueur LAN](CONCEPT.md#multijoueur-lan) permet de partager la carrière et la trésorerie. La sauvegarde de l’hôte est distincte de sa carrière solo. Les accessoires individuels suivent chaque pilote. Les améliorations du dépôt profitent aux deux.

## Repères de campagne

| Chapitre | Objectif de passage | Conséquence |
|---|---|---|
| Les débuts | Terminer une commande et clôturer une journée. | Débloquer l’achat du moteur de traction rapide. |
| L’indépendance | Atteindre 10 000 € de trésorerie. | Obtenir une remise de 1 000 € sur l’extension nord D si elle reste à acheter. |
| L’expansion | Signer les cinq contrats et achever une nouvelle commande sous contrat pendant le chapitre. | Débloquer les collectes sous contrat à E03. |
| La croissance | Livrer à E03 et atteindre cinq étoiles. | Débloquer l’offre de rachat. |
| L’empire | Payer 50 000 € au bilan, avec jusqu’à deux acomptes de 15 000 €. | Devenir propriétaire, conserver le stock et les contrats, arrêter de payer le loyer le lendemain. |

Les [conditions détaillées de la campagne](CONCEPT.md#campagne-et-récompenses), les [tarifs](CONCEPT.md#finances-de-la-carrière) et les [contrats](CONCEPT.md#contrats-récurrents) sont dans le guide.

## Vérifications à conserver

- Préserver le placement libre des palettes, la prise physique par les fourches, l’expédition directe et les conséquences des erreurs.
- Conserver les parties existantes, la séparation entre mode libre et carrière et la reprise des charges en mouvement.
- Pour chaque évolution, compléter les scénarios concernés et consigner son état dans cette feuille et dans `CONCEPT.md`.
- Les [scénarios de stock](tests/stock.py), d’[économie](tests/economie.py), de [progression](tests/progression.py) et de [campagne](tests/campagne.py) couvrent les principaux cas de la carrière. Le [test LAN](tests/lan.cjs) vérifie les échanges entre deux instances, dont les impacts du partenaire.
