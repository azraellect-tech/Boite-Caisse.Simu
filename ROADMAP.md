# Quai 07 — De cariste à patron

**Version du jeu · v0.2.6** — [Éclairage immersif](#13-éclairage-immersif--v026). La version s’affiche dans le menu, en conduite, dans le menu LAN et dans le nom du portable Windows 64 bits.

**Étapes 01 à 08 validées et publiées** · La carrière permet de livrer, de clôturer une journée, d’équiper le chariot et de reprendre le lendemain.

**Publiées · 09.1 et 09.2** — Réserve, commandes sur quatre jours et achats dans la tablette.

**Publiée · 09.3** — Électroménager lourd et verrerie fragile à partir du cinquième jour. Les précautions et la rémunération figurent dans les prévisions.

**Publiés** — Bruitages du chariot, des quais et de la tablette, avec réglage de volume indépendant.

**Publiés** — Le bouton **Traiter** retire l’alerte d’un incident de la tablette et enregistre son statut dans le journal. Le raccourci **T** donne accès à l’avance d’horloge depuis la cabine. Les options de la pause partagent les réglages du menu principal.

**Distribution Windows · publiée** — Exécutable portable x64, profil de sauvegarde local et compilation automatique à chaque push validé sur `main`. GitHub Releases fournit le téléchargement direct après le test Windows. Le [README](README.md) présente le lien de téléchargement et l’exécutable d’essai de la campagne versionné avec Git LFS.

**Publiées · 09.4 à 12** — Contrats, extension et équipements du dépôt, inventaire et autonomie, imprévus. **Publiée · 13** — Les cinq chapitres, les succès, le rachat du dépôt et le rappel des livraisons avec **L**. [Campagne](#4-donner-un-début-et-une-fin-à-la-campagne)

Le joueur démarre avec un chariot d’occasion dans un petit dépôt. Il apprend à organiser ses livraisons, fidélise ses clients et réinvestit ses bénéfices jusqu’au rachat de son entreprise. Même à la tête du centre logistique, il peut continuer à conduire.

Le [guide du jeu actuel](CONCEPT.md) décrit la carrière et le service libre de six livraisons. Cette feuille de route couvre les développements à venir. Les montants, les durées et les seuils sont des valeurs de départ à ajuster en jouant.

## 1. Construire la première version de la carrière

À chaque mise à jour, consigner ici l’avancement ou le changement livré, et actualiser les sections concernées et l’historique de `CONCEPT.md` dans le même commit.

Les huit étapes suivent l’ordre de développement retenu. Chaque étape se termine par un essai en jeu. Cocher la case après validation et reporter le changement dans `CONCEPT.md`.

### 01 à 03 · Démarrer, reprendre et gérer son temps

- [x] **01 — Menu principal.** Proposer **Nouvelle carrière**, **Continuer**, **Mode libre**, **Options** et **Quitter**. Conserver l’entrepôt actuel et son service de six livraisons en mode libre. Prévoir un retour au menu depuis la pause. L’accès aux options pendant la pause est en essai.

  **Réalisé** — Le menu et la mission « Les débuts » sont disponibles depuis `ce5ea00`. La mission initiale demandait deux livraisons. Le mode libre reste indépendant.

  **Essai** — Lancer une partie libre, revenir au menu puis démarrer une carrière. Les deux parties restent indépendantes. Sans sauvegarde, **Continuer** est grisé.

- [x] **02 — Sauvegarde automatique.** Enregistrer localement la progression, le chariot, ses fourches et la position exacte des marchandises. Conserver l’angle, le niveau et l’identité de chaque palette. Ajouter les données de chaque étape suivante à la sauvegarde. Protéger la carrière existante avant tout remplacement.

  **Réalisé** — Depuis `406891a`, la carrière se sauvegarde automatiquement dans le navigateur. La pause confirme l’enregistrement ou prévient si la reprise se limite à l’onglet. **Continuer** reprend aussi les mouvements des fourches, les chutes et les cycles des quais. Le remplacement de la partie nécessite une confirmation.

  **Essai** — Ranger une palette de travers, en prendre une autre, fermer puis rouvrir le jeu. **Continuer** restitue le stock et la charge portée. Une expédition interrompue ne crée ni doublon ni perte.

- [x] **03 — Journées et horloge.** Ouvrir à 8 h et clôturer à 18 h, soit environ 10 à 15 minutes de jeu. Planifier les arrivages, suspendre le temps en pause et conserver l’heure après reprise. En carrière, le sixième départ ne termine plus la partie.

  **Réalisé** — Depuis `15d60d1`, une journée dure 12 minutes hors pause. Trois colis sont programmés à 9 h puis trois autres à 13 h. Le bouton **Avancer à** permet de rejoindre le prochain horaire lorsque le chariot est immobile, à vide et sans opération en cours. Le raccourci **T**, en essai, lance la même action dans toutes les vues. À 18 h, la sauvegarde conserve le stock, les colis en attente et les mouvements en cours pour la reprise du lendemain.

  **Essai** — Mettre en pause à 17 h 59, reprendre et franchir 18 h une seule fois. Une palette encore en rayon reste à sa place à 8 h le lendemain.

### 04 et 05 · Savoir quoi livrer, où et quand

- [x] **04 — Colis identifiables.** Donner à chaque colis une référence unique, un client, un type de marchandise, une masse, une valeur, une fragilité, une destination et une échéance. Rendre la référence lisible sur une étiquette physique et dans la fiche du colis.

  **Réalisé** — Depuis `2be03e8`, la référence, la masse et le quai figurent sur les quatre côtés du carton et sur le dessus. **I** affiche la fiche, **N** passe au suivant. En vue extérieure, cliquer sur un carton. En cabine, utiliser le réticule. La sauvegarde conserve les références d’un jour à l’autre.

  **Essai** — Poser deux cartons semblables côte à côte dans la même travée. Les distinguer en cabine et en vue extérieure, puis retrouver leurs références après sauvegarde.

- [x] **05 — Tablette des commandes avec Tab.** Présenter les commandes du jour, les références attendues, les quantités, le quai E01 ou E02, l’heure limite et la rémunération. Afficher l’avancement et les incidents. Rendre la souris à la tablette en cabine puis rétablir les commandes du chariot à la fermeture.

  **Réalisé** — La tablette introduite par `b4e10da` situe les références du jour. Dans la version en essai, le service continue pendant la consultation et les données se mettent à jour en direct. Les départs au bon quai font progresser la commande du client. L’onglet **Incidents** conserve les erreurs de quai, retards et casses. En essai, le bouton **Traiter** retire l’alerte de la ligne et du compteur. Les flèches gauche et droite permettent de consulter les jours précédents.

  **Essai** — Expédier un premier colis directement depuis D01 et le suivant depuis une étagère. Chacun compte une fois, au départ du camion. Un mauvais colis ou un mauvais quai reste physiquement possible et crée un incident explicite. La commande indique ce qui manque encore.

### 06 à 08 · Gagner, comprendre et investir

- [x] **06 — Argent, réputation et primes.** Créditer les livraisons conformes. Récompenser la ponctualité et les journées sans casse. Faire évoluer la réputation sur cinq étoiles et attribuer de l’expérience. Afficher le coût des erreurs, du loyer, de l’électricité et de l’entretien.

  **Réalisé** — Depuis `eed890a`, la carrière démarre avec 200 €, 3 étoiles et 0 XP. **Tab → Finances** explique les variations par référence. Le dernier départ ponctuel de la commande Technova rapporte 100 € de prime. À 18 h, une journée sans casse avec au moins une livraison au bon quai rapporte 150 € et les charges s’élèvent à 260 €. Le [barème d’essai](CONCEPT.md#finances-de-la-carrière) prévoit des pénalités pour les retards, les erreurs de quai et les casses. Un découvert laisse la carrière jouable.

  **Essai** — Comparer une livraison à l’heure, une livraison tardive et une casse. Pouvoir expliquer chaque variation de solde et de réputation. Recharger la partie ne verse aucune prime supplémentaire.

- [x] **07 — Bilan de fin de journée.** Récapituler commandes réussies, retards, incidents, recettes, primes, frais, bénéfice net, trésorerie, réputation et expérience. Indiquer les commandes reportées. Donner accès à la boutique puis au jour suivant.

  **Réalisé** — Depuis `3e9be9d`, le bilan de 18 h regroupe les résultats financiers, la progression, les commandes traitées et les références reportées. **Détail financier** ouvre la tablette sur les opérations du jour. **Boutique** présente les trois améliorations et compare leur prix au budget disponible.

  **Essai** — À 18 h, retrouver chaque opération dans le bilan. Vérifier qu’un camion en cours de chargement ne donne lieu qu’à un paiement et qu’une reprise du bilan ne prélève pas deux fois les frais.

- [x] **08 — Première boutique d’améliorations.** Commencer par les pneus renforcés, les freins et la pompe hydraulique. Montrer le prix, le gain attendu et la pièce installée sur le chariot. Autoriser le joueur à économiser pour plus tard.

  **Réalisé** — Depuis `7ca0d82`, le joueur peut confirmer à la fermeture du dépôt l’achat et l’installation des pneus à 500 €, des freins à 800 € ou de la pompe à 1 200 €. L’écran montre le solde restant. Les pièces modifient le modèle 3D et les performances de la machine. Un achat est enregistré une seule fois dans la carrière.

  **Essai** — Acheter les freins, reprendre le lendemain et comparer la distance d’arrêt à charge et vitesse identiques. Vérifier le débit unique, la persistance de la pièce et le refus d’un achat sans fonds suffisants.

## 2. Valider la gestion du stock sur quatre jours

**Scénario en essai** — Les achats du joueur alimentent la réception. Les prévisions avancent d’un jour à chaque ouverture et le stock reste en place.

| Moment | Situation | Décision ou résultat attendu |
|---|---|---|
| Jour 1 · 8 h | Cinq demandes prévues et 200 € disponibles | Acheter 1 FO, 1 PA, 2 IN et 1 IM pour 180 €. |
| Jour 1 · 10 h 25 | Dumas demande un colis pour 12 h 45. Marceau attend déjà le sien pour 15 h 10. | Faire passer la demande la plus urgente en premier. |
| Jour 1 · 16 h 10 | Technova réclame une palette pour le lendemain à 10 h 15. | Livrer dès ce soir ou reporter cette sortie. |
| Jour 2 | Onze colis demandés, dont des références reçues la veille. | Préparer plusieurs commandes en même temps et vérifier les quantités. |
| Jour 3 | Treize colis demandés. Anticiper la demande de textiles. | Garder les références les plus anciennes accessibles. |
| Jour 4 · 8 h 35 | Maison Lenoir commande trois textiles sur quatre. | Reprendre les trois plus anciens, conserver le quatrième. |

**Exemple de bilan réussi** — Avec les cinq livraisons à temps dès le premier jour et toutes les primes, le bénéfice atteint 545 € après les achats de marchandises et les frais. Le joueur dispose de 745 € pour préparer la suite.

Rejouer ensuite le scénario avec une casse et une erreur de quai. Le joueur doit comprendre ce qu’il a perdu et pouvoir poursuivre sa carrière. Prévoir un remplacement ou un report lorsqu’un colis indispensable disparaît.

<a id="suite"></a>

## 3. Avancement · Étapes 09 à 13

Les étapes 09.1 à 12 sont publiées. L’étape 13 est disponible dans la version Windows Campagne.

| Ordre | Développement | Ce que le joueur pourra faire |
|---|---|---|
| 09 | Marchandises et contrats | Arbitrer entre volume, poids, fragilité, délai et valeur. Débloquer des clients réguliers grâce à la réputation. |
| 10 | Chariot et entrepôt | Installer un contrepoids, changer de chariot, ajouter des rayonnages, agrandir le bâtiment et améliorer quais, convoyeurs et éclairage. Chaque achat doit être visible. |
| 11 | Stock et autonomie | Équiper la tablette d’un inventaire assisté, suivre la charge du chariot et acheter une batterie de plus grande capacité. |
| 12 | Imprévus | Introduire progressivement urgences, retards de camion, annulations, pannes, coupures, palettes déjà abîmées et contrôles de sécurité. Signaler la cause et laisser le temps de réagir. |
| 13 | Campagne et récompenses | Relier les cinq chapitres, débloquer les succès, mettre en scène le rachat et permettre de continuer après le générique. |

### 09 · Marchandises et contrats

**09.1 — Réserve et demandes clients · publiée.** La tablette sépare les commandes prévues des références effectivement réservées et propose un inventaire par produit. Les horaires sont déterministes. Après les trois jours de constitution de la réserve, le calendrier répète quatre journées types.

**Essai** — Ranger les lots dans des travées distinctes, avancer jusqu’au quatrième jour, reprendre la sauvegarde et retrouver les références de Maison Lenoir. Vérifier la priorité des échéances et la présence de nouvelles entrées pendant les livraisons.

**09.2 — Approvisionnement · publiée.** La couleur du colis indique son contenu. Le joueur choisit ses quantités dans la boutique de la tablette et libère les quais à mesure que les marchandises arrivent. Toutes les travées sont accessibles à tous les produits.

**Essai** — Comparer les besoins du jour au coût du panier, acheter une partie des produits et vérifier que les besoins baissent. Commander à 17 h 55, reprendre la partie et réceptionner le lot à 8 h 05 sans second débit. Vérifier l’équilibre financier si le joueur manque une commande.

**09.3 — Adapter la conduite à la marchandise · publiée.** Centrale Ménager demande ses premières palettes de 1 300 kg au jour 5. Au jour 6, Verrerie du Canal demande des palettes de 740 kg, plus sensibles aux inclinaisons, aux freinages et aux virages brusques. La boutique présente les prix et les précautions. Les prévisions donnent la masse, le quai, l’échéance et la recette. Ces demandes remplacent une commande ordinaire certains jours du cycle.

**Essai** — Acheter les deux produits, comparer la distance d’arrêt et la vitesse de levage avec une palette standard. Comparer un trajet doux avec un virage brusque ou une inclinaison prolongée en verrerie. Recharger une partie en cours pour retrouver les masses et les commandes.

**09.4 — Choisir ses clients · publiée.** Cinq offres récurrentes se débloquent entre 3 et 4,20 étoiles à partir du jour 2. Une signature ajoute une demande dès le lendemain puis tous les quatre jours. Une offre refusée revient quatre jours plus tard.

**Interface en essai** — Les fiches indiquent le produit, la quantité, le quai, les horaires, la recette à l’heure et l’avancement des commandes ouvertes. Le guide relie l’achat en boutique, la réservation et le départ du camion. Les liens mènent à la prévision ou aux références de la commande concernée.

**Essai** — Accepter une offre, en refuser une autre et reprendre après sauvegarde. Depuis la fiche signée, ouvrir la prévision, puis la commande une fois ouverte. Commander les marchandises à la boutique, les réceptionner et vérifier que la livraison est rémunérée au tarif du contrat.

### 10 à 13 · Fonctionnalités et essais

| Étape | Essai en jeu |
|---|---|
| 10 · Chariot et entrepôt · publiée | Acheter le contrepoids, le H30, les moteurs de quai, l’éclairage ou l’annexe sud. Vérifier les effets et l’accès aux 36 emplacements supplémentaires après reprise. |
| 11 · Stock et autonomie · publiée | Filtrer les références dans **Stock**, épuiser la batterie, rentrer en marche lente et vérifier la recharge. Vérifier la capacité étendue après achat et reprise. |
| 12 · Imprévus · publiée | À partir du jour 7, retrouver l’événement dans la tablette et le bilan. Tester le report d’un chargement, l’annulation annoncée, la baisse du débit de levage, l’arrêt des quais et de la recharge, l’arrivage fragile et l’inspection. |
| 13 · Campagne · publiée | Atteindre les objectifs des cinq chapitres, choisir le rachat, consulter le bilan de carrière puis reprendre la conduite dans le dépôt acquis. |

### Repères pour équilibrer les contrats et les achats

| Marchandise | Risque principal | Recette par palette |
|---|---|---:|
| Cartons classiques | Volume | 50 € |
| Électroménager | Masse | 120 € |
| Informatique | Fragilité | 180 € |
| Verrerie | Chocs et inclinaison | 250 € |
| Matériel industriel | Masse et stabilité en hauteur | 300 € |
| Marchandises de luxe | Coût de la casse | 500 € |

| Amélioration | Prix indicatif | Effet à vérifier |
|---|---:|---|
| Pneus renforcés | 500 € | Accélération et freinage de la rotation augmentés de 20 % |
| Freins améliorés | 800 € | Décélération augmentée de 35 % |
| Pompe hydraulique | 1 200 € | Débit de montée augmenté de 30 % |
| Contrepoids | 1 500 € | Meilleure stabilité en hauteur |
| Moteur de traction rapide · en essai | 1 800 € | Vitesse de pointe en marche avant accrue de 25 %, soit environ 22,6 km/h à vide sur le chariot standard |
| Déport latéral · en essai | 950 € | Ajustement de ±15 cm devant un rayonnage, avec ou sans charge |
| Mât inclinable · en essai | 1 350 € | Inclinaison arrière de 5° en charge et retour à plat pour déposer |
| Caméra de fourches · en essai | 750 € | Vision rapprochée du tablier en cabine |
| Freinage régénératif · en essai | 1 250 € | Récupération d’énergie au ralentissement commandé |
| Batterie haute capacité | 2 000 € | Autonomie accrue de 50 % |
| Nouveau chariot | 8 000 € | Capacité et performances supérieures |

**Agrandissements en essai** — Deux rangées et 72 places au départ. Le rayonnage C à 1 600 € rétablit le plan d’origine de 40 m et 108 places. Le rayonnage D à 3 200 € ouvre ensuite l’annexe sud et porte le dépôt à 52 m et 144 places. Chaque achat active le sol, le rayonnage, les collisions et la capacité sur les deux postes en LAN. Les sauvegardes précédentes conservent leurs travées.

**Équipement d’essai en mode libre solo** — Équiper ou retirer les pièces depuis la pause dès le début du service. Recommencer avec la même configuration pour comparer la conduite. Activer la simulation de batterie pour comparer la capacité et la récupération au freinage.

**Traction et moteurs de quai en essai** — Le son de traction devient un repère discret. Le gain de la transmission baisse de 80 % et celui de la tonalité aiguë de 90 %. Comparer à l’écoute le roulage près de la réception, le pivot et le ralentissement avec le moteur standard et le moteur rapide. Suivre la traction des camions à la mise à quai et au départ, ainsi que celle des deux chariots en LAN.

## 4. Donner un début et une fin à la campagne

Les chapitres décrivent la progression du joueur. Les numéros 01 à 13 décrivent l’ordre de développement.

| Chapitre | Objectif de passage | Récompense |
|---|---|---|
| 1 · Les débuts | Terminer une commande et clôturer une journée. | Débloquer l’achat du moteur de traction rapide au bilan. |
| 2 · L’indépendance | Atteindre 10 000 € de trésorerie. | Remise de 1 000 € sur l’extension sud si elle reste à acheter. |
| 3 · L’expansion | Avoir signé les cinq contrats et achever une nouvelle commande sous contrat pendant le chapitre. | Ouvrir le quai E03 sur le mur est. Les futures demandes de Galerie Vermeil et de Maison Aubépine y sont expédiées. |
| 4 · La croissance | Livrer à E03 et atteindre cinq étoiles de réputation. | Débloquer l’offre de rachat. |
| 5 · L’empire | Payer 50 000 € depuis le bilan de 18 h. Deux acomptes facultatifs de 15 000 € réduisent chacun le loyer quotidien de 50 € dès le lendemain. | Devenir propriétaire, voir le bilan de carrière et le générique, puis continuer avec le stock et les contrats. Le loyer s’arrête le lendemain du rachat. |

**Succès** — *Premier salaire* pour une journée clôturée avec une livraison conforme, *Au millimètre* pour dix palettes distinctes rangées sans choc, *Mains de velours* pour vingt palettes fragiles intactes expédiées au bon quai, *Tetris industriel* pour 90 % d’occupation, *Maître cariste* pour 500 livraisons, *Patron* pour un million d’euros de recettes de livraison et *Oups…* pour la première casse.

**Suivi en jeu** — L’onglet **Campagne** et le bilan de 18 h présentent les objectifs et les succès. Le rappel montre les trois prochaines échéances. En cas de retard, deux places restent réservées aux livraisons à venir et la dernière indique le retard ou le nombre de retards. **L** replie ou déplie la liste en vue extérieure et en cabine.

**Projection de la v0.2.0** — En livrant à temps, sans casse, avec les contrats signés dès que possible, sans équipement acheté ni acompte, les chapitres 3, 4 et 5 commencent aux jours 7, 8 et 9 avec toutes les primes de rangement. Le rachat est finançable au jour 31. Sans ces primes, les dates deviennent 10, 11, 13 et 42. Ces simulations comptables laissent de côté le temps de conduite et de manutention. Mesurer la durée réelle en solo et à deux.

## 5. Préserver la conduite à chaque étape

- Garder le jeu hors ligne et l’interface en français. Préserver la cabine par défaut et les deux vues extérieures (suivi trois-quarts et vue générale).
- Conserver le placement libre, la prise réelle des fourches, les conséquences physiques des erreurs et le choix d’expédier directement.
- Vérifier que le mode libre ne modifie ni la carrière ni sa sauvegarde. Rejouer les [tests existants](CONCEPT.md#7-lancer-vérifier-et-partager) et ajouter un essai pour chaque nouvelle mécanique.
- Avant d’équilibrer la campagne complète, mesurer le temps nécessaire pour finir les premières commandes, acheter une amélioration et atteindre chaque chapitre.

## 6. Multijoueur LAN

**En essai** — Deux joueurs conduisent leurs propres chariots dans un service libre ou une carrière partagée. Les deux véhicules et les palettes réagissent aux contacts calculés par l’hôte. Les chocs sont joués sur les deux postes.

Les deux joueurs ouvrent leur tablette avec **Tab**. Ils consultent le même stock, les mêmes commandes et les mêmes contrats. Ils peuvent commander des marchandises, accepter ou refuser une offre et traiter les incidents. L’hôte contrôle chaque dépense sur la trésorerie commune. À la déconnexion, le jeu repose la palette de l’invité. Une dépose volontaire reste nécessaire pour commander un camion.

Au bilan de 18 h, la boutique sépare les améliorations propres à chaque chariot des équipements du dépôt. Les achats sont payés par la même entreprise. L’hôte ouvre la journée suivante et conserve la sauvegarde LAN, séparée de sa carrière solo. Un identifiant invisible par profil permet à l’invité de retrouver ses améliorations après un redémarrage ou le passage d’un autre invité.

**Peinture en essai** — Chaque pilote règle trois zones du chariot, le cabochon du gyrophare et la couleur de son éclairage. Les couleurs restent associées au profil local. La peinture et l’éclairage sont visibles sur les deux postes pendant la partie.

**Moteur de traction en essai** — Achat individuel au bilan, payé par l’entreprise. Comparer les temps de trajet en charge et le freinage depuis la nouvelle vitesse de pointe.

**Accessoires du chariot en essai** — Vérifier le déport et l’inclinaison depuis les deux postes et à la reprise de la carrière. Comparer l’alignement en cabine avec la caméra et la batterie avant et après freinage.

**À valider** — Jouer plusieurs journées sur deux PC Windows du même réseau, dont un achat simultané et une reprise après déconnexion pendant une manœuvre, puis comparer les deux chariots avec des peintures et des éclairages différents.

## 7. Corrections de l’audit · v0.2.0

| Points de l’audit | Changement en v0.2.0 | Vérification |
|---|---|---|
| 01 à 03 · Blocages | Redressement unique à 200 €, archivage et nouveau départ LAN, recharge à l’arrêt et en cas de levée interrompue, contrôle des deux chariots pendant les glissades et dégagements. | Repartir après une journée déficitaire, conserver le solo et les identifiants. Tester une borne hors tension et une allée occupée par l’autre pilote. |
| 04 à 07 · Livraisons | Arrêt 20 minutes avant l’échéance et confirmation du saut. Horloge et physique à la même cadence. Calendrier et sons d’alerte synchronisés. | Rejouer le départ à 12 h 35 à 5, 30 et 60 images/s. Vérifier la commande du second pilote sur un calendrier déjà ouvert et le son d’une erreur de quai. |
| 08 et 09 · Interface | Caméra de fourches et livraisons dans des zones distinctes. Statut LAN intégré au bandeau. Les quatre boutons de pause passent sur deux rangées dans les fenêtres étroites. | Contrôler les deux vues et le bouton Commandes de 640 × 420 à 1 920 × 1 080. Vérifier la pause sur dix formats avec la police système et DejaVu Sans. |
| 10 à 12 · Campagne | Récompense du premier chapitre, livraison sous contrat puis à E03, acomptes sur les murs. Réservation de remplacement après erreur ou casse avec conservation de la pénalité. | Terminer une commande après un nouvel arrivage, reprendre une partie avant et après le rachat et vérifier le loyer. |
| 13 à 16 · Fiabilité | Validation avant écriture, copies et bilans de secours, export et restauration. Exécutable versionné, archive historique identifiée, tests avant diffusion et diagnostics en cas d’échec, avec le fichier et la ligne du scénario directement dans GitHub Actions. Envoi des changements du journal LAN entre deux synchronisations complètes. | Restaurer une copie après corruption simulée, contrôler le contenu du portable et le trafic au repos. |

**Contrôles de publication** — Vérifier l’ouverture du portable sur Windows et le lien direct de publication. Comparer les temps d’échange et la reprise d’une longue carrière sur deux PC du même réseau.

## 8. Deuxième audit · v0.2.1

| Point | Correction | Essai de contrôle |
|---|---|---|
| 01 · Reprise LAN | Le chariot absent libère la palette et le passage. La commande et le profil restent associés à leurs identifiants. | Quitter d’abord côté hôte, reprendre seul avec Q001 aux trois hauteurs, charger la palette et faire revenir l’invité. |
| 02 · Échéances | L’avance protège aussi un saut qui se termine dans les 20 dernières minutes. | Pour 0042, arrêter le saut à 12 h 25 puis demander confirmation pour atteindre 12 h 42. |
| 03 · Pause LAN | L’hôte sauvegarde toutes les deux secondes pendant sa pause individuelle. Le menu indique l’heure de la sauvegarde. | Déplacer le chariot invité pendant la pause et comparer sa position à la copie locale. |
| 04 · Intégrité | La vérification inclut toutes les palettes émises, même en réserve sans commande. | Retirer Q001 du fichier. Vérifier le refus de l’import, le stock et le solde de 180 €. |
| 05 · Piles | Un appui stable sur un carton permet d’avancer l’heure. Les contacts physiques restent actifs. | Retirer les fourches, attendre la stabilisation, utiliser T, reprendre la partie, retirer le support et vérifier la chute. |
| 06 · Fourches à vide | Les deux chariots suivent la même règle pour autoriser T en mode Porter. | Vérifier le saut avec les fourches vides et son blocage en mouvement ou en charge. |
| 07 · Incidents | Les incidents proviennent du journal. Un retard exige un départ au bon quai. | Casser une palette en réserve et vérifier une casse, aucun retard et une pénalité unique. |
| 08 · Entreprises | Les sauvegardes identifient la carrière. Recommencer archive la partie et sépare ses bilans. | Repartir du jour 3 et vérifier les copies au premier bilan, en solo et en LAN. |
| 09 · Cabine | La fiche et le guide se partagent les côtés de la vue sur les écrans de faible hauteur. | Afficher ensemble le guide, la caméra, la fiche et les livraisons sur six formats de 640 × 420 à 1 920 × 1 080. |
| 10 · Longues carrières | Réutilisation du journal vérifié, recherche par numéro de lot et copies locales compactes. L’export reste lisible et autonome. | Simuler 400 jours, comparer les écritures et les comptes, réimporter une copie complète puis tester une copie tronquée. |

**Résultats de l’essai** — Les 29 scénarios Chromium ont réussi. Les tests de l’application et du LAN ont utilisé les fichiers extraits du portable Windows sous Electron Linux. Les deux pilotes tournaient sur la même machine. La fiche colis et le guide ne se recouvrent plus sur les six formats contrôlés.

**Sauvegardes au jour 400** — Les deux versions relisent leurs exports JSON respectifs avec 7 194 livraisons et un solde de 672 375 €. Les mesures ci-dessous portent sur la même carrière simulée. Pour chaque version, on retient la médiane de trois essais de sept écritures chacun, chaque essai étant lui-même résumé par sa médiane. Le journal reste inchangé pendant les écritures successives.

| Version | En service | Au bilan | Taille d’une copie locale en caractères |
|---|---:|---:|---:|
| v0.2.0 | 73,2 ms | 112,4 ms | 810 391 |
| v0.2.1 | 8,7 ms | 15,8 ms | 345 999 |

**Validation à poursuivre** — Les temps varient entre les essais. Lancer les deux portables de même version sur deux PC Windows. Tester une coupure réseau pendant la levée, la reprise avec le second chariot absent et le temps d’affichage des images pendant une sauvegarde tardive, notamment après un changement du journal.

## 9. Troisième audit · v0.2.2

L’audit de la v0.2.1 comportait huit observations. La dernière distinguait le coût des écritures de sauvegarde et le temps de réponse de la boutique. Ces deux opérations sont suivies séparément.

| Point | Changement | Contrôle de régression |
|---|---|---|
| 01 · Départ LAN | La dépose de sécurité ne demande plus de camion, même en attente. | Quitter dans les deux ordres avec Q001 au-dessus d’E02, attendre un cycle, retrouver 180 €, reprendre la palette et la déposer à E01. |
| 02 · Restauration | Une copie **Avant restauration** par mode reste disponible après les écritures courantes. | Remplacer deux palettes de 9 h 55 par une de 9 h 35, reprendre, sauvegarder deux fois, redémarrer puis revenir à 9 h 55. Simuler un stockage plein. |
| 03 · Limites du dépôt | Le contrôle des positions utilise les extensions de la partie importée et tient compte des tapis et des remorques. | Refuser Q001 à 40 m et un chariot dans une extension absente. Relire le même emplacement après agrandissement et vérifier les chargements en mouvement. |
| 04 · Provenance | Les anciens fichiers reçoivent un identifiant dès la restauration. | Avant même de cliquer sur **Continuer**, les bilans d’une autre entreprise portent la mention **Autre carrière**. |
| 05 · Nouveau départ | Le panier, le message d’achat et le titre du chapitre sont réinitialisés. | Depuis le chapitre 2, recommencer avec deux articles en attente. Vérifier le chapitre 1, le panier vide, les 200 € et l’archive. |
| 06 · Visibilité | La fiche et les fourches occupent des côtés opposés dans les trois vues extérieures. | Contrôler avec et sans fiche, en cabine et à l’extérieur, de 640 × 420 à 1 920 × 1 080. |
| 07 · Échéances | Les retards partagent une ligne. Sur un petit écran, leur nombre remonte dans le titre si cette ligne est masquée. | Au jour 2 à midi, vérifier cinq retards, les échéances de 12 h 55 et 13 h 25, la touche **L** et la liste complète sur la tablette. |
| 08 · Écritures | Les achats en transit sont vérifiés sans reconstruire toutes les associations déjà validées. Les imports restent contrôlés intégralement. | Compter les vérifications, altérer un ancien résultat et vérifier le refus. Relire un export de 400 jours. |
| 09 · Achats | Les totaux antérieurs, les demandes reportées et les compteurs de campagne sont réutilisés. Les arrivages sont recherchés par heure dans le journal ordonné. | Acheter au jour 401, vérifier le débit, le nombre de livraisons, la réputation et les comptes après relecture. |

### Contrôles de la v0.2.2

Les 30 scénarios Chromium ont réussi. Les 14 scénarios qui couvraient le début de la suite et les dernières modifications ont aussi été rejoués avec succès. Les tests Electron ont utilisé les ressources extraites du portable Windows final. Deux instances distinctes sur la même machine Linux ont vérifié le LAN par TCP. La fiche, le guide et les commandes ont été contrôlés dans 120 configurations, caméra des fourches comprise.

**Mesures sur une même carrière** — Les deux versions repartent du même bilan du jour 400, avec 7 194 livraisons et 672 375 €. Les mesures commencent au jour 401 et alternent entre les deux portables. Chaque colonne donne la médiane de trois séries de sept essais et, entre parenthèses, la plage des trois médianes de série. Les tests utilisent Electron Linux avec le rendu 3D désactivé. Les durées varient avec la charge de la machine.

| Opération | v0.2.1 d’essai | v0.2.2 |
|---|---:|---:|
| Sauvegarde sans mouvement de stock | 29,2 ms (11,8 à 29,9) | 16,0 ms (11,2 à 18,9) |
| Écriture après ajout d’un lot en transit | 52,9 ms (48,5 à 59,0) | 14,4 ms (8,2 à 17,3) |
| Actualisation de la boutique | 19,1 ms (18,6 à 20,6) | 3,9 ms (3,1 à 16,0) |
| Actualisation de la campagne | 25,0 ms (22,8 à 29,7) | 4,8 ms (4,6 à 8,3) |
| Achat d’une palette avec mise à jour des comptes et sauvegarde | 58,0 ms (37,0 à 94,4) | 23,9 ms (14,2 à 24,7) |

La v0.2.2 relit l’export JSON de la v0.2.0. La v0.2.1 d’essai relit celui de la v0.2.2. Les deux reprises conservent les 7 194 livraisons et le solde de 672 375 €.

**À poursuivre** — Mesurer la fluidité en conduite avec le rendu 3D sur un PC Windows et tester une interruption du réseau entre deux PC physiques pendant une manœuvre au quai.

## 10. Cabine par défaut · v0.2.3

- **Départ et reprise.** La conduite commence à la première personne en mode libre et en carrière, en solo et en LAN. La pause et le passage au lendemain conservent la vue en cours.
- **Touche V.** Le joueur passe de la cabine au suivi trois-quarts, puis à la vue générale et revient en cabine. L’aide au placement reste automatique en vue extérieure.
- **Compatibilité.** Les sauvegardes qui utilisaient la vue rapprochée restent jouables. Chaque pilote choisit sa caméra indépendamment de son partenaire.
- **Souris.** Ouvrir puis refermer rapidement la tablette ou enchaîner les changements de vue rend la main au pilote sans déclencher la pause.

**Vérifications de la v0.2.3** — Les 30 scénarios Chromium ont réussi. Les tests Electron en solo et à deux en LAN ont réussi sous Linux avec le contenu extrait du portable Windows x64. GitHub Actions vérifie le lancement du portable sous Windows avant de le publier.

## 11. Matières et niveaux de graphismes · v0.2.4

- **Réglage par PC.** Depuis l’accueil ou la pause, **Options → Graphismes** permet de choisir **Détaillé** par défaut ou **Classique** pour conserver le rendu de la v0.2.3. Le choix reste mémorisé et indépendant en LAN.
- **Matières.** Le métal, le béton, le bois, le plastique, le verre et le carton se distinguent par leur teinte, leur grain, leur relief et leurs reflets. Les textures sont produites localement.
- **Modélisation.** Les fourches ont un bout effilé. Les palettes, les cartons, les leviers, le volant, les vérins, les rayonnages et les quais gagnent des détails en volume. Les prises, appuis et collisions conservent leurs dimensions.
- **Coût graphique.** Sur une même vue de réception en cabine à 1 440 × 810 avec deux rétroviseurs, le moteur a soumis 56 568 triangles en Classique et 120 082 en Détaillé. Les compteurs de géométries et de textures reviennent aux valeurs initiales après deux allers-retours entre les rendus.
- **Contrôle visuel.** La comparaison de la zone de jeu en cabine avec la v0.2.3 ne montre aucun pixel différent en Classique sur cette scène. Les captures en Détaillé couvrent aussi les quais, les rayonnages, le levage au deuxième étage et la transparence à l’approche et derrière une rangée.

**Vérifications de la v0.2.4** — Les 31 scénarios Chromium ont réussi, dont celui de la tablette après ajustement du test et relance. Les archives du portable Windows x64 ont été vérifiées. Les essais Electron en solo et à deux en LAN sous Linux ont réussi avec le contenu extrait. L’hôte et l’invité ont utilisé des rendus différents en conservant les couleurs des deux chariots.

**À mesurer sur PC Windows** — Comparer la fluidité des deux niveaux de graphismes en conduite dans un dépôt chargé, avec et sans ombres dynamiques.

## 12. Textures PBR · v0.2.5

- **Détaillé · PBR** est le rendu par défaut. L’option **Classique** reste accessible depuis l’accueil et la pause. La préférence de la v0.2.4 est conservée.
- **Matières.** Les six familles de matériaux utilisent des cartes de couleur, de normales, d’occlusion, de rugosité et de métallicité. Le chrome des vérins, l’acier des fourches, le vernis de carrosserie et le verre ont chacun leur finition.
- **Reflets.** Les surfaces partagent un environnement du hangar filtré selon leur rugosité. Les vues des rétroviseurs restent en direct. Les textures et les reflets fonctionnent hors ligne.
- **Contrôle visuel.** La scène de réception en Classique reste identique à la v0.2.3 au pixel près sur la zone de jeu comparée. Les captures PBR couvrent la cabine, les quais, les rayonnages, la levée, la vue de dépose et le passage derrière une rangée.

**Vérifications de la v0.2.5** — Les 31 scénarios Chromium ont réussi après relance des essais de pause et de matériaux. Le test des matériaux utilise une palette levée pour vérifier le gyrophare et la transparence pendant deux changements aller-retour. Les essais Electron solo et LAN ont réussi sous Linux avec les fichiers extraits du portable Windows x64. La pause et le LAN ont été relancés séparément après un dépassement de délai en exécution simultanée.

**Publication Windows** — Les contrôles Windows du jeu en solo, du LAN et du démarrage du portable ont réussi. Deux exécutions sur GitHub ont révélé un problème de synchronisation dans le test de la cabine. Le test attend désormais la confirmation de la capture de la souris par le jeu avant de simuler sa perte. Les 25 cycles de reprise et de pause réalisés avec cette confirmation ont réussi.

**À vérifier sous Windows** — Mesurer la fluidité en PBR sur un PC de jeu, en particulier lors de la première activation et en cabine avec les rétroviseurs.

## 13. Éclairage immersif · v0.2.6

- **Options.** Le rendu Détaillé · PBR active les effets sur les cartes compatibles. Chaque joueur peut les couper dans les options de l’accueil ou de la pause et conserver les matériaux PBR. Le mode Classique reste disponible.
- **Bloom émissif.** Les plafonniers, les feux de quai et les gyrophares diffusent un halo. L’interface, les rétroviseurs et la caméra des fourches restent lisibles.
- **Reflets planaires.** Le béton reflète en temps réel les formes et les couleurs du dépôt. Son grain et son usure modulent le reflet selon l’angle de vue.
- **Lumière volumétrique.** Les rayons traversent les fenêtres hautes et suivent les ombres du dépôt. Les gyrophares des deux chariots projettent chacun un faisceau de la couleur choisie.

**Contrôle visuel** — Les 17 captures couvrent notamment les vitres hautes et les quais depuis la cabine, la vue générale, la charge levée, l’approche du rayonnage, le passage derrière une rangée et les options de pause. Sur la scène de réception, les 1 382 × 658 pixels de la zone de jeu comparés à la v0.2.5 sont identiques en Classique et en PBR sans éclairage immersif.

**Contrôle du rendu** — Le scénario `eclairage` lit les pixels du reflet, du bloom et de la lumière volumétrique. Il vérifie le changement de caméra, le redimensionnement, le retour aux compteurs de ressources du PBR et la couleur du faisceau d’un partenaire. Le test de pause attend que la zone de jeu soit dimensionnée avant de démarrer. Les tests Electron attendent le chargement des scripts du menu.

**Vérifications de la v0.2.6** — Les 32 scénarios Chromium ont réussi, dont la pause après relance. Les deux archives du portable ont passé le contrôle d’intégrité. Le jeu Windows x64 embarque les 16 fichiers attendus, identiques aux sources. Les essais solo et LAN ont réussi sous Electron Linux à partir du contenu extrait. Le test solo a été relancé après correction de l’attente du menu. Les délais de la pause et du LAN ont été dépassés lors de l’exécution simultanée, puis les deux essais sont passés séparément.

**À vérifier sous Windows** — Lancer le portable et comparer la fluidité avec et sans éclairage immersif, en cabine et en vue générale, avec plusieurs rangées chargées et les deux gyrophares en LAN.
