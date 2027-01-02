# Quai 07 · Jouer en réseau local

**Jeu et serveur 0.9.16 · 1 à 4 joueurs · protocole LAN 37**

**[Télécharger le jeu](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Client-v0.9.16-Windows-x64.exe)** · **[Télécharger le serveur dédié](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest/download/Quai-07-Serveur-v0.9.16-Windows-x64.exe)** · [Historique des versions](VERSIONS.md) · [Comparatif F10](BENCH-SERVEUR.md)

Pour une partie sur serveur dédié, récupérez les deux fichiers de la [même publication GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest). Vérifiez que leurs noms portent le même numéro de version. Les notes de publication indiquent aussi la révision commune, utile pour distinguer deux compilations de la même version.

Installez le **Client** sur chaque PC de jeu. Un joueur peut héberger depuis le client. Si la partie doit continuer quand ce joueur quitte le jeu, lancez le **Serveur** sur un seul PC. Tous les joueurs rejoignent alors ce serveur depuis leur client.

Le client de bureau s’ouvre en plein écran à chaque lancement. Si le serveur tourne sur le même PC, appuyez sur **F11** pour passer le jeu en fenêtre et consulter la console. **F11** rétablit le plein écran du jeu. La console reste en fenêtre.

Avant le premier essai, comparez **v0.9.16** et les sept caractères de révision dans le menu **Multijoueur LAN** et en bas de la console du serveur. Le protocole 37 existait déjà dans l’essai du pointage `6ed8e16`, distribué sous le numéro 0.2.11. Le premier serveur dédié `25d4270` utilisait le protocole 36, incompatible avec le protocole 37. Utilisez la même révision sur tous les postes.

## Pointage quotidien en carrière

Le bouton **Prêt** confirme votre participation au salon. À l’accueil, suivez la flèche vers le garage sud. Appuyez sur **E** près de la borne, à gauche de la porte piétonne. Votre personnage sort son badge et le range après lecture. La borne montre votre pseudo du salon et le portrait de votre tenue actuelle, avec une coche verte et « Au boulot Feignasse !!! ». Le collègue suivant peut pointer pendant les quatre secondes d’affichage. Sa photo prend aussitôt la place de la vôtre, puis la borne revient au compteur. Écartez-vous pour laisser la place aux autres.

La simulation vérifie la présence au lecteur au moment du contact. Chaque client calcule localement le portrait à partir de la tenue. Utilisez la version 0.9.16 sur tous les postes pour voir le geste et la confirmation.

La journée commence quand tous les joueurs en jeu ont pointé. Un départ avant l’ouverture retire le joueur de l’effectif attendu. Un joueur qui rejoint le dépôt déjà ouvert doit pointer pour utiliser sa tablette. Une reconnexion du même profil dans la journée conserve son badge.

Ouvrez **Tab → Commandes**. Expédiez dans l’ordre voulu les colis d’aujourd’hui et les reports, avec le mode et le quai indiqués. Préparez ceux de demain dès maintenant. Les lots de la boutique mettent dix minutes de jeu à arriver. Le bilan de 18 h donne accès au matin suivant, avec un nouveau pointage pour chacun. Le service libre reste sans pointage.

**Cour extérieure.** En carrière, le bouton et le raccourci **Y** sont retirés sur tous les postes. Après le pointage, utilisez **Tab → Contrats → Contrats de cour** ou **Tab → Boutique → Conteneurs**. Appuyez sur **Échap** ou cliquez sur **Retour** pour retrouver l’onglet de départ.

**Fin de service.** Dès **17 h 30**, revenez à pied à la pointeuse du garage sud et appuyez sur **E**. La borne confirme la sortie au contact du badge. Le service se termine à **18 h** pour toute l’équipe. Si vous oubliez de pointer, le patron vous appelle sur la tablette. Sa réplique reste lisible même si vous coupez le son. Cliquez sur **Valider et voir le bilan** ou appuyez sur **Entrée** ou **Espace** pour interrompre la voix et ouvrir le bilan sans pénalité.

