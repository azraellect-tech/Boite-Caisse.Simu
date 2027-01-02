# Comparer le serveur dédié au mode classique

**Quai 07 · Client et serveur 0.9.16 · protocole LAN 37**

[Configurer le réseau local](MULTI-4.md) · [Historique des versions](VERSIONS.md)

Utilisez la même révision sur tous les postes. Pour comparer les deux modes après la mise à jour, refaites les deux passages. F10 conserve les derniers résultats sur le PC, y compris ceux d’une révision antérieure.

## Sur le PC de jeu avec F10

Le jeu de bureau s’ouvre en plein écran à chaque lancement. Si vous préférez mesurer en mode fenêtré, appuyez sur **F11** avant chaque essai et conservez les mêmes dimensions de fenêtre pour les deux passages.

La mesure se lance dans le jeu sur **le même PC** pour les deux passages. Un invité d’un hôte classique peut consulter le tableau. Seul l’hôte classique ou un client connecté au serveur dédié peut lancer la mesure.

1. Hébergez un **service libre** avec au moins un collègue. Si vous préférez comparer deux carrières, attendez le pointage de toute l’équipe avant chaque trajet. En jeu, appuyez sur **F10**, choisissez **15 s** ou **60 s**, puis **Lancer la mesure**. Après trois secondes de chauffe, suivez un trajet reproductible. Évitez les menus et laissez la fenêtre au premier plan.
2. Quittez la session classique pour libérer le port. Démarrez **Quai 07 Serveur**, puis rejoignez-le depuis le même client. Reprenez le même nombre de joueurs, le même stock, le même véhicule, la même vue et le même trajet. Relancez F10 avec les mêmes réglages.
3. Une fois la mesure finie, appuyez sur **F10** pour voir le tableau et choisissez **Exporter en CSV**. Depuis l’accueil, utilisez **F10 → Comparatif LAN**. Le fichier `Quai-07-Benchmark-LAN.csv` indique la version et la révision du client pour chaque passage. F10 pendant la mesure l’annule.

Le tableau affiche les FPS du client, les temps d’image, les images de plus de 33 ms, la cadence et l’intervalle entre les états réseau, ainsi que le coût de la boucle de simulation. En classique le réseau est mesuré au départ de l’hôte, en dédié à la réception par le client. Les écarts sont masqués si les paramètres de départ divergent. Le tableau indique les différences, notamment la version, la révision, le mode de jeu, la zone, la météo, la durée ou les réglages graphiques. Le trajet reste manuel. Un pas de la boucle F10 peut regrouper plusieurs pas physiques. Notez si le serveur tourne sur le même PC ou un second poste.

## Mesures historiques du serveur dédié · jalon 0.9.3

Le [relevé complet](serveur-144.csv) a été archivé le 1er janvier 2027 dans la révision `25d4270`, sous le protocole 36. À cette date, le jeu et le serveur affichaient encore 0.2.11. Pour évaluer la 0.9.16, relancez l’essai ci-dessous.

Mesures locales sous Linux, quatre conducteurs et 144 palettes. Les valeurs sont les médianes de trois passages par mode après chauffe.

| Indicateur | Classique | Dédié |
|---|---:|---:|
| Pas physiques par seconde | 120,54 | 120,24 |
| Temps P95 par pas physique | 5,00 ms | 2,60 ms |
| Temps cumulé dans la physique | 195,66 ms/s | 138,07 ms/s |
| Intervalle P95 entre deux états, J2 à J4 | 80,67 ms | 50,26 ms |
| Débit des états, J2 à J4 | 233,78 ko/s | 269,46 ko/s |
| Débit total des états | 233,78 ko/s | 374,93 ko/s |

La cadence physique est comparable. Le P95 des intervalles baisse de 37,7 % sur cet essai. Le serveur envoie davantage de données, avec un quatrième destinataire et des mises à jour plus fréquentes. Ces passages courts sur la boucle locale ne prédisent ni les FPS Windows ni la latence Wi-Fi. Le temps de physique exclut le rendu, l’encodage réseau et le coût total des applications.

