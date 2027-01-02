# QUAI 07 — Roadmap graphique

**Jeu et serveur · v0.9.16** · [Téléchargements Windows](README.md) · [Historique des versions](docs/VERSIONS.md) · [Comparatif LAN avec F10](docs/BENCH-SERVEUR.md)

Les exports F10 identifient la version et la révision de la mesure. Pour comparer deux essais, conservez le même profil, la même résolution et le même scénario. Les résultats précédents restent associés à leur révision d’origine. La 0.9.16 conserve les réglages graphiques et le profil Ultra par défaut. Les [pictogrammes des marchandises](CONCEPT.md#étiquettes-et-fiche-du-colis) sont intégrés aux textures des étiquettes, y compris lorsque les cartons d’une travée sont regroupés à distance.

## 0.9.16 · Accès à la cour

En carrière solo et LAN, vérifiez à pied puis en cabine que le bouton **Y** a disparu du centre de l’écran et que la touche reste sans effet. Après le pointage, ouvrez **Tab → Contrats → Contrats de cour**, puis **Tab → Boutique → Conteneurs**. Vérifiez le retour à l’onglet d’origine avec **Échap** et avec **Retour**. En mode libre, **Y** ouvre toujours la cour. Les exercices de conduite restent réservés au mode libre solo.

## 0.9.15 · Affichage au lancement

Le jeu de bureau démarre en plein écran à chaque lancement. **F11** permet de passer en mode fenêtré et de revenir au plein écran. Gardez le même mode d’affichage pour les deux passages du comparatif F10.

## 0.9.13 et 0.9.14 · Appel du patron

Le [portrait du patron](docs/Quai-07-Patron-0.9.13.png) est animé sur la tablette après l’arrêt de la simulation. Les mouvements du visage et du bras respectent le réglage de réduction des animations du système. La 0.9.14 conserve la bulle de texte pendant le doublage français, y compris si le joueur coupe les bruitages.

## 0.9.12 · Pavillon d’accueil

Le mur clair et les profils colorés se rejoignent sans faces superposées. Les quatre angles vitrés partagent chacun un montant entre les deux façades. Le [contrôle géométrique](tests/angles_accueil.py) couvre les deux faces et le dessus des raccords.

## Archives graphiques · Série 0.8 et essais antérieurs

**[Télécharger le portable Windows x64 · Tenues PBR 17.7.41 · 16c2a36](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/correction-visuelle-personnage/windows/Quai-07-v0.2.11-Tenues-17.7.41-16c2a36-Windows-x64.exe)** · [Code](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/16c2a36a02ca12586ebfd7868002108353cb1bed) · [Contrôles du portable](CONCEPT.md#télécharger-lexécutable)

**17.7 sur `main` · v0.2.11** · Intégration du 31 décembre 2026 ([`12cc596`](https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/12cc596828dd2cd7dec9910d0bcde4d99cd68846)) · [Voix du cariste](ROADMAP.md#voix-du-cariste-17731)

[Publication Windows de `main`](https://github.com/azraellect-tech/Boite-Caisse.Simu/releases/latest) · Avant de comparer les rendus, [vérifier le tag et la révision du menu](CONCEPT.md#télécharger-lexécutable). Si le tag ne correspond pas au dernier commit de `main`, relever la révision réellement testée.

[Archive d’essai Windows x64 · 53e4f26](https://github.com/azraellect-tech/Boite-Caisse.Simu/raw/refs/heads/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe) · [Fichier sur GitHub](https://github.com/azraellect-tech/Boite-Caisse.Simu/blob/essai-17.7/windows/Quai-07-v0.2.11-Voix-17.7.31-53e4f26-Windows-x64.exe) · [Contrôle des voix](#voix-du-cariste--17731)

L’essai `essai-17.7` affiche `53e4f26` dans le menu. Le commit `b8cc4bc` contient le portable. Le profil initial reste **Ultra** et les préférences enregistrées sont conservées. Avec les modèles **Masculin** puis **Féminin**, comparer la voix du gag du transpalette et le souffle après plus de dix secondes de course. Les mesures ci-dessous restent attachées à leurs révisions d’origine.

### Tenues PBR · 17.7.41

Le quart gauche de la moitié basse de chaque atlas 1 024 × 1 024 contient les échantillons de matières. Une carte module les teintures, l’autre regroupe hauteur, rugosité et fraction métallique dans les canaux rouge, vert et bleu. Le tissage suit les coordonnées du vêtement au repos, y compris pendant les animations. Les nouveaux détails rejoignent directement les maillages articulés. Les couches de film autour du rouleau partagent un noyau plein.

Les références visuelles viennent des exemples glTF de Khronos. [Sheen Cloth](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenCloth) et [Sheen Wood Leather Sofa](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenWoodLeatherSofa) illustrent les écarts entre trame et cuir en lumière rasante. [Materials Variants Shoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe) sert de repère pour les œillets et les semelles, [Flight Helmet](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/FlightHelmet) pour les finitions du plastique, du caoutchouc et de la quincaillerie. Les motifs et les géométries sont générés dans le jeu, sans ressource externe à charger.

### Cariste féminine · 17.7.40

Comparer les vues de face, de trois quarts et de profil avec la 17.7.39 en tenue Plage. Contrôler le relief de la peau, la trame du bikini et les reflets des mèches sous des éclairages différents. Les longueurs sont incluses dans le maillage de tête. Les deux textures PBR féminines sont partagées entre les tenues. [Essai au vestiaire](README.md#cariste-féminine--essai-17740).

### Cariste masculin · 17.7.39

Le visage, le buste et les membres ont un relief plus marqué. Deux textures partagées modulent le teint, le grain, la barbe, la pilosité et la réponse à la lumière. Une lumière latérale souligne ces volumes dans le grand aperçu du vestiaire. Le maillot conserve sa coupe et ses couleurs.

Au repos, l’ensemble Plage masculin passe de 44 144 à 59 404 triangles visibles pour 18 maillages visibles dans les deux cas. Les textures occupent 8 Mio avant les niveaux de détail. Les tests de géométrie et de partage des textures ne mesurent pas les performances sur carte graphique Windows. [Essayer le cariste](README.md#cariste-masculin--essai-17739).

### Maillot masculin · 17.7.38

Le panneau avant du slip de bain gagne jusqu’à 17 mm de relief. La coupe utilise les sommets existants, sans modifier les textures PBR ni ajouter de triangles. [Vérifier la silhouette](README.md#maillot-masculin--essai-17738).

### Gants de travail · 17.7.37

Le pouce et la paume partagent leur contour et leur éclairage. Une bande distincte de la texture suit le pouce pour garder les motifs sur le dos et le revêtement antidérapant du côté de la prise. Les 18 paires partagent une géométrie par morphologie, côté et geste. De 1 506 à 1 666 triangles par gant, avec un seul matériau PBR. [Contrôle visuel en jeu](README.md#gants-de-travail--essai-17737).

### Mains nues · 17.7.36

Seize sommets communs relient la paume au pouce. Le relief de la base du pouce s’adoucit vers le poignet. Les ongles suivent les sections des doigts et conservent le matériau partagé de la main. Les neuf prises sont mises en cache à leur première utilisation. [Essai en jeu](README.md#mains-nues--essai-17736).

Références visuelles consultées pour le dessin des volumes et des prises, sans intégrer les photos au jeu — [dos des mains, TensorFlow.js](https://github.com/tensorflow/tfjs-models/blob/master/hand-pose-detection/test_data/hands.jpg), [base du pouce, MediaPipe](https://github.com/google-ai-edge/mediapipe-samples/blob/main/examples/gesture_recognizer/android/app/src/androidTest/assets/hand_thumb_up.jpg) et [pince, FreiHAND via Mesh Transformer](https://github.com/microsoft/MeshTransformer/blob/main/samples/hand/freihand_sample1.jpg).

### Mains au volant et aux leviers · 17.7.35

La boule du volant classique et celle du modèle GLB partagent le même point de prise. La main droite suit la jante, rejoint le sélecteur, le levier de hauteur ou le poussoir, puis reprend la direction. Chaque poste de conduite utilise ses propres commandes animées, visibles aussi depuis l’extérieur. [Parcours de vérification](README.md#mains-au-volant-et-aux-leviers--essai-17735).

### Guidons du T18 et du G16 · 17.7.34

La rotation des deux guidons suit la commande de direction avec un débattement de 25° à gauche comme à droite. Les mains du cariste utilisent le même angle en cabine, en vue extérieure et sur le poste du partenaire. [Contrôle visuel](README.md#guidons-du-t18-et-du-g16--essai-17734)

### Descente des véhicules · 17.7.33

Le cadrage latéral temporaire montre le personnage entier avec sa tenue. Le mouvement des mains, des jambes et du bassin suit le temps de descente transmis en LAN. La caméra utilise le dégagement disponible du côté choisi et les mains de la vue subjective reviennent une fois au sol. [Comparer les sorties](README.md#descente-des-véhicules--essai-17733) à gauche et à droite, près d’un obstacle puis dans une allée libre.

### Corps en vue subjective · 17.7.32

Sur `correction-visuelle-personnage`, les deux modèles utilisent les vêtements et les couleurs du vestiaire dans les vues à pied et en cabine. Les [tests de visibilité](tests/corps.py) contrôlent le cadrage du buste et des chaussures à pied, les jambes assises, les caméras auxiliaires et la lecture du combiné sur les sept engins. Le volant et les deux timons partagent leurs cotes avec les prises du personnage. [Contrôle en jeu](README.md#corps-en-vue-subjective--essai-17732).

### Voix du cariste · 17.7.31

Au vestiaire, l’aperçu seul ne modifie aucun son. Après enregistrement, la voix suit le modèle visible. En LAN, lancer [l’exercice du transpalette](README.md#voix-du-cariste--essai-17731) et vérifier que chaque joueur conserve son apparence et son gag à la sortie comme au rangement.

### Transpalette manuel · 17.7.30

Dans [l’exercice 03](README.md#transpalette-manuel--essai-17730), observez la sortie de profil. Les roues doivent toucher le sol au moment du premier choc. À la levée, les trois mouvements du timon donnent le rythme des trois coups de pompe. À la descente, le souffle du vérin précède le contact de la palette avec le sol.

### Écran de la scanette · 17.7.29

- [x] Afficher sur le lecteur 3D le mode Scan ou Inspection, la progression et la référence confirmée. Réutiliser la texture de l’écran tant que le texte reste identique.
- [x] Vérifier le cadrage en vue subjective et le placement de l’écran en vue de suivi. Tester le dégagement de la fiche et des outils de 800 × 450 à 1 440 × 850.
- [ ] Confirmer sur le portable Windows la lisibilité en déplacement, en particulier sur les petites résolutions.

### Leviers de cabine · 17.7.28

- [x] Retirer les poignées fixes du pupitre Blender. Utiliser les mêmes commandes mobiles en rendu classique et avec les modèles GLB.
- [x] Placer la grille verticale 2, 1, R sur le sélecteur noir de droite. Afficher le rapport actif sur le pommeau et sur l’écran de conduite, en préservant la jauge d’énergie.
- [x] Animer les leviers sur leurs embases et enfoncer le bouton rouge dans sa couronne. Sur le T18 et le TR7, fixer le bouton directement sur le pupitre.
- [ ] Vérifier en conditions de jeu sous Windows le contraste du marquage en première, en deuxième et en recul.

### Autonomie et gazole · 17.7.27

- [x] Réserver la ligne basse de l’écran 3D de chaque véhicule à la réserve, avec pictogramme, libellé, segments et pourcentage. Conserver la valeur en cas de coupure ou de fiche coincée. Réutiliser la texture tant que les valeurs restent identiques.
- [x] Vérifier les sept cabines, les couleurs de réserve et le retrait de l’ancienne jauge du bandeau supérieur.
- [x] Distinguer la borne électrique verte de la pompe orange B7. Accrocher le flexible au pistolet et suivre les mains pendant la prise, le remplissage et le retour. Contrôler la trappe et le geste du D50 à la première et à la troisième personne.
- [ ] Vérifier sur PC Windows le plein du D50 et du TR7 vu par un autre joueur.

### Pompe et ombres des véhicules · 17.7.26

Le T18 affichait le boîtier à la distance prévue pour l’E25. Sur le diesel, le même décalage le cachait dans le contrepoids. Les six engins de levage utilisent désormais la face de leur pare-chocs pour placer le manomètre et le voyant. Le boîtier suit le roulis et le tangage du châssis. Le TR7 conserve uniquement son attelage à cet emplacement.

Les quatre empreintes suivent les pivots, le rayon et la largeur des roues visibles. Le lot d’ombres existant couvre les deux véhicules actifs en LAN, y compris les galets avant du R20. L’ombre sous le châssis s’adapte à sa longueur et à sa largeur. [Contrôles du parc](ROADMAP.md#pompe-17726)

### E25 · Icône Windows 17.7.25

- [x] Créer une [illustration originale](docs/Quai-07-E25.png) du chariot électrique sur fond transparent avec un contour clair et une silhouette contrastée.
- [x] Vérifier les tailles 16, 20, 24, 32, 40, 48, 64, 96, 128 et 256 pixels du [fichier ICO](desktop/quai-07.ico) sur deux fonds.
- [ ] [Contrôler l’affichage sous Windows](README.md#icône--essai-17725) à 100 % et à 150 %.

### Encadrements du garage et du passage du personnel · 17.7.24

- [x] Faire terminer le bardage et les bandeaux à l’axe des montants. Remplacer les faces superposées des protections par des bandes jointives.
- [x] Appliquer la finition acier peint aux profilés bleus pour éviter les reflets de verre. Raccorder les lisses au cadre et vérifier le coulissement depuis les deux côtés du mur.
- [x] Vérifier les [222 points des trois ouvertures](tests/garage.py) et comparer les vues obliques avant et après correction.
- [ ] Confirmer sur le PC Windows de référence la stabilité des deux cadres pendant le déplacement latéral. [Trajet de contrôle](README.md#portes--essai-17724).

### Silhouettes · 17.7.23

- [x] Remplacer le volume central du maillot par deux pans qui suivent les cuisses. Leur couture partage la même courbe et reste liée au bassin en mouvement.
- [x] Redessiner les hanches, la taille et les jambes des deux caristes. Conserver un raccord commun au genou et ajuster la coupe avant des pantalons.
- [x] Modeler le relief du buste et des bras, adoucir le raccord des épaules et donner à la peau un grain mat dans la texture PBR commune.
- [x] Comparer les deux versions de face, de trois quarts et de profil à la même échelle, puis observer la course et la position assise.
- [x] Maintenir la continuité de l’éclairage au coude et au genou lorsque le mouvement ralentit en fin de chute.
- [ ] Valider [les deux modèles sous Windows](README.md#silhouettes--essai-17723), y compris avec des pièces dépareillées et en LAN.

### Plage · 17.7.22

- [x] Affiner la silhouette féminine sur le squelette commun et ajuster les vêtements, les holsters et les prises.
- [x] Suivre les courbes du buste avec les bretelles et les liserés du bikini. Distinguer les deux pieds dans les tongs. Ajouter les motifs de la casquette, la paille tressée, le ruban et la fleur.
- [x] Garder la prise et la fenêtre de lecture de la scanette dans le seau. Montrer la pelle, les vagues et l’anse à la main comme à la ceinture.
- [x] Donner aux mains nues le teint du visage et un relief de peau. Régler la brillance des ongles séparément et cadrer la main ouverte dans le vestiaire.
- [ ] Vérifier en jeu sous Windows les raccords du poignet, de la taille et des chevilles en mouvement, y compris avec des pièces dépareillées.

### Silhouette · 17.7.21

- [x] Dessiner un profil féminin pour le front, les pommettes, le nez et le bas du visage. Replacer les paupières, les sourcils, les lèvres et les mèches sur ce relief.
- [x] Ajuster le gilet à la poitrine et à la taille. Assurer la continuité du pantalon entre le bassin et les cuisses. Dégager les poignets de la ceinture.
- [x] Ajuster les décors textiles sur la même surface et conserver la forme des pièces rigides. Construire les nouveaux volumes lors de l’habillage, dans les maillages existants.
- [ ] Sur Windows, vérifier en rotation les raccords du gilet, la silhouette de dos et le rendu du visage sous les couvre-chefs.

### Accueil et caristes · 17.7.20

- [x] Reprendre les volumes du visage, les paupières, les coiffures et le raccord du cou. Proposer deux silhouettes dans le même studio.
- [x] Adapter la coupe des 18 ensembles. Raccorder les sommets et les normales du tissu aux coudes et aux genoux et faire suivre les manches et le haut du pantalon aux épaules et au bassin.
- [x] Conserver les prises des mains en vue subjective et extérieure. Contrôler les vêtements au repos, en course, au volant, scanette en main et au sol.
- [x] Ajouter les repères au sol et au mur de la place 03B dans le garage sud.
- [ ] Sur Windows, comparer les deux modèles en contre-jour et dans les rétroviseurs, puis observer une chute et le retour debout.

### Vestiaire du personnel · 17.7.19

Le [hall](public/casier.js) s’ouvre sur le passage **Personnel**. L’intérieur comprend une penderie en bois éclairée, trois vestes haute visibilité, des cintres et deux casiers en tôle. Les détails intérieurs sont regroupés et affichés sur le trajet piéton. Les flèches au sol et l’enseigne guident le joueur depuis le garage.

Le [studio](public/vestiaire.js) présente les modèles du jeu sur un plateau. Un seul rendu WebGL supplémentaire sert au portrait et aux vignettes. Les vignettes sont calculées à la demande puis réutilisées. Le portrait est redessiné quand la tenue, le cadrage ou les dimensions de la fenêtre changent. La scène du dépôt reste hors du rendu pendant l’essayage.

Les [vêtements](public/coupe.js) et les [scanettes](public/scanettes.js) utilisent des maillages colorés et une texture partagée de relief, de rugosité et de métal. Le tissu, le cuir, les plastiques et les bandes réfléchissantes ont des réponses distinctes à la lumière. Les gants ajoutent 18 dessins personnalisables sur la maille existante, avec les mêmes normales et la même rugosité dans les deux vues. Les accessoires suivent les articulations et le point de prise des outils.

Contrôler la silhouette de profil et de dos, le cadrage des chaussures et les motifs des gants. Comparer la scanette tenue en main et celle à la ceinture. En duo, vérifier le changement de tenue en vue subjective et extérieure. La compatibilité des ressources de la cour se contrôle séparément des mesures de cadence sur Windows.

### Gants du cariste · 17.7.18

Les trois bandes orange du jeu figurent sur le dos du gant. Les articulations sont renforcées et la paume est recouverte d’un caoutchouc à grain fin. Le [modèle](public/gants.js) partage trois textures de 512 × 512 pixels entre les deux caristes et les deux caméras. La couleur, les normales et la rugosité distinguent la maille des surfaces antidérapantes. Les textures sont calculées une seule fois et les formes de prise sont réutilisées. Chaque main ajoute un maillage à l’avant-bras, avec moins de 2 000 triangles par gant hors manchette.

**Contrôle visuel.** Dans **Mode libre → F2 → Travail à pied**, commencer devant L001. Comparer les mains libres et la scanette à la molette, puis sangler le colis. Vérifier la lisibilité du code-barres, le contact du pouce avec la bande et le raccord entre la manche et le gant. Passer en vue extérieure avec **V**. Pour le timon et la fiche de recharge, utiliser les exercices 04 et 08.

**Contrôle court de la cour.** Dans **F10 → Cour · Transitions et saccades**, sélectionner 1 920 × 1 080, 144 palettes, nuit pluvieuse, LED allumées et duo simulé. Le parcours de 45 s permet de comparer le hall au repos, l’ouverture est et la vue générale avec le [suivi des correctifs de la cour](ROADMAP.md#correctif-17710--hall-panorama-et-passage-de-la-porte-en-charge). Conserver le CSV avec la révision du jeu. Le duo simulé fonctionne sur un seul PC. Le contrôle réseau entre deux PC reste ouvert.

**Audit graphique d’origine · Version 1.0 · 27 décembre 2026**

L’audit graphique porte sur la v0.2.6, révision `48a69e8e05a250b43e19b616e1e9f0440a3c338c`.

**Le correctif 8.1 est intégré depuis la v0.2.7.** Martin a validé le rendu et le bilan 1080p sur le PC de référence. La [mise à jour sonore v0.2.8](ROADMAP.md) conserve le profil Ultra par défaut et les outils de mesure. Les résultats graphiques ci-dessous restent ceux des versions testées.

## 1. Ambition et périmètre

Faire évoluer Quai 07 vers un simulateur industriel de qualité commerciale, avec un rendu proche du photoréalisme sur les éléments observés de près, particulièrement en cabine. Préserver la fluidité, la lisibilité métier et le fonctionnement hors ligne, solo et LAN.

Conserver Electron, Three.js r160, WebGL 2 et la physique Cannon à court terme. Ne pas migrer de moteur sans limite mesurée et prototype comparatif. Séparer progressivement simulation, représentations graphiques, passes de rendu et profils de qualité. Les modèles visuels ne doivent pas modifier les collisions, les dimensions physiques, les commandes, les sauvegardes ou la synchronisation LAN.

## 2. État de départ et limites de l'audit

Le jeu dispose déjà de matériaux PBR, normal maps, cartes ORM, biseaux, ombres dynamiques et de contact, environnement filtré, reflets planaires, rétroviseurs temps réel, HDR, bloom, éclairage volumétrique et MSAA. Il manque notamment une courbe filmique dans la composition immersive, des LOD dynamiques, des rebonds lumineux locaux précalculés et un chargeur glTF.

| Indicateur | Valeur auditée |
|---|---:|
| Vue générale immersive, 144 palettes : appels/image | 15 441 |
| Triangles soumis/image | 1 233 199 |
| Part des appels liée au stock et à ses contacts | 75,1 % |
| Part des triangles liée au stock et à ses contacts | 87,1 % |
| Appels des charges dans le reflet | 4 320 |
| Appels théoriques avec deux formes par charge | 288 |
| Points du sol hors couverture solaire, quatre rangées immersives | 5,93 % |

Les mesures ont été effectuées sous SwiftShader (rendu logiciel). Elles ne constituent pas des mesures de FPS ou de mémoire GPU Windows. Les gains annoncés ci-dessous sont des objectifs ou estimations, non des résultats acquis.

## 3. Tableau de suivi

| Phase | Priorité | Chantier | État |
|---|---|---|---|
| 0 | P0 | Référence Windows et instrumentation | Référence 1080p disponible |
| 1 | P1 | Optimisation du moteur | Validée par Martin |
| 2 | P1 | Ombres et contacts | Validée par Martin |
| 3 | P2 | Rendu filmique | Validée par Martin |
| 4 | P2 | Matériaux PBR | Validée par Martin |
| 5 | P2 | Éclairage indirect et reflets | Validée par Martin |
| 6 | P2 | Modèles 3D et glTF | Validée par Martin |
| 7 | P3 | Effets et profils graphiques | 7.1 et 7.2 validées par Martin |
| 8 | P3 | Validation finale | Bilan 1080p effectué, 8.1 validée. Essais en conditions réelles à poursuivre |
| 9 | P4 | Réévaluation des technologies reportées | Conditionnelle |

Les phases 1 à 8 correspondent aux huit chantiers graphiques convenus. Les phases 0 et 9 sont des jalons de mesure et de décision.

## 4. Phase 0 — Référence Windows

- [x] Définir le PC de référence Windows avec un Core i7-12700KF, une RTX 4070 Ti et 32 Gio.
- [ ] Tester aussi sur un PC à GPU intégré.
- [x] Relever CPU, GPU, RAM, résolution réelle et réglages.
- [ ] Compléter la version du pilote, absente du CSV.
- [x] Relever appels, triangles, temps JS, temps GPU global, médiane et centiles 95/99 des temps d’image. Les compteurs des fourches incluent le temps JS de la vignette.
- [ ] Comparer 720p et 1080p, démarrage à froid et trois parcours de 60 secondes après chauffe.
- [ ] Capturer les mêmes vues avec 2, 72 et 144 charges, cabine, suivi, générale, caméra des fourches et deux chariots LAN.

**Validation :** référence reproductible. Cibles à confirmer : 60 FPS à 1080p (16,7 ms/image) sur PC de référence, profil économique à 30 FPS stables (33,3 ms). Si aucun PC Windows n'est accessible au développeur, demander les essais à Martin et distinguer explicitement les mesures manquantes.

### Benchmark Windows de la phase 8

**F10 au menu principal** propose d’abord la comparaison 8.0 / 8.1 de la caméra des fourches. **Bilan complet** lance un bilan avec le moteur de phase 0 et Ultra, puis cinq parcours en Ultra. Les comparaisons de profils, les effets de la 7.1 et les tests des phases 3 à 6 restent disponibles. Le [guide F10](CONCEPT.md#benchmark-automatique) précise les scénarios, les durées et les colonnes du CSV.

Le protocole court retenu pour le bilan utilise le 1080p avec 2, 72 et 144 palettes, rampes « Avec », 15 s et un passage. Compter 27 mesures en 9 min hors chargements. La fenêtre doit rester visible. Les répétitions et le 720p restent disponibles pour un diagnostic ciblé. Le chronométrage GPU couvre le rendu complet de l’image.

### Relevé local des phases 0 et 1.1 en attente de validation

La révision de référence est `9e77418`. Le script `python3 scripts/mesurer_reflets.py dossier` produit les captures du canevas et les compteurs par passe sous Chromium. Pour comparer à la référence, copier le même script dans le dossier `scripts` de la révision initiale. Ajouter `hd` après le dossier pour mesurer la vue générale à 144 charges avec les étiquettes complètes en 720p et 1080p.

Le premier parcours utilise quatre rangées, un canevas de 1 229 × 576 ou 577 et des charges synthétiques dont les étiquettes supplémentaires sont vierges. Les mesures portent sur une image fixe par vue avec éclairage immersif sous SwiftShader Linux. Le deuxième véhicule est une réplique visuelle LAN.

| Vue générale | Appels avant | Appels après | Triangles avant | Triangles après |
|---|---:|---:|---:|---:|
| 2 charges | 4 146 | 4 090 | 199 057 | 193 465 |
| 72 charges | 9 816 | 7 800 | 724 337 | 523 025 |
| 144 charges | 15 585 | 11 721 | 1 258 427 | 872 579 |

À 144 charges, la passe du reflet passe de 5 560 à 1 696 appels. Six charges proches conservent leurs détails et 138 sont simplifiées. Le total baisse de 24,8 %. Le test complémentaire en 720p et 1080p avec étiquettes complètes donne les mêmes compteurs en vue générale. Sur les 17 paires de captures, les compteurs hors reflet restent identiques. Le cadrage et la scène diffèrent de l’audit initial.

Les tests Windows de la révision `a36fb4e` ont réussi, y compris le LAN et le démarrage du portable. Les scénarios HTML autonomes ont été corrigés pour inclure le module de mesure.

Sur Windows, relever la configuration décrite en phase 0, comparer le démarrage à froid puis trois parcours identiques par réglage après chauffe. En conduite immersive, utiliser **F7** pour le comparateur en trois bandes, **F8** pour parcourir Actuel, ACES et AgX et **F9** pour lancer 60 secondes de mesure. Photographier ou capturer le panneau à la fin, puis le fermer avec **F9**. Noter la résolution de rendu affichée. Les temps par passe GPU, la mémoire vidéo, les résultats matériels et les essais sur deux PC restent à recueillir. La première série 1080p est consignée ci-dessous.

## 5. Phase 1 — Optimisation du moteur

### 1.1 — Reflet simplifié du stock · validé par Martin

Sur le PC de Martin en 1080p, révision `676fca2`, la série à 144 palettes passe de 38,573 à 47,637 FPS, de 15 585 à 11 721 appels et de 1 258 427 à 872 579 triangles. Les deux autres mesures avec reflet simplifié donnent 59,934 FPS pour 2 palettes et 59,867 FPS pour 72. Ces relevés concernent la phase 1.1 uniquement.

- [x] Créer une représentation réservée au reflet planaire : deux formes par charge stable, palette et carton.
- [x] Supprimer du reflet les étiquettes, clous, sertissages et accessoires sans contribution visible.
- [x] Préserver silhouettes, positions, orientations, couleurs et réponse à la rugosité du sol.
- [x] Conserver un détail suffisant près du joueur, pendant la prise, le déplacement et la chute.
- [x] Ne pas modifier le modèle principal ni la physique.

**Validation :** viser au moins 20 % d'appels de dessin en moins sur la vue générale immersive pleine (144 palettes). Estimation maximale à visibilité égale : 4 032 appels économisés, soit 26,1 % du total ; ce n'est pas un gain FPS garanti. Vérifier l'alignement des reflets et mesurer les temps d'image Windows.

### 1.2 — LOD dynamiques · validée par Martin

Windows 1080p, révision `56c3a0c`. À 144 palettes, les LOD font passer la moyenne de 46,575 à 59,451 FPS et le P99 de 33,5 à 16,9 ms. Les appels passent de 11 721 à 7 215, les triangles de 872 579 à 277 211 et draw() de 20,8 à 14,6 ms. Six palettes restent proches et 138 sont lointaines. À 2 et 72 palettes, les deux modes restent proches de 60 FPS.

- [x] Créer trois représentations : proche (détails complets), intermédiaire (petites pièces simulées par textures), lointaine (silhouettes simplifiées).
- [x] Sélectionner selon la taille projetée et la caméra, y compris les vues orthographiques ; prévoir une hystérésis.
- [x] Préserver les ouvertures, étiquettes utiles, lames et charges manipulées ; éviter les bascules visibles.

### 1.3 — Instanciation et regroupement · validée par Martin

- [x] Utiliser `InstancedMesh` par travée/rangée pour les charges stables ; sortir du lot les charges portées, poussées, accidentées ou transparentes.
- [x] Adapter le shader de reflet aux matrices et couleurs par instance.
- [x] Regrouper les éléments fixes et étudier un atlas d'étiquettes, sans perdre les références personnalisées.
- [x] Maintenir le tri spatial, les identifiants et les transitions entre représentations.

Sur la révision `56f90dd`, F10 compare le stock individuel (1.2) et groupé (1.3). L’archive GitHub Actions `Quai-07-Comparaison-Stock-1.3` contient les dix captures et les compteurs de cinq vues. En rendu logiciel 1080p, la vue générale à 144 palettes passe de 7 215 à 2 900 appels et de 277 211 à 277 889 triangles. Le moteur peut dessiner une travée partiellement visible en entier. En cabine, les appels passent de 10 072 à 8 333.

Windows 1080p, révision `56f90dd`. À 144 palettes, le regroupement réduit les appels de 7 215 à 2 900 et draw() de 13,1 à 7,7 ms. Le mode groupé atteint 59,934 FPS et un P99 de 16,9 ms sur les trois stocks.

### 1.4 — Vues secondaires et ressources · validée par Martin

- [x] Simplifier les silhouettes d'ombre et les modèles dans les rétroviseurs ; préserver la visibilité des obstacles et partenaires.
- [x] Conserver les deux mises à jour par image en cabine, y compris en marche arrière.
- [x] Réutiliser les groupes fixes des rayonnages et mettre en cache matrices et couleurs par rangée. Aucune mesure ne justifie pour l’instant de modifier la résolution des effets, le chargement des shaders ou la compression des textures.
- [x] Confirmer les gains Windows en cabine à 72 et 144 palettes.

Windows 1080p, révision `876653b`. En cabine à 144 palettes, de 51,336 à 59,901 FPS, P99 de 33,5 à 16,8 ms et draw() de 18,6 à 10,7 ms. À 72 palettes, draw() passe de 11,9 à 9,7 ms. En vue générale à 144 palettes, draw() augmente de 8 à 8,3 ms et le P99 reste à 16,9 ms.

À 144 palettes en 1080p logiciel, les appels totaux passent de 2 900 à 2 788 en vue générale et de 8 333 à 2 853 en cabine. En cabine, les ombres passent de 3 955 à 494 appels et les rétroviseurs de 2 512 à 493 hors ombres. L’archive `Quai-07-Comparaison-Vues-1.4` contient les cinq paires de captures et le CSV.

Contrôle des captures en cabine effectué. Les cartons éloignés trop pâles dans les rétroviseurs ont reçu une texture commune avec repère d’étiquette, sans appel de dessin supplémentaire.

Sur la phase 1.4, le test Windows vérifiait le démarrage du premier passage de la série de douze mesures avant de contrôler l’annulation.

**Validation de phase :** réduction mesurée à 72 et 144 charges, pas de régression de lisibilité, de transparence de dépose, de zoom, de collisions ou de LAN.

## 6. Phase 2 — Ombres et contacts · validée par Martin

- [x] Recentrer et dimensionner la caméra solaire selon les extensions, les limites utiles et les hauteurs de levée ; corriger la rangée D avant d'augmenter la résolution.
- [x] Affiner les contacts des pneus et des neuf pieds de palette ; supprimer les ombres dans le vide.
- [x] Calibrer les ombres douces et les biais ; éviter les fuites lumineuses et les objets flottants.
- [x] Précalculer l'occlusion des assemblages fixes dans les UV ou couleurs de sommets, sans doubler les ombres.

La phase 2 ajuste la projection solaire sur deux à quatre rangées à résolution constante. Le filtre PCF doux conserve sa taille en texels. Les biais varient selon le volume projeté. Les contacts instanciés s’arrêtent au bord du support. L’occlusion précalculée utilise les UV secondaires des tablettes opaques.

En 1080p logiciel, 24 travées sur 24 sont entièrement couvertes contre 22 en phase 1.4, dont 6 sur 6 au lieu de 4 sur 6 en D. À 144 palettes, les appels passent de 2 788 à 2 647 en vue générale et de 2 853 à 2 700 en cabine. Les triangles passent respectivement de 274 301 à 276 637 et de 283 657 à 291 165. L’archive `Quai-07-Comparaison-Ombres-2.0` contient six paires de captures et le CSV.

- [x] Libérer les ressources GPU des tablettes au retour au mode classique.
- [x] Mesurer les temps d’image sous Windows et recueillir le contrôle visuel des ombres de Martin.

Windows 1080p, révision `04dad46`. Les douze passages présentent une médiane de 16,7 ms, un P95 de 16,8 ms et un P99 de 16,9 ms. À 144 palettes, la phase 2 atteint 59,917 FPS et 8,8 ms de draw() en vue générale et 59,934 FPS et 11,1 ms en cabine. Les 24 travées sont couvertes, dont les six de D.

**Validation :** couverture des points utiles, contacts crédibles et ouvertures de palettes toujours lisibles.

## 7. Phase 3 — Rendu filmique · validée par Martin

- [x] Produire les comparaisons Actuel, ACES et AgX à caméra et stock identiques.
- [x] Adopter AgX par défaut et conserver Actuel et ACES au choix du joueur, sans écraser ses préférences.
- [x] Appliquer la courbe une seule fois après composition HDR et avant conversion sRGB ; éviter toute double conversion.
- [x] Régler une exposition fixe reproductible, les intensités et le bloom ; limiter les halos parasites.
- [x] Proposer une comparaison MSAA Sans, ×2 et ×4 selon les niveaux HDR disponibles sur le poste.
- [x] Préserver les couleurs métier, les étiquettes, les cadrans, les miroirs et la caméra des fourches.

F7 compare les trois courbes sur la même image et F8 sélectionne le rendu en plein écran. L’archive `Quai-07-Comparaison-Filmique-3` contient les 18 captures et les compteurs. En rendu logiciel, les trois modes conservent 2 647 appels en vue générale et 2 700 en cabine à 144 palettes.

Windows 1080p, révision `b267089`, MSAA ×4, 60 s par passage. AgX atteint 59,934 FPS sur les six scènes. À 144 palettes, les trois modes atteignent 59,934 FPS. En vue générale, draw() prend 8,9 ms avec Actuel, 8,8 ms avec ACES et 8,6 ms avec AgX. En cabine, les temps respectifs sont de 11,0, 11,1 et 11,1 ms. Le P99 d’AgX est de 16,8 ms dans ces deux vues. Ces mesures ne permettent pas de départager les coûts GPU ni les niveaux de MSAA.

**Validation :** hautes lumières nuancées, contraste naturel, aucune perte de lisibilité. Pas de flou cinématographique gênant en conduite.

## 8. Phase 4 — Matériaux et textures PBR

La branche d’essai associe les cartes CC0 de béton et de pin aux finitions procédurales. Le [registre des textures](public/pbr/SOURCES.md) accompagne le portable hors ligne. F6 change les matériaux à caméra fixe et F10 compare chaque paire avec AgX. Les captures 1080p couvrent neuf vues, dont le plafond et la paroi avant et après l’ouverture d’E03. Le verre conserve ses reflets de Fresnel sans passe de transmission. Les traces et éclats sont intégrés aux cartes, sans géométrie supplémentaire. Le stock distant partage un matériau par lot.

| Matière | Travail visé |
|---|---|
| Béton | Projection continue à l'échelle du monde, correction du facteur 2,33 des extensions, joints, traces de pneus, reprises, rugosité satinée irrégulière |
| Acier et chrome | Brossage orienté, rayures, zones polies, graisse, éclats de peinture révélant le métal |
| Bois | Fil orienté, bouts coupés, variations de teinte, humidité et usure par palette |
| Carton | Fibres, plis, coins comprimés, tension des sangles, rubans et étiquettes lisibles |
| Plastique et caoutchouc | Grain, zones de prise polies, pneus et poussière |
| Verre | Reflets rasants, traces discrètes et transmission uniquement si justifiée |
| Décor | Decals de peinture usée, salissures, protections d'angle, marques de quai |

- [x] Séparer albedo, relief, rugosité et métallicité ; conserver les données linéaires et les couleurs sRGB appropriées.
- [x] Utiliser ORM et normal maps cohérentes ; ne pas déduire systématiquement le relief ou la rugosité de la luminosité.
- [x] Choisir la résolution selon la taille à l'écran et la mémoire : 2K comme point de départ pour les grandes surfaces, 4K seulement si le bénéfice est démontré ; cartes plus petites pour accessoires.
- [x] Préférer normal maps et biseaux au displacement sur les surfaces fonctionnelles. Parallax local uniquement après essais.

**Retour de Martin sur `834dde0`** — En 1080p sous AgX, MSAA ×4, 15 s par passage, les douze mesures se situent entre 59,933 et 59,934 FPS. P95 et P99 restent à 16,8 et 16,9 ms. En cabine à 144 palettes, le temps JS passe de 10,1 à 10,0 ms. Les écarts ne montrent pas de gain de fluidité significatif sur ce PC. Le contrôle visuel a révélé des marques mal placées et un conflit de profondeur.

**Correctif `c253bc7` validé par Martin** — Le plafond, les poutres et la cabine ont une finition propre. Seules les protections de contact reçoivent des éclats. Les traces arbitraires sur le béton sont remplacées par une variation de rugosité dans les allées. Le panneau amovible d’E03 s’arrête au pied du bardage fixe. Un test contrôle par lancer de rayons les raccords et l’absence de surfaces superposées à quai fermé, ouvert puis refermé.

**Contrôle en mouvement** — En cabine sous Chromium, AgX et matériaux enrichis, suivi de 336 points du bardage sur 15 images en avançant de 1 cm par image. En 800 × 450, la variation maximale de la moyenne des canaux RVB passe de 65 à 14 niveaux sur 255. Ce relevé local vérifie le scintillement et ne mesure pas les performances Windows.

**Validation :** matériaux reconnaissables sous plusieurs angles, raccords invisibles, répétition réduite, sol non miroir, aucune incohérence avec les collisions.

## 9. Phase 5 — Éclairage indirect et reflets

La référence de retour est `c253bc7`. **F5** alterne les deux éclairages en conduite. Le choix reste disponible par PC dans Options → Rendu +. AgX, matériaux enrichis et éclairage localisé sont proposés par défaut en l’absence de préférence enregistrée.

- [x] Précalculer les contributions du jour, des luminaires et de l’abri des racks sur les trois plans du dépôt, avec des UV dédiées et continues sur les dalles.
- [x] Centrer les nappes lumineuses sur les plafonniers et les rampes achetées. En coupure, retirer les apports électriques sans ajouter de lampes dynamiques.
- [x] Générer les environnements HDR à partir du dépôt vide avec `scripts/sonder_hangar.py`. Embarquer les cartes filtrées par PMREM avec et sans courant.
- [x] Mélanger progressivement les sondes d’allée, de quai et d’annexe en fonction de la position des surfaces réfléchissantes.
- [x] Conserver le reflet planaire optimisé pour le béton. Les sondes du décor statique ne demandent aucune capture cubique pendant le jeu.

**Contrôle local** — À 144 palettes sous Chromium en 1080p, les deux modes dessinent 2 647 appels et 276 637 triangles en vue générale, puis 2 699 appels et 291 153 triangles en cabine. Le coût de calcul par pixel peut varier malgré ces compteurs identiques. Les mesures Windows de Martin complètent ces compteurs.

**Validation de Martin sur `827849c`** — En 1080p, AgX, matériaux enrichis et MSAA ×4, deux séries de douze passages de 15 s avec et sans rampes LED. De 59,934 à 59,935 FPS, P95 de 16,8 ms et P99 de 16,8 à 16,9 ms. En cabine à 144 palettes sous éclairage localisé, draw() prend 10,3 ms sans rampes et 11,4 ms avec rampes. Les médianes GPU atteignent respectivement 4,545 et 4,498 ms. Les écarts GPU observés à deux palettes varient selon la série et la caméra.

**Contrôle visuel** — L’artefact `Quai-07-Comparaison-Eclairage-5` réunit douze paires 1080p et un CSV. Comparer notamment l’allée avant et après l’achat des rampes, la coupure, l’annexe, le plafond et le bardage d’E03. Vérifier en déplacement les reflets du chariot à l’approche du quai et au passage dans l’annexe.

**Validation :** rebonds et profondeur perceptibles sous les racks, chrome et peinture crédibles, pas de saut de sonde ni de régression en cas de coupure.

## 10. Phase 6 — Modèles 3D et glTF/GLB

La référence de retour est `827849c`. **F4** alterne les modèles d’origine et les modèles GLB à caméra fixe. Le choix reste disponible par PC dans Options → Rendu +. Le mode Détaillé propose les modèles GLB sur la branche d’essai, avec AgX, matériaux enrichis et éclairage localisé par défaut.

- [x] Intégrer GLTFLoader r160 au moteur existant et fournir le GLB hors ligne.
- [x] Construire dans Blender le volant, le boîtier de l’écran, les commandes et les pièces de levage. Conserver les unités en mètres, les pivots, la peinture personnalisable et les collisions.
- [x] Modéliser les profils du mât, les glissières, vérins, chaînes, flexibles, raccords, soudures, tablier et fourches.
- [x] Compléter les protections et lisses des racks, les guides de quai, les poignées des portes de départ, le boîtier d’arrêt et les suspensions des luminaires.
- [x] Appliquer des biseaux ciblés et des normales pondérées. Réserver les petits détails aux vues proches.
- [x] Produire les variantes simplifiées, vérifier les pivots du chariot LAN et [consigner les sources et licences](public/modeles/SOURCES.md).

**Contrôle local en 1080p avec 144 palettes** — Sous Chromium, en vue générale, les appels passent de 2 647 à 2 581 et les triangles de 276 637 à 254 573. En cabine, les appels passent de 2 699 à 2 627 et les triangles de 291 153 à 298 185. Les mesures Windows de Martin complètent ces compteurs.

**Vérification visuelle** — L’artefact `Quai-07-Comparaison-Modeles-6` contient quinze paires de captures 1080p et un CSV. Examiner en priorité les commandes, les pointes des lames, le mât en hauteur, les protections des montants et la porte E03. En mouvement, contrôler le déport, le calage, la prise et le dégagement des fourches.

**Validation :** amélioration visible en cabine et à hauteur des fourches, animations et précision de conduite inchangées, budget graphique mesuré.

**Validation de Martin sur `847b978`** — En 1080p, AgX, enrichis, localisé et MSAA ×4, deux séries de douze passages de 15 s avec et sans rampes LED. Les modèles GLB maintiennent 59,867 à 59,934 FPS pour les trois stocks et les deux vues. À 144 palettes en cabine, 59,867 FPS, P95 de 16,8 ms et P99 de 16,9 ms avec les deux configurations. Temps médians GPU de 12,080 ms sans rampes et 12,037 ms avec rampes. Les nouveaux modèles sont conservés par défaut.

## 11. Phase 7 — Effets avancés

### 7.1 · Essai groupé demandé par Martin

Point de retour `847b978`. Martin a validé le correctif des particules d’impact, la phase 7.1 et les quatre profils graphiques. Les effets activables séparément dans cet essai sont repris dans les profils de la 7.2.

- [x] Prototyper SSAO et GTAO sur la profondeur résolue de la vue principale, à demi-résolution, avec normales reconstruites, filtre bilatéral et atténuation en dépose transparente.
- [x] Ajouter les grains de poussière en lumière électrique et naturelle, les salves locales d’impact et leurs lots réutilisables de 4 608 et 128 points.
- [x] Corriger les impacts après `19b767e`. Distinguer les deux lames, le flanc, le châssis et les deux faces des tablettes. Distinguer les éclats de bois et la sciure, le carton déchiré, les étincelles métalliques et la poussière minérale. Transmettre les contacts en LAN.
- [x] Alterner les deux lames et les trois matières principales dans F10. Ajouter six captures de chocs en conduite dans le dossier `impacts` de la comparaison GitHub Actions.
- [x] Comparer les volumes à 20 et 12 pas, la brume des quais et l’occultation des faisceaux des deux gyrophares avec des cartes locales de 256 × 256.
- [x] Différencier les marques de contact sur les protections basses au moyen d’un masque partagé et d’une graine par fixation.
- [x] Intégrer les comparaisons individuelles et combinées à F10. Mesurer les deux états des rampes en une seule série et exporter un CSV.
- [x] Recevoir la série 1080p de 15 s avec 144 palettes et les deux séries de 60 s en 720p et 1080p avec les trois stocks et les deux états des rampes.
- [x] Valider les effets et la composition des quatre profils avec Martin.

**Premiers compteurs locaux en 1080p** — Avec 144 palettes sans rampes, chaque type d’occlusion ajoute deux appels et deux triangles à l’image. Le total passe de 2 581 à 2 583 appels en vue générale et de 2 627 à 2 629 en cabine. Les captures de l’essai 7.1 sont dans l’artefact `Quai-07-Comparaison-Effets-7.1` de cette révision.

**Bilan Windows de la 7.1 sur `4f082f9`** — 96 passages reçus, dont 48 de 15 s pour la série et 48 de 60 s pour le test groupé. Au quai avec gyrophare, les passages « Tout · GTAO » à MSAA ×4 sur 60 s donnent en moyenne 59,931 FPS en 1080p et 59,926 FPS en 720p. Le plus haut temps GPU médian est de 12,086 ms en 1080p et 10,881 ms en 720p. Ces résultats servent de repère pour Ultra sur le PC de Martin.

### 7.2 · Intégration des profils graphiques et benchmark

Point de retour `4f082f9`. Essai sur `essai-reflets-1.1`. Martin demande Ultra par défaut. Les profils prévus initialement avec la validation finale sont intégrés dès cette étape.

- [x] Proposer les quatre profils depuis les options de l’accueil et de la pause. Les trois profils fixes conservent AgX, GLB, ombres dynamiques, contacts, impacts, usure et 20 pas de diffusion.
- [x] Permettre le retour aux réglages manuels, y compris ceux de la 7.1, et indiquer le repli MSAA sur les cartes qui ne proposent pas tous les niveaux.
- [x] Comparer les profils dans F10 avec une référence Ultra par situation. Exporter le profil, sa référence, le MSAA demandé et effectif, les options et les écarts de temps P95 et P99.
- [x] Comparer le rendu d’Ultra avec « Tout · GTAO » à MSAA égal au quai, à 144 palettes avec les rampes. Les deux captures locales 1080p sont identiques.
- [x] Validation de la phase 7.2 par Martin après les essais Windows des profils.

**Bilan Windows de la 7.2 sur `4f108da`** — 24 mesures de 15 s en 1080p avec 144 palettes, stock et quai, en vue générale et en cabine, sans puis avec rampes. Les trois profils fixes atteignent 59,867 à 59,934 FPS avec un P95 de 16,8 ms. Les moyennes des temps GPU médians sont de 10,70 ms en Ultra, 10,32 ms en Équilibré et 10,12 ms en Économique. Ces valeurs concernent le PC de référence. L’essai sur GPU intégré reste à réaliser.

| Profil | Matériaux | Éclairage | Occlusion | MSAA visé | Poussières et brume | Ombre des gyrophares |
|---|---|---|---|---|---|---|
| Ultra | Enrichis | Localisé | GTAO | ×4 | Oui | Oui |
| Équilibré | Enrichis | Localisé | SSAO | ×2 | Oui | Non |
| Économique | Standard | Uniforme | Sans | Sans | Non | Non |
| Personnalisé | Au choix | Au choix | Au choix | Au choix | Au choix | Au choix |

## 12. Phase 8 — Validation finale

Point de retour `4f108da`. La v0.2.7 intègre sur `main` les travaux validés sur `essai-reflets-1.1`. Ultra reste le profil initial. Les quatre profils et les réglages individuels restent accessibles dans les options, indépendamment de la carrière.

- [x] Embarquer la référence `9e77418` hors ligne et comparer les vues générale et cabine avec Ultra à stock identique, avec MSAA demandé et effectif.
- [x] Ajouter les parcours de prise et levée en cabine, de dépose en suivi avec vue arrière, de demi-tour dans l’annexe, de coupure à E03 et de deux chariots avec gyrophares. Le deuxième véhicule est simulé localement.
- [x] Permettre le choix d’un parcours et des profils, le passage de 1080p à 720p, trois répétitions, un export commun avec le matériel disponible, les images lentes et les temps de préparation.
- [x] Automatiser les captures du stock et des parcours et vérifier les changements de caméra, de charge, d’éclairage et de gyrophares. Les compteurs de la référence en vue générale reproduisent les trois valeurs de phase 0, dont 15 585 appels et 1 258 427 triangles pour 144 palettes.
- [x] Relever les temps d’image sur Windows pour les trois stocks et documenter les résultats et le profil recommandé sur ce PC.
- [ ] Compléter la comparaison visuelle des captures avec la phase 0.
- [ ] Vérifier en conduite les ombres du mât en rotation, les LED, E03, l’annexe, les entrées de fourches sans choc, les effets sur chaque matière, les extensions et les caméras.
- [ ] Vérifier deux postes LAN avec des profils différents, les deux gyrophares et la lisibilité du partenaire. Le test TCP automatisé sur une seule machine couvre les échanges entre deux instances.
- [ ] Confirmer la distribution Windows hors ligne, le démarrage à froid avec extraction du portable, les sauvegardes et la stabilité en jeu prolongé.

### 8.1 · Optimisation de la caméra des fourches

**Bilan Windows sur `94b903a`** — Core i7-12700KF, RTX 4070 Ti, 32 Gio, 1080p, 144 palettes. Sur les 18 mesures de 15 s, les quatre comparaisons de stock passent de 32,062 à 36,933 FPS en phase 0 (MSAA ×2) à 59,934 FPS en Ultra (×4). Douze des quatorze mesures Ultra atteignent 59,934 FPS. La levée avec caméra descend à 44,884 FPS sans LED et 46,482 FPS avec LED, avec un P95 de 33,4 ms dans les deux cas. Ces deux passages concentrent les 428 intervalles Ultra de plus de 20 ms.

Point de retour `94b903a` sur `essai-reflets-1.1`. La caméra des fourches redessinait les rayonnages et les palettes séparément après la restitution de la scène complète.

- [x] Conserver les groupes, les étiquettes et les transformations de la cabine pendant le dessin de la caméra. Préserver la zone de prise, les charges mobiles, la résolution et le rafraîchissement à chaque image.
- [x] Comparer les rendus 8.0 et 8.1 caméra active sur le même trajet en Ultra. Exporter le coût de la vignette séparément et la part des images au-delà de 20 ms.
- [x] Automatiser les captures aux mêmes instants et la vérification des compteurs de la cabine, des ombres et des rétroviseurs.
- [x] Confirmer les FPS, le P95, les images lentes et la lisibilité des fourches sur le PC de référence. Martin a validé le contrôle visuel et le correctif 8.1.

**Contrôle local de la 8.1** — Six paires d’images en 1080p avec 144 palettes, Ultra, MSAA ×4, sans rampes. Les deux images de référence à 2 s et à 7,5 s sont identiques aux captures de `94b903a`. Aucun pixel différent hors de la vignette sur les six paires. Les appels de la caméra baissent de 72,9 à 78,9 %, ceux de l’image entière de 41,2 à 47,4 %. Les appels des ombres et des rétroviseurs sont inchangés. Le nombre d’appels ne donne pas les FPS du PC Windows.

| Instant | Appels caméra 8.0 → 8.1 | Appels totaux 8.0 → 8.1 |
|---|---:|---:|
| Insertion à 2 s | 2 923 → 617 | 5 450 → 3 144 |
| Levée haute à 7,5 s | 3 389 → 918 | 5 208 → 2 737 |
| Retour à 12,1 s | 2 949 → 636 | 5 613 → 3 300 |

### Bilan Windows sur `eef9d50` et intégration dans la v0.2.7

Les quatre mesures F10 de la caméra en Ultra à 144 palettes donnent 50,744 → 59,668 FPS sans LED et 50,211 → 59,734 FPS avec LED. Dans les deux cas, le P95 passe de 33,4 à 16,8 ms. Le total des intervalles de plus de 20 ms passe de 284 sur 1 516 à 7 sur 1 793.

Le bilan complet en 1080p avec LED comprend 6 mesures de référence (MSAA ×2) et 21 en Ultra (×4), sur un passage de 15 s par configuration. Voici les FPS sur les vues fixes et la levée.

| Palettes | Générale, phase 0 → Ultra | Cabine, phase 0 → Ultra | Levée en Ultra |
|---|---:|---:|---:|
| 2 | 59,935 → 59,401 | 59,934 → 59,934 | 59,867 |
| 72 | 59,068 → 59,934 | 57,270 → 59,934 | 59,934 |
| 144 | 37,051 → 59,934 | 36,760 → 59,934 | 59,867 |

Ultra est recommandé sur le PC de référence. Sur les 21 mesures Ultra, la moyenne des FPS atteint 59,899. Le P95 reste inférieur ou égal à 16,9 ms. Sur 18 887 intervalles, 11 dépassent 20 ms dont 8 sur la vue générale à 2 palettes. La levée à 144 palettes en compte un sur 898. Ce bilan court ne mesure ni l’endurance sur plusieurs heures ni les conditions d’un LAN sur deux PC.

La version `0.2.7` issue des essais sur `eef9d50` est intégrée dans `main`. Les [43 scénarios et les contrôles Windows](https://github.com/azraellect-tech/Boite-Caisse.Simu/actions/runs/52300725875) ont réussi. La [copie Git LFS du portable x64](windows/Quai-07-v0.2.7-Windows-x64.exe) correspond à la publication `0d65e8d`. Les outils de test et l’ensemble des réglages restent disponibles.

## 13. Phase 9 — Technologies reportées

SSR, TAA avancé, WebGPU, ray tracing et migration de moteur ne sont pas prioritaires. Réexaminer uniquement si une limite résiduelle mesurée justifie un prototype séparé. Le displacement et le parallax restent des outils locaux, jamais une obligation générale. Comparer à scène équivalente, avec 144 charges, rétroviseurs, dépose et LAN.

## 14. Règles de travail pour le chat de développement

1. Vérifier la révision actuelle et rapprocher l’état réel de cette roadmap avant de commencer.
2. Travailler sur un sous-chantier à la fois, sans lancer les suivants sans accord de Martin.
3. Conserver un point de retour et préparer une version de test. Ne pas publier définitivement sans validation explicite.
4. Pour chaque livraison : décrire les fichiers modifiés, décisions, mesures avant/après, captures comparables, tests, régressions éventuelles, limites et prochaine étape.
5. Mettre à jour les cases et le tableau de suivi uniquement sur preuve de réalisation et validation. Ne jamais présenter une estimation comme un résultat mesuré.
6. Toute régression de jouabilité, lisibilité, physique, sauvegarde ou LAN bloque la validation du chantier concerné.

## 15. Instruction de reprise immédiate

> Pour contrôler la cour et les paliers, reprendre sur `main`. Utiliser l’archive `53e4f26` pour reproduire les essais de la 17.7.31. Vérifier la révision du menu avant toute comparaison. Conserver tous les outils de test à la demande de Martin, y compris les comparateurs, le benchmark F10, la référence de phase 0 et les exports CSV. Le bilan 1080p et le contrôle visuel des fourches sont acquis. Les essais sur deux PC et la stabilité en jeu prolongé restent à documenter.



## Références

- Audit fourni par Martin : `# Quai 07 · Audit du moteur graphiq.md`, v0.2.6, sections 1 à 12.
- Révision auditée : https://github.com/azraellect-tech/Boite-Caisse.Simu/commit/48a69e8e05a250b43e19b616e1e9f0440a3c338c
- Cette roadmap synthétise l'audit et les choix discutés ensuite ; elle ne constitue pas un nouvel audit du code ni une mesure de performances.