La sortie suit le profil, même si le joueur se reconnecte en changeant de place. Seuls les retardataires reçoivent l’appel. Chaque poste lit la réplique en français à son propre niveau de **Volume des bruitages**. Valider sur un poste laisse le collègue finir d’écouter sur le sien. Le responsable reste libre de passer au jour suivant pendant que les autres lisent le message. Chaque matin, tout le monde doit à nouveau pointer.

## S’absenter pendant le service

En partie, **Échap** ouvre le menu **AFK** sur votre poste. La simulation continue, y compris si vous hébergez la partie. Garez le chariot hors du passage avant de vous absenter. Vous pouvez consulter **Touches du jeu** et rechercher un conseil dans le **Manuel du Manutentionnaire**. La musique du menu suit le volume et la sourdine de votre poste. Choisissez **Continuer** pour reprendre les commandes.

## S’entraîner en service libre

**Y** ouvre le menu de la cour en service libre. Les exercices de conduite sont réservés au mode libre solo.

Si vous hébergez un service libre sur votre PC de jeu, ouvrez **Échap → Tutoriels**. **F1** ouvre **Marchandises spéciales**. **F2** ouvre **Missions et travail à pied**, qui comprend aussi les semi-remorques. Les deux touches fonctionnent directement pendant le service libre.

Prévenez vos collègues avant de choisir une marchandise ou de démarrer la mission. Le service libre redémarre alors pour tout le groupe. Seul l’hôte classique dispose de ces commandes. Les tutoriels restent indisponibles en carrière et sur serveur dédié.

## Avec un serveur dédié

Le serveur peut tourner sur un PC de jeu ou sur une autre machine du réseau. Une seule console par dépôt suffit. Le serveur utilise **TCP 47007**. Autorisez-le sur le réseau privé Windows. Gardez cette session sur un réseau de confiance, sans redirection de port sur Internet. Le mot de passe facultatif contrôle l’accès et reste en mémoire pendant la session. Le trafic de jeu n’est pas chiffré.

1. Lancez **Quai 07 Serveur**. Choisissez **Carrière** et un des trois emplacements, ou **Libre** pour un essai sans sauvegarde. Le nom est un libellé. Renommer un emplacement conserve sa progression.
2. Cliquez sur **Démarrer le serveur**. Si plusieurs adresses apparaissent, communiquez celle du réseau partagé avec les joueurs. Le bouton de copie prend la première.
3. Chaque joueur ouvre le **Client → Multijoueur LAN**. Sur la même machine, choisissez **Rejoindre le serveur de ce PC**. Ailleurs, renseignez l’IPv4 et choisissez **Rejoindre**. Saisissez le mot de passe avant de rejoindre si le serveur est protégé.
4. Renseignez un pseudo unique, ouvrez **Mon personnage**, puis cliquez sur **Prêt**. Le chef ou la console peut lancer quand tous les joueurs connectés sont prêts. Un joueur seul peut démarrer et accueillir trois collègues ensuite.
5. Le chef ouvre la matinée suivante depuis le bilan. Le plus petit numéro actif prend ce rôle. La console permet de voir le ping, de retirer un joueur, de sauvegarder et de passer au jour suivant depuis le bilan.
6. **Réduire** garde le dépôt en service. Les autres continuent si un joueur part. Un joueur déconnecté peut revenir avec le même profil. Si la place a été reprise, le serveur choisit une place libre. Quand tout le monde est parti, le temps du jeu se fige jusqu’au retour d’un joueur prêt.
7. **Arrêter le serveur** enregistre la carrière et déconnecte le groupe. Le serveur doit rester ouvert pour conserver un service libre.

