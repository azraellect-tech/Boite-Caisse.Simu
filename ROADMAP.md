# Quai 07 — De cariste à patron

**Feuille de route de la carrière et de la conduite · v0.2.9**

Les étapes **01 à 13** sont publiées. La campagne se poursuit après le rachat du dépôt. La [feuille de route d’origine](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/48a69e8e05a250b43e19b616e1e9f0440a3c338c/ROADMAP.md) s’arrêtait à l’étape 13. La suite proposée ci-dessous reste à décider.

[Guide du jeu](CONCEPT.md) · [Publication Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest) · [Feuille de route graphique](ROADMAP-GRAPHIQUE.md)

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
- [x] Sonoriser les poids lourds d’E01 et E02 avec un diesel qui ralentit à la mise à quai et reprend des tours au départ. Faire varier le son selon la distance et la vitesse relative des véhicules. Conserver la motorisation électrique du chariot et d’E03.
- [x] Vérifier les [bruitages en jeu](tests/bruitages.py), y compris le ralenti de deux camions simultanés, l’attente des fourches, la coupure de courant et la reprise au départ. Sur le trajet d’essai de 14 m, le niveau du ralenti baisse d’environ 8 dB et revient à son niveau initial au retour.

**Publication Windows.** La [v0.2.8 · 986295d](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/tag/windows-986295d) a passé les [43 scénarios, les tests Electron solo et LAN et le démarrage du portable](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52318177784). Le [fichier archivé sur `main`](windows/Quai-07-v0.2.8-Windows-x64.exe) a la même empreinte SHA-256 que le téléchargement officiel. Les tests LAN automatisés utilisent deux instances sur le même PC.

### Contrôles d’écoute en situation

Ces contrôles complètent les mesures automatiques. Ils servent à évaluer le confort sonore sur le matériel du joueur.

- [ ] En mode libre, déposer une palette à E01 et laisser les fourches engagées quelques secondes. Écouter le ralenti puis dégager le tapis. Refaire la manœuvre à E02 et s’éloigner pendant le chargement. Vérifier que le moteur reste audible sans masquer les fourches.
- [ ] Écouter en cabine sous Windows, d’abord sans musique à 65 % de bruitages. Accélérer, relâcher, lever et abaisser une charge. En mode libre, comparer une approche lente avec Maj et deux approches plus rapides sur un montant. Toucher ensuite le pied de palette puis le colis. Vérifier le confort avec la musique habituelle.

## Proposition pour la suite · Préparer la journée suivante

**Première décision à examiner** — À 18 h, le joueur peut acheter une amélioration. Peut-il encore financer les commandes du lendemain ? La boutique lui indique le solde après l’achat. Pour connaître le coût des marchandises à prévoir, il doit rapprocher lui-même le calendrier, le stock et les prix.

### Cas vérifié dans la v0.2.7

Une nouvelle carrière démarre avec 200 €. Les cinq palettes du premier jour coûtent 180 €. En livrant à temps, sans casse, le solde à 18 h dépend des primes de rangement. Les pneus renforcés coûtent 500 €. Si le joueur les achète, voici les conséquences au jour 2, sans stock restant ni livraison reportée.

| Premier jour | Solde à 18 h | Après les pneus | Coût des 11 palettes du jour 2 | Montant manquant pour tout acheter à 8 h |
|---|---:|---:|---:|---:|
| Cinq primes de rangement | 745 € | 245 € | 340 € | 95 € |
| Aucune prime de rangement | 620 € | 120 € | 340 € | 220 € |

Les achats échelonnés permettent de livrer les onze palettes dans les deux cas.

- **Avec 245 €**, acheter d’abord les deux palettes d’imprimés de Studio Rivage pour 50 €. La commande 0046 ouvre à 8 h 23. Après les deux départs à temps, les 100 € de recettes portent le solde à 295 €. Les neuf palettes restantes coûtent 290 €.
- **Avec 120 €**, le même départ laisse 170 €. Acheter ensuite les deux palettes informatiques de Technova pour 120 €. Après les deux départs à temps et la prime de commande, le solde atteint 510 €. Les sept palettes restantes coûtent 170 €.

**Portée du contrôle** — Deux simulations locales ont utilisé la boutique, les réservations, les paiements et les sauvegardes de la v0.2.7. Les manœuvres et le temps sont simulés. Les deux parcours ont atteint 45 livraisons au terme du jour 4, sans contrat supplémentaire ni incident. Il reste à vérifier le rythme en conduite réelle et la facilité avec laquelle le joueur trouve ces solutions.

### Étape 14 envisagée · Aider le joueur à arbitrer au bilan

Proposition à discuter avant développement. Conserver les prix et la liberté d’investir.