## Refaire l’essai automatisé en 0.9.16

Depuis la racine du dépôt, avec les dépendances de développement installées, lancer cette commande en laissant le port TCP 47007 libre.

```sh
node tests/compare_serveur.cjs --runs 3 --csv comparaison.csv
```

La commande sans option effectue trois essais par mode et affiche les résultats dans la console. `--runs` accepte de 1 à 30 essais. L’export facultatif crée un fichier UTF-8 lisible dans un tableur français et refuse d’écraser un fichier existant. Les profils Electron temporaires sont distincts des sauvegardes habituelles.

## Scénario

1. Le jeu ouvre une partie libre classique avec J1 local et trois clients TCP sur la boucle locale. Il reproduit ensuite la même partie sur le serveur dédié avec quatre clients TCP. Le script utilise les salons, les commandes et les flux d’état du jeu. Les clients réseau sont pilotés par Node.
2. Le test place les quatre personnages devant leur véhicule et commande la montée à bord. Il range 144 palettes dans les 24 travées, vérifie leur réception par chaque client et aligne les quatre véhicules sur des voies parallèles.
3. Un passage de chauffe par mode précède les mesures. Chaque passage mesure deux secondes de conduite après le début du mouvement des quatre véhicules. Le freinage et le retour sur la ligne de départ sont exclus. Le test vérifie les séquences et destinataires des trames, la conservation du stock et la position finale après arrêt à un centimètre près.

## Lire les résultats

| Mesure | Interprétation |
| --- | --- |
| Pas par seconde | Cadence effective des pas physiques. La cible du jeu est de 120 Hz. |
| Pas p50, p95, p99 | Durée en millisecondes d’un appel à `simulate` sur le poste qui calcule la partie. Plus elle est faible, plus il reste de temps pour le reste de la simulation. |
| Temps physique cumulé | Somme des temps passés dans `simulate` par seconde de mesure. Comparer à cadence effective similaire. |
| J1 à J4 en Hz | Nombre d’états reçus par seconde pour chaque joueur en mouvement. J1 est local en mode classique, sa case reste vide. |
| Intervalles J2 à J4 | Temps en millisecondes entre deux états reçus par un même client. Les trois séries sont regroupées. À 30 Hz, l’intervalle attendu est proche de 33,3 ms. |
| États en ko/s | Volume des messages d’état JSON en UTF-8, saut de ligne compris, avec 1 ko = 1 000 octets. Le débit comparable porte sur J2 à J4. Le total inclut J1 en mode dédié. Les contrôles, commandes et en-têtes TCP/IP sont exclus. |

Le p95 indique le seuil sous lequel se situent 95 % des observations, seuil inclus. Les durées réseau et physique sont chronométrées séparément dans les deux processus. La console compare les médianes des essais et calcule les écarts par rapport au mode classique.

Le rendu 3D est désactivé dans les deux modes. Ces résultats décrivent la simulation et la régularité des états sur une seule machine. Les FPS, le délai aller-retour sur un vrai réseau et le coût complet du serveur nécessitent des mesures complémentaires. Pour comparer plusieurs versions, conserver la même machine, limiter les tâches en arrière-plan et répéter les séries.

## Contrôle de charge historique · jalon 0.9.3

Dans un essai séparé avec quatre applications Electron classiques sur cette même machine virtuelle, pendant d’autres tests, les trois invités ont accepté les 144 palettes sans rejet de trame. La cadence en mouvement est descendue entre 1,42 et 3,42 états/s par invité. Ce contrôle confirme la dégradation possible sur un processeur saturé. Il ne permet pas de comparer les modes. Pour évaluer le confort de jeu, répartir les clients sur les postes Windows des joueurs et utiliser F10.