Les fichiers `carriere-1.json` à `carriere-3.json` se trouvent dans `%APPDATA%\Quai 07 Serveur\carrieres` sur la machine du serveur. Chaque emplacement dispose d’une copie `.json.bak` après rotation. Les préférences sont dans `serveur.json` sans mot de passe. Les sauvegardes du client restent séparées.

Le [comparatif F10](BENCH-SERVEUR.md) fonctionne en partie. Pour développer, lancez `npm start -- --server` et `npm start` dans deux terminaux. La commande `npm run build:windows` produit `dist/Quai-07-Client-v0.9.16-Windows-x64.exe` et `npm run build:server` produit `dist/serveur/Quai-07-Serveur-v0.9.16-Windows-x64.exe`. Exécutez `npm run test:server` et `npm run test:lan4` successivement, port 47007 libre.

## Avec un joueur hôte

Dans cette configuration, le joueur qui ouvre le salon héberge le dépôt. Sa place compte parmi les quatre.

1. Un joueur choisit **Multijoueur LAN → Héberger une carrière** ou **Héberger un service libre**. Sous Windows, autorisez le jeu sur le réseau privé (TCP 47007).
2. Les autres renseignent l’adresse IPv4 affichée par l’hôte et choisissent **Rejoindre**. Utilisez des profils distincts. Un profil connecté ne peut pas occuper une deuxième place.
3. Dans le salon, saisissez un pseudo unique de 1 à 16 caractères. Ouvrez **Mon personnage** pour retrouver le vestiaire solo, ses modèles et ses couleurs. Enregistrez votre tenue et vérifiez le portrait qui apparaît pour vos collègues.
4. Cliquez sur **Prêt** pour verrouiller votre fiche ou **Annuler « Prêt »** pour la modifier. Dès que tout le groupe est prêt, hôte compris, l’hôte choisit **Lancer la partie**. Le service ne commence pas pendant la préparation.
5. Depuis l’accueil, rejoignez la porte du personnel du garage sud. En carrière, pointez chacun avec **E** avant de rejoindre les véhicules. Utilisez **X** au marchepied de votre véhicule. Chaque invité reçoit le premier numéro libre.

| Garage | J1 · hôte | J2 | J3 | J4 | Modèle commun |
|---|---|---|---|---|---|
| Nouvelle carrière | T18 · 03 | T18 · 03B | T18 · 02 | T18 · 09 | E25 · 01 après achat |
| Libre ou ancienne carrière commencée en E25 | E25 · 01 | E25 · 02 | E25 · 03B | E25 · 09 | T18 · 03 une fois disponible |

**Partager les engins.** Le gerbeur, le mât rétractable, le diesel, les pinces et le tracteur avec sa remorque sont également uniques. Le parc complet accueille donc dix véhicules à quatre joueurs. Le véhicule personnel reste réservé à son pilote, même quand celui-ci est à pied.

Pour passer un engin commun à un collègue, arrêtez-le à vide, fourches basses. Rentrez le mât, relâchez les pinces, dételez la remorque et débranchez la borne selon le véhicule. Descendez avec **X** et attendez la fin du geste. L’autre pilote peut alors monter avec **X**. En cas de demandes simultanées, l’hôte accepte la première demande valide. Si un invité quitte la partie avec un engin partagé, celui-ci retourne au garage avec son énergie restante. Si la place est occupée, libérez-la puis choisissez **Livrer** dans le parc **P**.

**Reprendre.** L’hôte sauvegarde la carrière LAN. Les profils permettent de retrouver les équipements de chacun même si l’ordre de connexion change. La trésorerie et les commandes confirmées sont communes. La fermeture de l’hôte termine la session.

**Retour en jeu.** Une coupure côté invité déclenche jusqu’à cinq tentatives de reconnexion. **Multijoueur LAN → Se reconnecter** reprend la dernière adresse. Si l’hôte est toujours en jeu et qu’une place est disponible, un profil déjà admis retrouve son pseudo sans nouvelle validation s’il reste libre. Un nouvel arrivant prépare sa fiche puis choisit **Prêt · Rejoindre**. Les autres poursuivent leur service. Les places ne sont pas réservées et la fermeture du jeu de l’hôte termine la session.