- [ ] Dans la confirmation d’achat d’un équipement, rapprocher le solde après achat du coût estimé des marchandises manquantes pour le lendemain.
- [ ] Tenir compte des reports, des réservations, du stock libre, des marchandises en route et des contrats déjà signés. Un colis ne doit être déduit qu’une fois.
- [ ] En cas d’écart, indiquer ce que le joueur peut acheter en premier. Lui laisser choisir son panier et l’ordre des livraisons.
- [ ] Vérifier les deux situations ci-dessus, puis une partie avec de la réserve, une commande reportée, une casse et une reprise après fermeture. En LAN, vérifier l’actualisation après une dépense du partenaire.

**Exemple de message à l’achat des pneus**

> Il te restera 245 €. Il manque 95 € pour acheter les 11 palettes de demain en une seule fois. Tu peux commencer par les deux palettes d’imprimés de Studio Rivage pour 50 €.

## Suite du travail hors graphismes

| Ordre proposé | Sujet | Ce qu’il faut établir |
|---|---|---|
| 1 | Premiers investissements | Vérifier les choix du jour 1 au jour 4 et décider si l’aide au bilan est utile. |
| 2 | Progression de la carrière | Relever en jouant le temps jusqu’à la première amélioration, aux 10 000 €, à l’ouverture d’E03 et au rachat. Comparer les résultats en solo et à deux avant de modifier les récompenses. |
| 3 | Carrière partagée | Sur deux PC Windows, effectuer deux achats au même moment, interrompre la connexion pendant une manœuvre au quai puis reprendre. Vérifier la caisse, les palettes, les équipements de chacun et l’absence de départ involontaire. |
| 4 | Après le rachat | Décider de la suite pour le propriétaire. L’ancienne feuille évoquait le matériel industriel et les marchandises de luxe comme exemples de tarifs. Ces deux familles restent des pistes à étudier. |

Les essais LAN automatisés utilisent deux instances sur le même poste. Les essais sur deux PC et la stabilité d’une partie prolongée restent ouverts et peuvent se faire en jouant.

## Étapes déjà publiées

| Étape | Fonctionnalités présentes dans la v0.2.9 |
|---|---|
| 01 à 03 | Menu, mode libre, carrière, sauvegarde automatique, reprise, horaires de 8 h à 18 h et avance du temps. |
| 04 et 05 | Identification des colis, tablette des commandes, calendrier, échéances et signalement des incidents. |
| 06 à 08 | Trésorerie, réputation, expérience, primes, frais, bilan et première boutique. |
| 09.1 à 09.4 | Réserve, achats, sept familles de produits, contraintes de manutention et cinq contrats récurrents. |
| 10 | Chariot H30, accessoires, quais motorisés et agrandissements successifs de 72 à 108 puis 144 places. |
| 11 | Recherche dans le stock, autonomie, recharge et batterie haute capacité. |
| 12 | Sept imprévus à partir du jour 7, de la commande urgente au contrôle de sécurité. |
| 13 | Cinq chapitres, sept succès, rappel des livraisons, rachat et poursuite de l’activité. |

Le [multijoueur LAN](CONCEPT.md#multijoueur-lan) permet de partager la carrière et la trésorerie. La sauvegarde de l’hôte est distincte de sa carrière solo. Les accessoires individuels suivent chaque pilote. Les améliorations du dépôt profitent aux deux.

## Repères de campagne

| Chapitre | Objectif de passage | Conséquence |
|---|---|---|
| Les débuts | Terminer une commande et clôturer une journée. | Débloquer l’achat du moteur de traction rapide. |
| L’indépendance | Atteindre 10 000 € de trésorerie. | Obtenir une remise de 1 000 € sur l’extension sud si elle reste à acheter. |
| L’expansion | Signer les cinq contrats et achever une nouvelle commande sous contrat pendant le chapitre. | Ouvrir le quai E03. |
| La croissance | Livrer à E03 et atteindre cinq étoiles. | Débloquer l’offre de rachat. |
| L’empire | Payer 50 000 € au bilan, avec jusqu’à deux acomptes de 15 000 €. | Devenir propriétaire, conserver le stock et les contrats, arrêter de payer le loyer le lendemain. |

Les [conditions détaillées de la campagne](CONCEPT.md#campagne-et-récompenses), les [tarifs](CONCEPT.md#finances-de-la-carrière) et les [contrats](CONCEPT.md#contrats-récurrents) sont dans le guide.

## Vérifications à conserver

- Préserver le placement libre des palettes, la prise physique par les fourches, l’expédition directe et les conséquences des erreurs.
- Conserver les parties existantes, la séparation entre mode libre et carrière et la reprise des charges en mouvement.
- Pour chaque évolution, compléter les scénarios concernés et consigner son état dans cette feuille et dans `CONCEPT.md`.
- Les [scénarios de stock](tests/stock.py), d’[économie](tests/economie.py), de [progression](tests/progression.py) et de [campagne](tests/campagne.py) couvrent les principaux cas de la carrière. Le [test LAN](tests/lan.cjs) vérifie les échanges entre deux instances, dont les impacts du partenaire.