**Repérage.** À pied en vue subjective et en cabine, le pseudo suit la tête du collègue. Il s’estompe entre 14 et 24 m. Les obstacles sont évalués avec des volumes simplifiés. Si deux étiquettes se superposent, celle du collègue le plus proche reste affichée.

## Vérifier le salon en 0.9.16 · protocole 37

Le test `node tests/multi4.cjs --salon` connecte quatre instances Electron sur la même machine en TCP local. Il vérifie les quatre pseudos, le refus des doublons, le changement de modèle, l’annulation de la préparation et le lancement. En carrière, il vérifie que le serveur refuse un pointage à distance et attend le quatrième badge avant de démarrer l’horloge et de déverrouiller la tablette. Les quatre postes comparent les pseudos et les tenues à chaque passage, puis contrôlent le retour au compteur. En service libre, le test coupe la connexion de J4 avec le menu **Y** ouvert, puis avec **Rendu +** ouvert, et vérifie les deux retours automatiques. Un nouveau profil rejoint ensuite une place libre et ne reçoit les états du jeu qu’après sa validation. Les contrôles visuels des portraits et des pseudos utilisent le moteur 3D séparément.

## Mesures du salon · jalon 0.9.2 · protocole 36

Relevés archivés le 31 décembre 2026 dans la révision `f02bf28`.

Avec 144 palettes, un hôte Electron sans rendu 3D et trois clients TCP sur la même machine, les trois passages de deux secondes ont livré 24,51 à 28,96 états par seconde et par invité. Pendant un quatrième passage, J4 a cessé d’envoyer ses commandes et ses accusés de réception pendant deux secondes. Son chariot a freiné après 0,84 m de déplacement. J2 et J3 ont continué à recevoir 27,99 et 26,49 états par seconde. J4 a récupéré les deux lignes modifiées en 68,7 ms après reprise, puis a pu accélérer et s’arrêter de nouveau. Ces mesures courtes portent sur les échanges réseau. La fréquence d’affichage dépend de chaque PC.

## Mesures du LAN à quatre · jalon 0.9.1 · protocole 35

Relevés archivés le 31 décembre 2026 dans la révision `a294639`.

Les essais tournent sous Linux sur une machine virtuelle à quatre processeurs virtuels. Le réseau utilise la boucle locale. Ces mesures ne couvrent ni le Wi-Fi ni le rendu 3D sur quatre PC Windows.

### Transport TCP

Trois passages de `node tests/transport4.cjs --bench` sous Node 24.22.3. **7 560 réponses sur 7 560 attendues**, tous scénarios confondus. Chaque ligne donne la médiane des trois mesures du débit sortant total de l’hôte (données JSON) et des percentiles de temps aller-retour. Les variations de stock sont synthétiques.

| Joueurs | Palettes transmises par envoi | Cadence visée | Débit total | P95 | P99 |
|---|---|---|---|---|---|
| 2 | 4 sur 144 | 30 Hz | 47 ko/s | 6,80 ms | 17,31 ms |
| 3 | 4 sur 144 | 30 Hz | 105 ko/s | 5,33 ms | 9,98 ms |
| 4 | 4 sur 144 | 30 Hz | 174 ko/s | 6,04 ms | 23,78 ms |
| 4 | 144 sur 144 | 30 Hz | 3,85 Mo/s | 17,73 ms | 29,16 ms |
| 4 | 144 sur 144 | 60 Hz | 7,70 Mo/s | 8,55 ms | 23,26 ms |

Le dernier scénario force le double de la cadence normale. Le P99 a atteint 124,40 ms sur l’un des trois passages. À 30 Hz, le coût d’envoi du stock entier justifie de transmettre seulement les modifications courantes.

### Simulation et charge processeur

| Essai à 144 palettes | Résultats observés |
|---|---|
| Hôte Electron + trois clients TCP, trois fenêtres de deux secondes | 24,51 à 27,50 mises à jour/s par invité. Coût P95 d’un pas physique de 6,3 à 7,7 ms. Cible de 8,33 ms à 120 Hz. |
| J4 sans acquittement pendant deux secondes | J2 et J3 à 28,01 et 27,00 mises à jour/s. J4 a reçu les deux lignes modifiées en 47,7 ms après reprise. |
| Quatre instances Electron sur la même machine, trois passages | 327 états appliqués, aucun rejet. De 3,65 à 13,05 mises à jour/s, médiane de 8 sur neuf séries. Intervalle P99 maximal de 1,295 s. |

Les essais Electron désactivent le dessin et la préparation des shaders pour isoler la simulation et les échanges. Les quatre instances réunies montrent des à-coups marqués. L’objectif réseau de 30 Hz n’est pas garanti. Ces fréquences ne sont pas des images par seconde. Après regroupement des mouvements du parc pour les clients en retard, un nouveau passage avec **un hôte et trois clients TCP** a donné de 25,51 à 27,01 mises à jour/s, avec un P95 de 4,0 à 8,1 ms par pas physique. Les intervalles entre états ont atteint 204 ms au P99. Lors du retard imposé à J4, les deux autres clients ont reçu 30,00 et 29,50 mises à jour/s. J4 a récupéré les deux lignes en 20,8 ms. Les fenêtres sont courtes et la vérification s’effectue par sondage toutes les 20 ms. Ces variations ne suffisent pas à établir un gain de vitesse.

## Reproduire les contrôles en 0.9.16

Depuis le dépôt avec les dépendances de développement installées, exécutez les commandes l’une après l’autre. Les essais réseau utilisent le même port TCP.

```sh
npm run test:lan4
node tests/transport4.cjs --heartbeat
node tests/multi4.cjs --salon
python3 tests/salon_tenues.py
python3 tests/etiquettes.py
node tests/transport4.cjs --bench
node tests/multi4.cjs --host-bench
node tests/multi4.cjs --bench
python3 scripts/test_game.py equipe parc4 pietons4 parc pieton
node tests/lan.cjs --parc
```

- **Capacité** — refus du cinquième joueur, d’un profil en double et d’une version incompatible. Dix cycles de reconnexion par passage TCP.
- **Concurrence** — trois commandes simultanées, reçus privés, prise exclusive d’un engin commun, refus d’un véhicule personnel et contrôle des marchepieds voisins.
- **Physique** — six paires de chariots, deux portages simultanés, collisions à pied et déconnexions indépendantes.
- **Persistance** — reprise des quatre profils dans un autre ordre, énergie, usure, place occupée, remise en réserve et compatibilité avec les anciennes carrières.

## Essai à faire sur quatre PC Windows

1. Ouvrez le salon de carrière. Choisissez des tenues distinctes, annulez un « Prêt » et vérifiez que le départ est bloqué. Lancez une nouvelle carrière dès que tous sont prêts. Faites pointer trois joueurs au garage sud, vérifiez que **Tab** reste bloqué et que l’horloge attend. Faites pointer le quatrième, puis ouvrez le journal sur chaque poste. Repérez un collègue à pied puis en cabine. Vérifiez les quatre T18 puis faites deux demandes simultanées pour le même gerbeur. Contrôlez le débit unique dans la trésorerie et l’absence de doublon au garage.
2. En libre, faites circuler les quatre joueurs à stock élevé, avec deux manœuvres en cabine et deux déplacements dans la cour. Relevez les temps d’image avec F9 sur chaque PC et surveillez les saccades des autres chariots.
3. Déconnectez un invité au volant d’un engin commun. Vérifiez que les autres continuent de conduire, puis faites reprendre l’engin par un autre joueur. Reconnectez les invités dans un autre ordre et vérifiez les équipements personnels.
